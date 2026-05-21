import { useState, useEffect } from 'react';
import { uploadCurriculum, getMyCurriculums, deleteCurriculum } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiTrash2, FiUpload } from 'react-icons/fi';
import toast from 'react-hot-toast';

const UploadCurriculum = () => {
  const [form, setForm] = useState({ subject: '', semester: 1 });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [curriculums, setCurriculums] = useState([]);
  const navigate = useNavigate();

  useEffect(() => { fetchCurriculums(); }, []);

  const fetchCurriculums = async () => {
    try {
      const { data } = await getMyCurriculums();
      setCurriculums(data);
    } catch (err) { console.error(err); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a PDF file');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('pdf', file);
      formData.append('subject', form.subject);
      formData.append('semester', form.semester);
      await uploadCurriculum(formData);
      toast.success('Curriculum uploaded! 🎉');
      setForm({ subject: '', semester: 1 });
      setFile(null);
      fetchCurriculums();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    try {
      await deleteCurriculum(id);
      toast.success('Deleted!');
      fetchCurriculums();
    } catch (err) { toast.error('Delete failed'); }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}><FiArrowLeft /> Back</button>
        <h1>📄 Upload Curriculum</h1>
      </div>

      <div className="card">
        <h2>Add New Subject</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Subject Name</label>
            <input type="text" placeholder="e.g. Data Structures, Operating Systems"
              value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Semester</label>
            <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
              {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Upload PDF (Syllabus / Reference Book)</label>
            <div className="file-upload-area" onClick={() => document.getElementById('fileInput').click()}>
              <FiUpload size={30} />
              <p>{file ? file.name : 'Click to select PDF'}</p>
              <span>Supports PDF files</span>
            </div>
            <input id="fileInput" type="file" accept=".pdf" style={{ display: 'none' }}
              onChange={(e) => setFile(e.target.files[0])} />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Uploading...' : '⬆️ Upload Curriculum'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2>My Subjects ({curriculums.length})</h2>
        {curriculums.length === 0 ? (
          <p className="empty-state">No subjects uploaded yet. Add your first one! 👆</p>
        ) : (
          <div className="curriculum-list">
            {curriculums.map((c) => (
              <div key={c._id} className="curriculum-item">
                <div>
                  <h3>📘 {c.subject}</h3>
                  <p>Semester {c.semester} • Uploaded {new Date(c.createdAt).toLocaleDateString()}</p>
                </div>
                <button className="btn-delete" onClick={() => handleDelete(c._id)}>
                  <FiTrash2 />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadCurriculum;
