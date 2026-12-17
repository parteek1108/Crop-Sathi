import { Router } from 'express';
import {
  farmerCrops,
  cropStages,
  irrigationSchedule,
  fertilizerSchedule,
  pestManagement,
} from '../data/dashboard.js';

const router = Router();

router.get('/crops', (req, res) => {
  res.json({ success: true, data: farmerCrops });
});

router.get('/:cropName/details', (req, res) => {
  const { cropName } = req.params;

  res.json({
    success: true,
    crop: cropName,
    data: {
      stages: cropStages[cropName] || [],
      irrigation: irrigationSchedule[cropName] || [],
      fertilizer: fertilizerSchedule[cropName] || [],
      pests: pestManagement[cropName] || [],
    },
  });
});

export default router;
