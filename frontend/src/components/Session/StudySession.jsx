import { useState, useEffect, useRef } from 'react';
import { createSession, joinSession, getMySessions, endSession } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSend, FiPlus, FiLogIn } from 'react-icons/fi';
import { io } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const StudySession = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [createForm, setCreateForm] = useState({ title: '', subject: '' });
  const [joinCode, setJoinCode] = useState('');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    getMySessions().then(({ data }) => setSessions(data));
    socketRef.current = io(process.env.REACT_APP_SOCKET_URL);
    socketRef.current.on('receive_message', (data) => {
      setMessages(prev => [...prev, data]);
    });
    socketRef.current.on('user_typing', (data) => {
      setTypingUser(data.userName);
      setIsTyping(true);
      setTimeout(() => setIsTyping(false), 2000);
    });
    return () => socketRef.current.disconnect();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleCreate = async () => {
    try {
      const { data } = await createSession(createForm);
      setSessions(prev => [data, ...prev]);
      enterSession(data);
      setShowCreate(false);
      toast.success(`Session created! Code: ${data.sessionCode} 🎉`);
    } catch (err) { toast.error('Failed to create session'); }
  };

  const handleJoin = async () => {
    try {
      const { data } = await joinSession({ sessionCode: joinCode.toUpperCase() });
      enterSession(data);
      setShowJoin(false);
      toast.success('Joined session! 🚀');
    } catch (err) { toast.error(err.response?.data?.message || 'Invalid session code'); }
  };

  const enterSession = (session) => {
    setActiveSession(session);
    setMessages(session.messages || []);
    socketRef.current.emit('join_session', session._id);
  };

  const sendMessage = () => {
    if (!input.trim() || !activeSession) return;
    const msgData = {
      sessionId: activeSession._id,
      senderName: user.name,
      content: input,
      timestamp: new Date()
    };
    socketRef.current.emit('send_message', msgData);
    setInput('');
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    socketRef.current.emit('typing', { sessionId: activeSession?._id, userName: user.name });
  };

  if (activeSession) {
    return (
      <div className="session-container">
        <div className="session-header">
          <button className="btn-back" onClick={() => setActiveSession(null)}><FiArrowLeft /></button>
          <div>
            <h2>{activeSession.title}</h2>
            <p>Code: <strong>{activeSession.sessionCode}</strong> • {activeSession.subject}</p>
          </div>
        </div>
        <div className="chat-messages session-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.senderName === user.name ? 'user' : 'assistant'}`}>
              <div className="message-avatar">{msg.senderName === user.name ? '👤' : '👥'}</div>
              <div className="message-bubble">
                <small>{msg.senderName}</small>
                <p>{msg.content}</p>
              </div>
            </div>
          ))}
          {isTyping && <p className="typing-indicator">{typingUser} is typing...</p>}
          <div ref={messagesEndRef} />
        </div>
        <div className="chat-input">
          <textarea placeholder="Type a message..." value={input}
            onChange={handleTyping}
            onKeyPress={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }}}
            rows={2} />
          <button className="btn-send" onClick={sendMessage}><FiSend /></button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}><FiArrowLeft /> Back</button>
        <h1>👥 Study Sessions</h1>
      </div>

      <div className="session-actions">
        <button className="btn-primary" onClick={() => setShowCreate(true)}><FiPlus /> Create Session</button>
        <button className="btn-secondary" onClick={() => setShowJoin(true)}><FiLogIn /> Join Session</button>
      </div>

      {showCreate && (
        <div className="card">
          <h2>Create Study Session</h2>
          <div className="form-group">
            <label>Session Title</label>
            <input placeholder="e.g. DSA Revision" value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Subject</label>
            <input placeholder="e.g. Data Structures" value={createForm.subject}
              onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })} />
          </div>
          <button className="btn-primary" onClick={handleCreate}>Create 🚀</button>
        </div>
      )}

      {showJoin && (
        <div className="card">
          <h2>Join Session</h2>
          <div className="form-group">
            <label>Session Code</label>
            <input placeholder="Enter 8-digit session code" value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)} />
          </div>
          <button className="btn-primary" onClick={handleJoin}>Join 🚀</button>
        </div>
      )}

      <div className="card">
        <h2>My Sessions ({sessions.length})</h2>
        {sessions.length === 0 ? (
          <p className="empty-state">No sessions yet! Create or join one above 👆</p>
        ) : (
          sessions.map((s) => (
            <div key={s._id} className="session-item" onClick={() => enterSession(s)}>
              <div>
                <h3>{s.title}</h3>
                <p>{s.subject} • {s.participants.length} participants • Code: {s.sessionCode}</p>
              </div>
              <span className={`status-badge ${s.isActive ? 'active' : 'ended'}`}>
                {s.isActive ? '🟢 Active' : '🔴 Ended'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudySession;
