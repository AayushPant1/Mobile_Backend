import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { CreateReportDto } from '../dtos/index';
import { Report } from '../models/report.model';
import { sendCreated } from '../utils/response';

const router = Router();
router.use(authenticate);

router.post('/', validate(CreateReportDto), async (req, res, next) => {
  try {
    const report = await Report.create({ reporter: req.user!.id, ...req.body });
    sendCreated(res, report, 'Report submitted');
  } catch (e) { next(e); }
});

router.get('/mine', async (req, res, next) => {
  try {
    const reports = await Report.find({ reporter: req.user!.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: reports });
  } catch (e) { next(e); }
});

export default router;