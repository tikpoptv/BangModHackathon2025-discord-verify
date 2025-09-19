import { Router } from 'express';
import multer from 'multer';
import { ImportController } from '../controllers/ImportController';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const importController = new ImportController();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('กรุณาอัปโหลดไฟล์ CSV เท่านั้น'));
    }
  }
});

// @route POST /api/import/data
// @access Private (Admin only)
router.post('/data', authenticateToken, upload.single('csvFile'), importController.importData);

export default router;
