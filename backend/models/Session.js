const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  subject: { type: String, default: '' },
  sessionCode: { type: String, unique: true },
  isActive: { type: Boolean, default: true },
  messages: [{
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    senderName: String,
    content: String,
    timestamp: { type: Date, default: Date.now }
  }],
  duration: { type: Number, default: 0 },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
