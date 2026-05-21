const Curriculum = require('../models/Curriculum');
const { PDFParse } = require('pdf-parse');
const { cloudinary } = require('../config/cloudinary');
const streamifier = require('streamifier');

const uploadToCloudinary = (buffer, filename) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'studysaathi', resource_type: 'auto', public_id: filename },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

const uploadCurriculum = async (req, res) => {
  try {
    const { subject, semester } = req.body;
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    // Step 1: Extract text from buffer FIRST
    let extractedText = '';
    try {
      const pdfParser = new PDFParse();
      const pdfData = await pdfParser.pdf(req.file.buffer);
      extractedText = pdfData.text;
      console.log('✅ PDF extracted:', extractedText.length, 'characters');
      console.log('📄 First 200 chars:', extractedText.substring(0, 200));
    } catch (pdfErr) {
      console.log('PDF extraction warning:', pdfErr.message);
    }

    // Step 2: Upload buffer to Cloudinary
    let pdfUrl = '';
    let pdfPublicId = '';
    try {
      const uploadResult = await uploadToCloudinary(req.file.buffer, `curriculum_${Date.now()}`);
      pdfUrl = uploadResult.secure_url;
      pdfPublicId = uploadResult.public_id;
      console.log('✅ PDF uploaded to Cloudinary');
    } catch (uploadErr) {
      console.log('Cloudinary upload warning:', uploadErr.message);
    }

    const curriculum = await Curriculum.create({
      user: req.user._id,
      subject,
      semester,
      pdfUrl,
      pdfPublicId,
      extractedText,
      isProcessed: extractedText.length > 0,
    });

    res.status(201).json({ message: 'Curriculum uploaded successfully!', curriculum });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyCurriculums = async (req, res) => {
  try {
    const curriculums = await Curriculum.find({ user: req.user._id });
    res.json(curriculums);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteCurriculum = async (req, res) => {
  try {
    await Curriculum.findByIdAndDelete(req.params.id);
    res.json({ message: 'Curriculum deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { uploadCurriculum, getMyCurriculums, deleteCurriculum };