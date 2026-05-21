const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  college: { type: String, default: '' },
  branch: { type: String, default: '' },
  semester: { type: Number, default: 1 },
  avatar: { type: String, default: '' },
  weakTopics: [{ subject: String, topic: String, score: Number }],
  totalStudyTime: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
