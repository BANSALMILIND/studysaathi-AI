const axios = require('axios');
const Curriculum = require('../models/Curriculum');
const Submission = require('../models/Submission');
const User = require('../models/User');
const pdfParse = require('pdf-parse');
require('dotenv').config();

// Environment Variables
const CF_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const CF_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN; 

// --- SHARED UTILITIES ---

const callCloudflareAI = async (messages) => {
  try {
    const response = await axios.post(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/meta/llama-3-8b-instruct`,
      { messages, max_tokens: 3000 },
      {
        headers: {
          'Authorization': `Bearer ${CF_API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        timeout: 110000 
      }
    );
    return response.data.result.response;
  } catch (error) {
    console.error("Cloudflare AI Error:", error.response ? error.response.data : error.message);
    throw new Error("AI Generation failed.");
  }
};

const VIT_WEBTECH_MODULES = {
  1: "Module 1: Intro to Web Design - HTML5, CSS Selectors, Box Model, Layouts (Flex/Grid), SVG, Canvas.",
  2: "Module 2: JavaScript & AJAX - ES6 Basics, DOM, Events, Async/Await, Fetch, JSON parsing.",
  3: "Module 3: CRUD Operations - NoSQL, MongoDB Basics, Schema, CRUD, Indexing, Aggregation.",
  4: "Module 4: ES6+ Features - Scoping, Destructuring, Spread/Rest, Classes, Inheritance.",
  5: "Module 5: React JS - JSX, Components, State/Props, Hooks, Routing, Lifecycle.",
  6: "Module 6: Node JS - Core Modules, Express Framework, Middleware, API Development."
};

const ensurePDFText = async (curriculum) => {
  if (curriculum.extractedText && curriculum.extractedText.length > 200) return;
  try {
    const pdfResponse = await axios.get(curriculum.pdfUrl, { responseType: 'arraybuffer' });
    const pdfData = await pdfParse(Buffer.from(pdfResponse.data));
    curriculum.extractedText = pdfData.text;
    await curriculum.save();
  } catch (err) {
    console.error("PDF Parsing Error:", err.message);
  }
};

const getContext = (curriculum, moduleNumber) => {
  if (curriculum.extractedText && curriculum.extractedText.length > 200) {
    return `Syllabus Text: ${curriculum.extractedText.substring(0, 4000)}`;
  }
  if (moduleNumber && VIT_WEBTECH_MODULES[moduleNumber] && curriculum.subject?.toUpperCase().includes('WEB')) {
    return `Fallback VIT-AP Syllabus: ${VIT_WEBTECH_MODULES[moduleNumber]}`;
  }
  return `Subject: ${curriculum.subject}`;
};

// --- CONTROLLERS ---

const generateNotes = async (req, res) => {
  try {
    const { curriculumId, moduleNumber = 1 } = req.body;
    const curriculum = await Curriculum.findById(curriculumId);
    if (!curriculum) return res.status(404).json({ message: 'Curriculum not found' });

    await ensurePDFText(curriculum);
    const syllabusContext = getContext(curriculum, moduleNumber);

    const messages = [
      { role: 'system', content: 'You are StudySaathiAI. Generate extremely detailed Markdown notes with examples and code.' },
      { role: 'user', content: `${syllabusContext}\n\nGenerate comprehensive notes for Module ${moduleNumber}. Minimum 800 words.` }
    ];

    const notes = await callCloudflareAI(messages);
    curriculum.generatedNotes = notes;
    await curriculum.save();

    res.json({ notes, moduleName: `Module ${moduleNumber}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const generateTest = async (req, res) => {
  try {
    const { curriculumId, moduleNumbers = [1], totalMarks = 20, difficulty = 'medium' } = req.body;
    const curriculum = await Curriculum.findById(curriculumId);
    if (!curriculum) return res.status(404).json({ message: 'Curriculum not found' });

    await ensurePDFText(curriculum);
    
    let moduleContext = "";
    const isWeb = curriculum.subject?.toUpperCase().includes('WEB');

    if (isWeb) {
        moduleContext = moduleNumbers.map(m => VIT_WEBTECH_MODULES[m]).join("\n");
    } else {
        moduleContext = curriculum.extractedText?.substring(0, 4000) || curriculum.subject;
    }

    const numQuestions = Math.floor(totalMarks / 10);

    const messages = [
      { role: 'system', content: 'Return ONLY a raw JSON array. No markdown, no backticks, no text.' },
      { 
        role: 'user', 
        content: `Syllabus: ${moduleContext}\n\nTask: Generate a ${difficulty} test for Modules: ${moduleNumbers.join(", ")}. Exactly ${numQuestions} questions. Each worth 10 marks. Format: [{"question":"...","correctAnswer":"..."}]` 
      }
    ];

    const content = await callCloudflareAI(messages);
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error("AI output formatting error.");
    const questions = JSON.parse(jsonMatch[0]);

    const submission = await Submission.create({
      user: req.user._id,
      curriculum: curriculumId,
      subject: curriculum.subject,
      type: 'test',
      questions,
      totalMarks: totalMarks,
      status: 'pending'
    });

    res.json({ submission, questions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const generateAssignment = async (req, res) => {
  try {
    const { curriculumId, moduleNumbers = [1], totalMarks = 20 } = req.body;
    const curriculum = await Curriculum.findById(curriculumId);
    if (!curriculum) return res.status(404).json({ message: 'Curriculum not found' });

    await ensurePDFText(curriculum);
    
    const isWeb = curriculum.subject?.toUpperCase().includes('WEB');
    const context = isWeb ? moduleNumbers.map(m => VIT_WEBTECH_MODULES[m]).join("\n") : curriculum.extractedText?.substring(0, 3000);
    const numQuestions = Math.floor(totalMarks / 10);

    const messages = [
      { role: 'system', content: 'Return ONLY a raw JSON array.' },
      { role: 'user', content: `Context: ${context}\n\nGenerate ${numQuestions} assignment questions for Modules ${moduleNumbers.join(", ")}. Format: [{"question":"...","correctAnswer":"..."}]` }
    ];

    const content = await callCloudflareAI(messages);
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    const questions = JSON.parse(jsonMatch[0]);

    const submission = await Submission.create({
      user: req.user._id,
      curriculum: curriculumId,
      subject: curriculum.subject,
      type: 'assignment',
      questions,
      totalMarks: totalMarks,
      status: 'pending'
    });

    res.json({ submission, questions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const solveDoubt = async (req, res) => {
  try {
    const { question, subject, curriculumId, conversationHistory = [] } = req.body;
    let syllabusContext = '';
    if (curriculumId) {
      const curriculum = await Curriculum.findById(curriculumId);
      if (curriculum?.extractedText) {
        syllabusContext = `\nContext: ${curriculum.extractedText.substring(0, 1500)}`;
      }
    }
    const messages = [
      { role: 'system', content: `You are StudySaathiAI, expert in ${subject}.${syllabusContext}` },
      ...conversationHistory.slice(-6),
      { role: 'user', content: question }
    ];
    const answer = await callCloudflareAI(messages);
    res.json({ answer });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.body;
    
    if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
      return res.status(500).json({ message: "Cloudflare credentials missing in .env" });
    }

    if (!req.file) return res.status(400).json({ message: 'No image uploaded' });

    const submission = await Submission.findById(submissionId);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    const questionsText = submission.questions
      .map((q, i) => `Q${i + 1}: ${q.question}\nCorrect Ref: ${q.correctAnswer}`)
      .join('\n\n');

    // Convert image to base64
// ... (inside gradeSubmission function)

// 1. Convert buffer to base64
const imageBase64 = req.file.buffer.toString('base64');

// 2. NEW: Convert base64 to a Byte Array (Uint8Array) 
// This is what Cloudflare Vision models actually expect to prevent 8001 errors
const imageBytes = [...new Uint8Array(req.file.buffer)]; 

const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/meta/llama-3.2-11b-vision-instruct`;

const response = await axios.post(
  url,
  {
    // CHANGE THIS: Instead of 'messages', use 'image' and 'prompt' directly
    image: imageBytes, 
    prompt: `You are an academic grader. The handwriting is cursive. Use technical context to interpret the text. 
             Grade this sheet based on these questions:
             ${questionsText}
             
             Format:
             Score: [X] out of ${submission.totalMarks}
             Feedback: [Analysis]`
  },
  { 
    headers: { 
      'Authorization': `Bearer ${CF_API_TOKEN.trim()}`,
      'Content-Type': 'application/json'
    } 
  }
);

// ... (rest of the function)

    const aiFeedback = response.data.result.response;
    submission.aiFeedback = aiFeedback;
    submission.status = 'graded';

    const scoreMatch = aiFeedback.match(/Score:\s*(\d+)/i);
    if (scoreMatch) submission.score = parseInt(scoreMatch[1]);

    await submission.save();
    res.json({ success: true, feedback: aiFeedback, score: submission.score });

  } catch (error) {
    // 1. Detailed logging for your Antigravity terminal
    console.error("Cloudflare Raw Error:", JSON.stringify(error.response?.data, null, 2));
    
    // 2. Existing logic to show a clean message to your React UI
    const errorMessage = error.response?.status === 403 
      ? "AI Access Denied: Check your Cloudflare Token permissions."
      : "AI Grading failed. Please try again with a clearer photo.";

    res.status(error.response?.status || 500).json({ message: errorMessage });
  }
};

const getMySubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({ user: req.user._id })
      .populate('curriculum', 'subject')
      .sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  generateNotes,
  generateTest,
  generateAssignment,
  solveDoubt,
  gradeSubmission,
  getMySubmissions
};