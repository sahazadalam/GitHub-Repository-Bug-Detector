import { RepoService } from './repo.service';
import { ASTService } from './ast.service';
import { MetricsService } from './metrics.service';
import { RulesService } from './rules.service';
import { ReportService, BugReport, ReportData } from './report.service';
import { ScoreCalculator } from '../utils/scoreUtils';

/**
 * Progress update callback
 */
export interface ScanProgress {
  stage: string;
  current: number;
  total: number;
  message: string;
}

/**
 * Main orchestrator service that coordinates the entire scanning pipeline
 */
export class ScannerService {
  private repoService: RepoService;
  private astService: ASTService;
  private metricsService: MetricsService;
  private rulesService: RulesService;
  private reportService: ReportService;
  private scoreCalculator: ScoreCalculator;

  constructor() {
    this.repoService = new RepoService();
    this.astService = new ASTService();
    this.metricsService = new MetricsService();
    this.rulesService = new RulesService();
    this.reportService = new ReportService();
    this.scoreCalculator = new ScoreCalculator();
  }

  /**
   * Perform complete repository scan
   * @param repoUrl - GitHub repository URL
   * @param onProgress - Optional callback for progress updates
   * @returns Complete bug report
   */
  async scan(
    repoUrl: string,
    onProgress?: (progress: ScanProgress) => void
  ): Promise<BugReport> {
    const scanStartTime = Date.now();
    let repoPath: string | null = null;

    try {
      // Stage 1: Validate repository URL
      onProgress?.({
        stage: 'validating',
        current: 0,
        total: 100,
        message: 'Validating repository URL...'
      });

      if (!this.repoService.isValidGitHubUrl(repoUrl)) {
        throw new Error('Invalid GitHub repository URL');
      }

      // Stage 2: Clone repository
      onProgress?.({
        stage: 'cloning',
        current: 10,
        total: 100,
        message: 'Cloning repository...'
      });

      repoPath = await this.repoService.cloneRepository(repoUrl);

      // Stage 3: Scan for files
      onProgress?.({
        stage: 'scanning',
        current: 20,
        total: 100,
        message: 'Scanning for JavaScript/TypeScript files...'
      });

      const filePaths = await this.repoService.getFiles(repoPath);

      if (filePaths.length === 0) {
        throw new Error('No JavaScript/TypeScript files found in repository');
      }

      // Check file limit to prevent overwhelming scans
      const MAX_FILES = 1000;
      if (filePaths.length > MAX_FILES) {
        throw new Error(
          `Repository is too large (${filePaths.length} files). ` +
          `Maximum supported is ${MAX_FILES} files. ` +
          `Please try a smaller repository or contact support for enterprise scanning.`
        );
      }

      console.log(`Found ${filePaths.length} files to analyze`);

      // Stage 4: Parse files to AST
      onProgress?.({
        stage: 'parsing',
        current: 30,
        total: 100,
        message: `Parsing ${filePaths.length} files...`
      });

      const astResults = await this.astService.parseFiles(filePaths);
      const successfullyParsed = this.astService.getSuccessfullyParsed(astResults);

      console.log(
        `Successfully parsed ${successfullyParsed.length}/${filePaths.length} files`
      );

      // Stage 5: Extract complexity metrics
      onProgress?.({
        stage: 'metrics',
        current: 45,
        total: 100,
        message: 'Extracting complexity metrics...'
      });

      const fileMetrics = this.metricsService.extractMetricsForFiles(successfullyParsed);

      // Stage 6: Run detection rules
      onProgress?.({
        stage: 'rules',
        current: 60,
        total: 100,
        message: `Running ${this.rulesService.getRuleCount()} detection rules...`
      });

      const violations = await this.rulesService.runAllRules(successfullyParsed);

      console.log(`Detected ${violations.length} violations`);

      // Stage 7: Calculate scores
      onProgress?.({
        stage: 'scoring',
        current: 75,
        total: 100,
        message: 'Calculating risk scores...'
      });

      const fileScores = this.scoreCalculator.calculateScoresForFiles(
        fileMetrics,
        violations
      );

      // Stage 8: Detect hotspots
      onProgress?.({
        stage: 'hotspots',
        current: 85,
        total: 100,
        message: 'Detecting critical hotspots...'
      });

      const hotspots = this.scoreCalculator.detectHotspots(fileScores, 10);

      // Stage 9: Generate report
      onProgress?.({
        stage: 'report',
        current: 95,
        total: 100,
        message: 'Generating comprehensive report...'
      });

      const reportData: ReportData = {
        repoUrl,
        filePaths,
        fileMetrics,
        violations,
        fileScores,
        hotspots,
        scanStartTime
      };

      const report = this.reportService.generateDetailedReport(reportData);

      // Stage 10: Complete
      onProgress?.({
        stage: 'complete',
        current: 100,
        total: 100,
        message: 'Scan complete!'
      });

      return report;
    } catch (error: any) {
      console.error('Scan failed:', error.message);
      throw error;
    } finally {
      // Cleanup: Remove cloned repository
      if (repoPath) {
        try {
          await this.repoService.cleanup(repoPath);
        } catch (cleanupError: any) {
          console.error('Cleanup failed:', cleanupError.message);
        }
      }
    }
  }

  /**
   * Get scan statistics (for testing/monitoring)
   */
  getStatistics() {
    return {
      registeredRules: this.rulesService.getRuleCount(),
      supportedFileTypes: ['.js', '.ts', '.jsx', '.tsx']
    };
  }
}
