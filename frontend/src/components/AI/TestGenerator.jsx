import { useState, useEffect } from 'react';
import { getMyCurriculums, generateTest, generateAssignment, getMySubmissions } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

const TestGenerator = () => {
  const [curriculums, setCurriculums] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [type, setType] = useState('test');
  
  // NEW STATES FOR MODULAR LOGIC
  const [selectedModules, setSelectedModules] = useState([1]); 
  const [totalMarks, setTotalMarks] = useState(20);
  
  const [difficulty, setDifficulty] = useState('medium');
  const [questions, setQuestions] = useState([]);
  const [submissionId, setSubmissionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    getMyCurriculums().then(({ data }) => setCurriculums(data));
    getMySubmissions().then(({ data }) => setSubmissions(data));
  }, []);

  // Helper to toggle modules in the array
  const toggleModule = (mod) => {
    if (selectedModules.includes(mod)) {
      if (selectedModules.length === 1) return; // Keep at least one
      setSelectedModules(selectedModules.filter(m => m !== mod));
    } else {
      setSelectedModules([...selectedModules, mod]);
    }
  };

  const handleGenerate = async () => {
    if (!selectedId) return toast.error('Please select a subject!');
    if (selectedModules.length === 0) return toast.error('Select at least one module!');

    setLoading(true);
    setQuestions([]);
    try {
      const fn = type === 'test' ? generateTest : generateAssignment;
      
      // PAYLOAD MATCHES YOUR NEW AICONTROLLER
      const payload = { 
        curriculumId: selectedId, 
        moduleNumbers: selectedModules, // Array [1, 2...]
        totalMarks: totalMarks           // Number (20, 30, 50)
      };

      if (type === 'test') payload.difficulty = difficulty;

      const { data } = await fn(payload);
      setQuestions(data.questions);
      setSubmissionId(data.submission._id);
      toast.success(`${type === 'test' ? 'Test' : 'Assignment'} generated! 🎯`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}><FiArrowLeft /> Back</button>
        <h1>📝 Tests & Assignments</h1>
      </div>

      <div className="card">
        <h2>Generate New</h2>
        <div className="type-toggle">
          <button className={`toggle-btn ${type === 'test' ? 'active' : ''}`} onClick={() => setType('test')}>🧪 Test</button>
          <button className={`toggle-btn ${type === 'assignment' ? 'active' : ''}`} onClick={() => setType('assignment')}>📋 Assignment</button>
        </div>

        <div className="subject-grid">
          {curriculums.map((c) => (
            <div key={c._id} className={`subject-card ${selectedId === c._id ? 'selected' : ''}`}
              onClick={() => setSelectedId(c._id)}>
              <span>📘</span><p>{c.subject}</p><small>Sem {c.semester}</small>
            </div>
          ))}
        </div>

        {/* NEW MODULE SELECTION SECTION */}
        <div className="form-group" style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '10px', color: '#94a3b8' }}>Select Modules</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {[1, 2, 3, 4, 5, 6].map(m => (
              <button
                key={m}
                onClick={() => toggleModule(m)}
                className={`module-chip ${selectedModules.includes(m) ? 'active' : ''}`}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  border: '1px solid #334155',
                  backgroundColor: selectedModules.includes(m) ? '#6366f1' : '#1e293b',
                  color: 'white',
                  cursor: 'pointer',
                  transition: '0.2s'
                }}
              >
                Module {m}
              </button>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Exam Marks</label>
            <select value={totalMarks} onChange={(e) => setTotalMarks(Number(e.target.value))}>
              <option value={20}>20 Marks (2 Questions)</option>
              <option value={30}>30 Marks (3 Questions)</option>
              <option value={50}>50 Marks (5 Questions)</option>
            </select>
          </div>
          {type === 'test' && (
            <div className="form-group">
              <label>Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard (Faculty Level)</option>
              </select>
            </div>
          )}
        </div>

        <button className="btn-primary" onClick={handleGenerate} disabled={loading || !selectedId}>
          {loading ? '🤖 Generating...' : `✨ Generate ${type === 'test' ? 'Test' : 'Assignment'}`}
        </button>
      </div>

      {questions.length > 0 && (
        <div className="card">
          <div className="notes-header">
            <h2>📋 Your Questions</h2>
            <button className="btn-secondary" onClick={() => navigate('/submit', { state: { submissionId } })}>
              <FiCheckCircle style={{ marginRight: '8px' }} /> Submit Answer Sheet
            </button>
          </div>
          {questions.map((q, i) => (
            <div key={i} className="question-card">
              <h3>Q{i + 1}: {q.question}</h3>
              <p style={{ color: '#6366f1', fontSize: '0.9rem', marginTop: '5px' }}>[10 Marks]</p>
            </div>
          ))}
          <p className="hint">💡 Write your answers on paper, then submit your answer sheet for AI grading!</p>
        </div>
      )}

      {submissions.length > 0 && (
        <div className="card">
          <h2>📊 Previous Submissions</h2>
          {submissions.map((s) => (
            <div key={s._id} className="submission-item">
              <div>
                <h3>{s.subject} — {s.type}</h3>
                <p>{new Date(s.createdAt).toLocaleDateString()}</p>
              </div>
              <div className={`status-badge ${s.status}`}>
                {s.status === 'graded' ? `${s.score}/${s.totalMarks}` : 'Pending'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TestGenerator;