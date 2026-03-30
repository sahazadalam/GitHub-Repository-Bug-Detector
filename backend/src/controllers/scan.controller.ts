import { Request, Response } from 'express';
import { ScannerService, ScanProgress } from '../services/scanner.service';
import { v4 as uuidv4 } from 'uuid';
import { BugReport } from '../services/report.service';

/**
 * Stored scan data
 */
interface ScanData {
  id: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  progress: number;
  stage?: string;
  message?: string;
  result?: BugReport;
  error?: string;
  repoUrl?: string;
  startedAt: number;
}

/**
 * Controller for scan-related endpoints
 */
export class ScanController {
  private scannerService: ScannerService;
  private activeScans: Map<string, ScanData>;

  constructor() {
    this.scannerService = new ScannerService();
    this.activeScans = new Map();

    // Clean up old scans every 30 minutes
    setInterval(() => this.cleanupOldScans(), 30 * 60 * 1000);
  }

  /**
   * POST /api/scan
   * Start a new repository scan
   */
  startScan = async (req: Request, res: Response): Promise<void> => {
    try {
      const { repoUrl } = req.body;

      if (!repoUrl) {
        res.status(400).json({
          error: 'Repository URL is required',
          message: 'Please provide a valid GitHub repository URL'
        });
        return;
      }

      // Generate scan ID
      const scanId = uuidv4();

      // Store scan metadata
      const scanData: ScanData = {
        id: scanId,
        status: 'pending',
        progress: 0,
        repoUrl,
        startedAt: Date.now()
      };

      this.activeScans.set(scanId, scanData);

      // Start scan asynchronously (don't await)
      this.runScan(scanId, repoUrl);

      // Return scan ID immediately
      res.status(202).json({
        scanId,
        status: 'started',
        message: 'Scan initiated successfully'
      });
    } catch (error: any) {
      console.error('Failed to start scan:', error);
      res.status(500).json({
        error: 'Failed to start scan',
        message: error.message
      });
    }
  };

  /**
   * GET /api/scan/:id
   * Get scan results
   */
  getScanResults = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const scanId = Array.isArray(id) ? id[0] : id;
      const scanData = this.activeScans.get(scanId);

      if (!scanData) {
        res.status(404).json({
          error: 'Scan not found',
          message: `No scan found with ID: ${id}`
        });
        return;
      }

      res.json({
        id: scanData.id,
        status: scanData.status,
        progress: scanData.progress,
        stage: scanData.stage,
        message: scanData.message,
        result: scanData.result,
        error: scanData.error,
        repoUrl: scanData.repoUrl
      });
    } catch (error: any) {
      console.error('Failed to get scan results:', error);
      res.status(500).json({
        error: 'Failed to get scan results',
        message: error.message
      });
    }
  };

  /**
   * GET /api/scan/:id/progress
   * Server-Sent Events for real-time progress updates
   */
  getScanProgress = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const scanId = Array.isArray(id) ? id[0] : id;
    const scanData = this.activeScans.get(scanId);

    if (!scanData) {
      res.status(404).json({
        error: 'Scan not found'
      });
      return;
    }

    // Setup SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    // Send initial state
    res.write(
      `data: ${JSON.stringify({
        id: scanData.id,
        status: scanData.status,
        progress: scanData.progress,
        stage: scanData.stage,
        message: scanData.message
      })}\n\n`
    );

    // Poll for updates
    const interval = setInterval(() => {
      const currentScanData = this.activeScans.get(scanId);

      if (!currentScanData) {
        clearInterval(interval);
        res.end();
        return;
      }

      res.write(
        `data: ${JSON.stringify({
          id: currentScanData.id,
          status: currentScanData.status,
          progress: currentScanData.progress,
          stage: currentScanData.stage,
          message: currentScanData.message,
          error: currentScanData.error
        })}\n\n`
      );

      // End connection if scan is complete or failed
      if (currentScanData.status === 'completed' || currentScanData.status === 'failed') {
        clearInterval(interval);
        setTimeout(() => res.end(), 1000); // Give client time to receive last update
      }
    }, 1000); // Update every second

    // Clean up on client disconnect
    req.on('close', () => {
      clearInterval(interval);
      res.end();
    });
  };

  /**
   * GET /api/stats
   * Get scanner statistics
   */
  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = this.scannerService.getStatistics();
      const activeScansCount = Array.from(this.activeScans.values()).filter(
        s => s.status === 'in_progress'
      ).length;

      res.json({
        ...stats,
        activeScans: activeScansCount,
        totalScans: this.activeScans.size
      });
    } catch (error: any) {
      res.status(500).json({
        error: 'Failed to get statistics',
        message: error.message
      });
    }
  };

  /**
   * Run scan asynchronously
   */
  private async runScan(scanId: string, repoUrl: string): Promise<void> {
    const scanData = this.activeScans.get(scanId);
    if (!scanData) return;

    try {
      // Update status to in_progress
      scanData.status = 'in_progress';
      this.activeScans.set(scanId, scanData);

      // Run scan with progress callback
      const result = await this.scannerService.scan(
        repoUrl,
        (progress: ScanProgress) => {
          const currentScanData = this.activeScans.get(scanId);
          if (currentScanData) {
            currentScanData.progress = progress.current;
            currentScanData.stage = progress.stage;
            currentScanData.message = progress.message;
            this.activeScans.set(scanId, currentScanData);
          }
        }
      );

      // Update with results
      scanData.status = 'completed';
      scanData.progress = 100;
      scanData.result = result;
      scanData.message = 'Scan completed successfully';
      this.activeScans.set(scanId, scanData);

      console.log(`Scan ${scanId} completed successfully`);
    } catch (error: any) {
      console.error(`Scan ${scanId} failed:`, error);

      // Update with error
      scanData.status = 'failed';
      scanData.error = error.message;
      scanData.message = 'Scan failed';
      this.activeScans.set(scanId, scanData);
    }
  }

  /**
   * Clean up scans older than 1 hour
   */
  private cleanupOldScans(): void {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;

    for (const [scanId, scanData] of this.activeScans.entries()) {
      if (scanData.startedAt < oneHourAgo) {
        this.activeScans.delete(scanId);
        console.log(`Cleaned up old scan: ${scanId}`);
      }
    }
  }
}
