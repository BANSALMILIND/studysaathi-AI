const express = require('express');
const router = express.Router();
const { uploadCurriculum, getMyCurriculums, deleteCurriculum } = require('../controllers/curriculumController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

router.post('/upload', protect, upload.single('pdf'), uploadCurriculum);
router.get('/my', protect, getMyCurriculums);
router.delete('/:id', protect, deleteCurriculum);

module.exports = router;
