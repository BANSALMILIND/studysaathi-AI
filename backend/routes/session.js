const express = require('express');
const router = express.Router();
const { createSession, joinSession, getSession, endSession, getMySessions } = require('../controllers/sessionController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create', protect, createSession);
router.post('/join', protect, joinSession);
router.get('/my', protect, getMySessions);
router.get('/:id', protect, getSession);
router.put('/:id/end', protect, endSession);

module.exports = router;
