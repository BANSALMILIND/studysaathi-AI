const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  curriculum: { type: mongoose.Schema.Types.ObjectId, ref: 'Curriculum' },
  subject: { type: String, required: true },
  type: { type: String, enum: ['assignment', 'test'], required: true },
  questions: [{ question: String, correctAnswer: String }],
  submittedPdfUrl: { type: String },
  aiFeedback: { type: String, default: '' },
  score: { type: Number, default: 0 },
  totalMarks: { type: Number, default: 0 },
  weakTopicsDetected: [{ type: String }],
  status: { type: String, enum: ['pending', 'graded'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);
