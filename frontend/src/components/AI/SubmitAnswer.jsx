import { useState, useEffect } from 'react';
import { getMySubmissions, gradeSubmission } from '../../utils/api';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiArrowLeft, FiUpload, FiCheckCircle, FiFileText } from 'react-icons/fi';
import toast from 'react-hot-toast';

const SubmitAnswer = () => {
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null); // Added for image preview
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // Combined feedback and score
  
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        const { data } = await getMySubmissions();
        const pending = data.filter(s => s.status === 'pending');
        setSubmissions(pending);
        if (location.state?.submissionId) setSelectedSubmission(location.state.submissionId);
      } catch (err) {
        toast.error("Failed to load submissions");
      }
    };
    fetchSubmissions();
  }, [location.state]);

  // Handle file selection and generate preview
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (selectedFile.type.startsWith('image/')) {
        setPreview(URL.createObjectURL(selectedFile));
      } else {
        setPreview(null); // No preview for PDFs
      }
    }
  };

const handleGrade = async () => {
    if (!selectedSubmission) return toast.error('Select a submission!');
    if (!file) return toast.error('Upload your answer sheet!');
    
    setLoading(true);
    setResult(null);

    // Create a "loading toast" that stays active until the process finishes
    const gradingToast = toast.loading('🤖 AI is reading your answers... hang tight!');

    try {
      const formData = new FormData();
      formData.append('answerSheet', file);
      formData.append('submissionId', selectedSubmission);
      
      const { data } = await gradeSubmission(formData);
      
      // If backend sends a custom error in the data body instead of throwing
      if (data.error || data.success === false) {
        throw new Error(data.message || "The AI had trouble reading this specific image.");
      }

      setResult({
        feedback: data.feedback,
        score: data.score
      });

      toast.success(`Grading Complete! 🎉`, { id: gradingToast });
    } catch (err) {
      console.error("Full Error Object:", err);

      // Handle specific error types
      let friendlyMessage = 'AI Grading failed. Please try a clearer photo.';
      
      if (err.response?.status === 413) {
        friendlyMessage = "File too large! Try a smaller image size.";
      } else if (err.response?.status === 504) {
        friendlyMessage = "Server timeout. The AI is taking longer than usual.";
      } else if (err.message) {
        friendlyMessage = err.message;
      }

      toast.error(friendlyMessage, { id: gradingToast });
    } finally { 
      setLoading(false); 
    }
  };
  return (
    <div className="page-container">
      <div className="page-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}>
          <FiArrowLeft /> Back to Dashboard
        </button>
        <h1>📤 Submit Answer Sheet</h1>
      </div>

      <div className="grid-layout"> {/* Suggesting a 2-column layout if results are present */}
        <div className="card">
          <h2>Upload Handwritten Answers</h2>
          <p className="hint">📸 Take a clear photo of your handwritten work for the best AI accuracy.</p>

          <div className="form-group">
            <label>Select Your Assignment</label>
            <select 
              className="custom-select"
              value={selectedSubmission} 
              onChange={(e) => setSelectedSubmission(e.target.value)}
            >
              <option value="">-- Choose a pending task --</option>
              {submissions.map(s => (
                <option key={s._id} value={s._id}>
                  {s.subject} — {s.type}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Answer Sheet (Photo or PDF)</label>
            <div 
              className={`file-upload-area ${preview ? 'has-preview' : ''}`} 
              onClick={() => document.getElementById('answerInput').click()}
            >
              {preview ? (
                <img src={preview} alt="Preview" className="upload-preview" />
              ) : (
                <>
                  <FiUpload size={30} />
                  <p>{file ? file.name : 'Click to upload or drag & drop'}</p>
                  <span>Supported: JPG, PNG, PDF</span>
                </>
              )}
            </div>
            <input 
              id="answerInput" 
              type="file" 
              accept=".pdf,.jpg,.jpeg,.png"
              style={{ display: 'none' }} 
              onChange={handleFileChange} 
            />
          </div>

          <button 
            className="btn-primary" 
            onClick={handleGrade} 
            disabled={loading || !file || !selectedSubmission}
          >
            {loading ? (
              <span className="loader-text">🤖 AI is analyzing your handwriting...</span>
            ) : (
              <span className="btn-content">✨ Grade with AI</span>
            )}
          </button>
        </div>

        {result && (
          <div className="card result-card animate-fade-in">
            <div className="score-section">
              <div className="score-circle">
                <span className="score-value">{result.score}</span>
                <span className="score-label">Total Score</span>
              </div>
              <FiCheckCircle className="success-icon" />
            </div>
            
            <div className="feedback-section">
              <h3><FiFileText /> AI Feedback</h3>
              <div className="feedback-text">
                {result.feedback.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubmitAnswer;