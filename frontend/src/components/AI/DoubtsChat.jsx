import { useState } from 'react';
import { solveDoubt } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';

const DoubtsChat = () => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm StudySaathiAI 🤖 Ask me anything about your studies! What subject are you studying today?" }
  ]);
  const [input, setInput] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMessage = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const history = newMessages.slice(1).map(m => ({ role: m.role, content: m.content }));
      const { data } = await solveDoubt({ question: input, subject, conversationHistory: history });
      setMessages([...newMessages, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      toast.error('Failed to get answer');
      setMessages([...newMessages, { role: 'assistant', content: '❌ Sorry, I had trouble answering that. Please try again!' }]);
    } finally { setLoading(false); }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}><FiArrowLeft /> Back</button>
        <h1>💬 Solve Doubts</h1>
      </div>

      <div className="card" style={{ padding: '1rem' }}>
        <div className="form-group">
          <input type="text" placeholder="Subject (optional — e.g. Data Structures)"
            value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
      </div>

      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'assistant' ? '🤖' : '👤'}
              </div>
              <div className="message-bubble">
                {msg.content.split('\n').map((line, j) => <p key={j}>{line}</p>)}
              </div>
            </div>
          ))}
          {loading && (
            <div className="message assistant">
              <div className="message-avatar">🤖</div>
              <div className="message-bubble typing">
                <span></span><span></span><span></span>
              </div>
            </div>
          )}
        </div>

        <div className="chat-input">
          <textarea
            placeholder="Ask your doubt here... (Press Enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            rows={2}
          />
          <button className="btn-send" onClick={handleSend} disabled={loading || !input.trim()}>
            <FiSend />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DoubtsChat;
