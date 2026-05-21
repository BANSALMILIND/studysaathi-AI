const mongoose = require('mongoose');

const curriculumSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  semester: { type: Number, required: true },
  pdfUrl: { type: String, required: true },
  pdfPublicId: { type: String },
  extractedText: { type: String, default: '' },
  topics: [{ type: String }],
  generatedNotes: { type: String, default: '' },
  isProcessed: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Curriculum', curriculumSchema);
