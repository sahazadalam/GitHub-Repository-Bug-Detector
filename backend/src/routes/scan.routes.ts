import express from 'express';
import { ScanController } from '../controllers/scan.controller';

const router = express.Router();
const scanController = new ScanController();

// POST /api/scan - Start a new scan
router.post('/scan', scanController.startScan);

// GET /api/scan/:id - Get scan results
router.get('/scan/:id', scanController.getScanResults);

// GET /api/scan/:id/progress - Server-Sent Events for progress
router.get('/scan/:id/progress', scanController.getScanProgress);

// GET /api/stats - Get scanner statistics
router.get('/stats', scanController.getStats);

export default router;
