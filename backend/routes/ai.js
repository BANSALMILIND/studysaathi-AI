const express = require('express');
const router = express.Router();
const {
  generateNotes,
  generateTest,
  generateAssignment,
  solveDoubt,
  gradeSubmission,
  getMySubmissions
} = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

router.post('/notes', protect, generateNotes);
router.post('/test', protect, generateTest);
router.post('/assignment', protect, generateAssignment);
router.post('/doubt', protect, solveDoubt);
router.post('/grade', protect, upload.single('answerSheet'), gradeSubmission);
router.get('/submissions', protect, getMySubmissions);

module.exports = router;
