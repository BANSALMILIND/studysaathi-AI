# 📚 StudySaathiAI

An AI-powered personalized tutor built with the MERN stack.

## 🚀 Features
- JWT Authentication
- Upload curriculum PDFs
- AI-generated notes, tests & assignments
- Handwritten answer sheet grading (GPT-4 Vision)
- Real-time study sessions (Socket.io)
- AI doubt-solving chatbot

## 🛠️ Setup

### Backend
```bash
cd backend
npm install
# Fill in your .env file (copy from .env.example)
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm start
```

## 🔑 Environment Variables (backend/.env)
```
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
OPENAI_API_KEY=your_openai_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

## 📁 Tech Stack
- MongoDB + Mongoose
- Express.js
- React.js + React Router
- Node.js
- Socket.io (real-time)
- Cloudfare (AI features)
- Cloudinary (file storage)
