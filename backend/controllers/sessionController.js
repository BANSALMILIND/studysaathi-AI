const Session = require('../models/Session');
const crypto = require('crypto');

const createSession = async (req, res) => {
  try {
    const { title, subject } = req.body;
    const sessionCode = crypto.randomBytes(4).toString('hex').toUpperCase();

    const session = await Session.create({
      title,
      subject,
      host: req.user._id,
      participants: [req.user._id],
      sessionCode,
    });

    res.status(201).json(session);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const joinSession = async (req, res) => {
  try {
    const { sessionCode } = req.body;
    const session = await Session.findOne({ sessionCode, isActive: true });
    if (!session) return res.status(404).json({ message: 'Session not found or inactive' });

    if (!session.participants.includes(req.user._id)) {
      session.participants.push(req.user._id);
      await session.save();
    }

    res.json(session);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('host', 'name email')
      .populate('participants', 'name email');
    if (!session) return res.status(404).json({ message: 'Session not found' });
    res.json(session);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const endSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    session.isActive = false;
    session.endTime = new Date();
    session.duration = Math.floor((session.endTime - session.startTime) / 60000);
    await session.save();

    res.json({ message: 'Session ended', session });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMySessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      $or: [{ host: req.user._id }, { participants: req.user._id }]
    }).populate('host', 'name').sort({ createdAt: -1 });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createSession, joinSession, getSession, endSession, getMySessions };
