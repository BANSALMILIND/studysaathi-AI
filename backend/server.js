process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// ... (previous code)

// Middleware
app.use(cors());

// --- ADD THESE TWO LINES HERE ---
app.use(express.json({ limit: '10mb' })); 
app.use(express.urlencoded({ limit: '10mb', extended: true }));
// --------------------------------

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/curriculum', require('./routes/curriculum'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/session', require('./routes/session'));

// Health check
app.get('/', (req, res) => res.json({ message: '🚀 StudySaathiAI Backend Running!' }));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB Connected!');
    // Keep MongoDB alive — ping every 5 minutes so cluster never pauses
    setInterval(async () => {
      try {
        await mongoose.connection.db.admin().ping();
        console.log('🏓 MongoDB ping OK');
      } catch (err) {
        console.log('🔄 MongoDB reconnecting...');
      }
    }, 300000);
  })
  .catch((err) => console.log('❌ MongoDB Error:', err));

// Socket.io — Real time study sessions
io.on('connection', (socket) => {
  console.log('🟢 User connected:', socket.id);

  socket.on('join_session', (sessionId) => {
    socket.join(sessionId);
    console.log(`User joined session: ${sessionId}`);
    socket.to(sessionId).emit('user_joined', { socketId: socket.id });
  });

  socket.on('send_message', (data) => {
    io.to(data.sessionId).emit('receive_message', data);
  });

  socket.on('typing', (data) => {
    socket.to(data.sessionId).emit('user_typing', data);
  });

  socket.on('stop_typing', (data) => {
    socket.to(data.sessionId).emit('user_stop_typing', data);
  });

  socket.on('disconnect', () => {
    console.log('🔴 User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 StudySaathiAI Server running on port ${PORT}`);
});