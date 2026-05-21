import { useState, useEffect } from 'react';
import { getMyCurriculums } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiDownload, FiCopy } from 'react-icons/fi';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import axios from 'axios';

const API = axios.create({ baseURL: process.env.REACT_APP_API_URL });
API.interceptors.request.use((req) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.token) req.headers.Authorization = `Bearer ${user.token}`;
  return req;
});

const NotesGenerator = () => {
  const [curriculums, setCurriculums] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [moduleNum, setModuleNum] = useState('');
  const [notes, setNotes] = useState('');
  const [currentModule, setCurrentModule] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getMyCurriculums().then(({ data }) => setCurriculums(data)).catch(console.error);
  }, []);

  const handleGenerate = async () => {
    if (!selectedId) return toast.error('Please select a subject first!');
    const num = parseInt(moduleNum);
    if (!moduleNum || isNaN(num) || num < 1 || num > 10) {
      return toast.error('Please select a module number 1-10!');
    }
    setLoading(true);
    setNotes('');
    try {
      const { data } = await API.post('/ai/notes', {
        curriculumId: selectedId,
        moduleNumber: num
      });
      if (data.error) {
        toast.error(`Module ${num} not found in ${selectedSubject}!`);
        return;
      }
      setNotes(data.notes);
      setCurrentModule(data.moduleName || `Module ${num}`);
      toast.success(`Module ${num} notes generated!`);
    } catch (err) {
      const msg = err.response?.data?.message || '';
      if (msg.includes('not found') || msg.includes('does not exist')) {
        toast.error(`Module ${num} does not exist in ${selectedSubject}!`);
      } else {
        toast.error(msg || 'Failed to generate notes');
      }
    } finally {
      setLoading(false);
    }
  };

  const cleanText = (text) => text
    .replace(/[\u{1F300}-\u{1FFFF}]/gu, '')
    .replace(/[\u{2600}-\u{26FF}]/gu, '')
    .replace(/[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[^\x00-\x7F]/g, '')
    .trim();

  const handleDownloadPDF = () => {
    if (!notes) return;
    setDownloading(true);
    try {
      const subject = selectedSubject || 'Notes';
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;
      const maxWidth = pageWidth - margin * 2;
      let y = 45;

      doc.setFillColor(108, 99, 255);
      doc.rect(0, 0, pageWidth, 35, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('StudySaathiAI', margin, 14);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'normal');
      doc.text('Subject: ' + cleanText(subject) + ' - ' + cleanText(currentModule), margin, 24);
      doc.setFontSize(9);
      doc.text('Generated on ' + new Date().toLocaleDateString(), margin, 31);

      const addNewPage = () => {
        doc.addPage();
        doc.setFillColor(108, 99, 255);
        doc.rect(0, 0, pageWidth, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('StudySaathiAI - ' + cleanText(subject), margin, 8);
        y = 22;
      };

      const checkPage = (space) => { if (y + space > pageHeight - 15) addNewPage(); };

      const lines = notes.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const rawLine = lines[i];
        const trimmed = rawLine.trim();
        if (trimmed === '') { y += 3; continue; }

        if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
          const heading = cleanText(trimmed.replace(/\*\*/g, ''));
          checkPage(14); y += 3;
          doc.setFillColor(235, 233, 255);
          doc.rect(margin - 3, y - 5, maxWidth + 6, 10, 'F');
          doc.setFillColor(108, 99, 255);
          doc.rect(margin - 3, y - 5, 3, 10, 'F');
          doc.setTextColor(76, 68, 204); doc.setFontSize(12); doc.setFont('helvetica', 'bold');
          doc.text(heading, margin + 2, y + 1); y += 11; continue;
        }

        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          const bullet = cleanText(trimmed.substring(2).replace(/\*\*/g, ''));
          doc.setFontSize(10); doc.setFont('helvetica', 'normal');
          const wrapped = doc.splitTextToSize(bullet, maxWidth - 8);
          checkPage(wrapped.length * 6 + 2);
          doc.setTextColor(108, 99, 255); doc.text('*', margin + 1, y);
          doc.setTextColor(50, 50, 50); doc.text(wrapped, margin + 6, y);
          y += wrapped.length * 6 + 1; continue;
        }

        if (trimmed.startsWith('`') || rawLine.startsWith('    ')) {
          const code = cleanText(trimmed.replace(/`/g, ''));
          if (code) {
            doc.setFontSize(9); doc.setFont('courier', 'normal');
            const wrapped = doc.splitTextToSize(code, maxWidth - 8);
            const blockH = wrapped.length * 5 + 6;
            checkPage(blockH + 4);
            doc.setFillColor(30, 30, 46);
            doc.rect(margin - 2, y - 4, maxWidth + 4, blockH, 'F');
            doc.setTextColor(67, 217, 173);
            wrapped.forEach((wl, wi) => { doc.text(wl, margin + 2, y + wi * 5); });
            y += blockH + 2;
          }
          continue;
        }

        if (/^\d+[\.\d]*\s/.test(trimmed)) {
          const text = cleanText(trimmed.replace(/\*\*/g, ''));
          doc.setFontSize(11); doc.setFont('helvetica', 'bold');
          const wrapped = doc.splitTextToSize(text, maxWidth);
          checkPage(wrapped.length * 7 + 2);
          doc.setTextColor(76, 68, 204); doc.text(wrapped, margin, y);
          y += wrapped.length * 7 + 2; continue;
        }

        const text = cleanText(trimmed.replace(/\*\*/g, ''));
        if (text) {
          doc.setFontSize(10); doc.setFont('helvetica', 'normal');
          const wrapped = doc.splitTextToSize(text, maxWidth);
          checkPage(wrapped.length * 6 + 1);
          doc.setTextColor(50, 50, 50); doc.text(wrapped, margin, y);
          y += wrapped.length * 6 + 1;
        }
      }

      const totalPages = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setFillColor(108, 99, 255);
        doc.rect(0, pageHeight - 12, pageWidth, 12, 'F');
        doc.setTextColor(255, 255, 255); doc.setFontSize(8); doc.setFont('helvetica', 'normal');
        doc.text('StudySaathiAI - Your AI-Powered Study Companion', margin, pageHeight - 5);
        doc.text('Page ' + p + ' of ' + totalPages, pageWidth - margin - 18, pageHeight - 5);
      }

      doc.save(cleanText(subject) + '_' + cleanText(currentModule) + '_Notes.pdf');
      toast.success('PDF saved! ' + totalPages + ' pages!');
    } catch (err) {
      console.error(err);
      toast.error('PDF failed: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}><FiArrowLeft /> Back</button>
        <h1>📝 Generate Notes</h1>
      </div>

      <div className="card">
        <h2>Select Subject</h2>
        {curriculums.length === 0 ? (
          <div className="empty-state">
            <p>No subjects found! <span className="link" onClick={() => navigate('/curriculum')}>Upload a curriculum first →</span></p>
          </div>
        ) : (
          <>
            <div className="subject-grid">
              {curriculums.map((c) => (
                <div key={c._id}
                  className={`subject-card ${selectedId === c._id ? 'selected' : ''}`}
                  onClick={() => { setSelectedId(c._id); setSelectedSubject(c.subject); setNotes(''); setModuleNum(''); }}>
                  <span>📘</span>
                  <p>{c.subject}</p>
                  <small>Sem {c.semester}</small>
                </div>
              ))}
            </div>

            {selectedId && (
              <div style={{ marginTop: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontWeight: '600', fontSize: '0.875rem' }}>
                  Select Module Number (1-10)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  {[1,2,3,4,5,6,7,8,9,10].map(n => (
                    <button key={n} onClick={() => setModuleNum(String(n))}
                      style={{
                        width: '44px', height: '44px', borderRadius: '10px',
                        border: moduleNum === String(n) ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: moduleNum === String(n) ? 'rgba(108,99,255,0.2)' : 'var(--bg)',
                        color: moduleNum === String(n) ? 'var(--primary)' : 'var(--text-muted)',
                        fontWeight: '700', fontSize: '1rem', cursor: 'pointer', transition: 'all 0.2s'
                      }}>
                      {n}
                    </button>
                  ))}
                </div>
                {moduleNum && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    Generating notes for <strong style={{ color: 'var(--primary)' }}>Module {moduleNum}</strong> of <strong style={{ color: 'var(--text)' }}>{selectedSubject}</strong>
                  </p>
                )}
              </div>
            )}

            <button className="btn-primary" onClick={handleGenerate} disabled={loading || !selectedId || !moduleNum}>
              {loading ? `🤖 Generating Module ${moduleNum} notes...` : `✨ Generate Module ${moduleNum || '?'} Notes`}
            </button>
          </>
        )}
      </div>

      {notes && (
        <div className="card notes-output">
          <div className="notes-header">
            <h2>📖 {currentModule} — Notes</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn-secondary" onClick={() => { navigator.clipboard.writeText(notes); toast.success('Copied!'); }}>
                <FiCopy /> Copy
              </button>
              <button className="btn-secondary" onClick={handleDownloadPDF} disabled={downloading}>
                <FiDownload /> {downloading ? 'Generating...' : 'Save PDF'}
              </button>
            </div>
          </div>
          <div className="notes-content">
            {notes.split('\n').map((line, i) => {
              const trimmed = line.trim();
              if (trimmed.startsWith('**') && trimmed.endsWith('**'))
                return <h3 key={i} style={{ color: '#8B84FF', marginTop: '1rem', marginBottom: '0.3rem' }}>{trimmed.replace(/\*\*/g, '')}</h3>;
              if (trimmed.startsWith('* ') || trimmed.startsWith('- '))
                return <p key={i} style={{ paddingLeft: '0.5rem' }}>• {trimmed.substring(2).replace(/\*\*/g, '')}</p>;
              if (trimmed.startsWith('`') || line.startsWith('    '))
                return <code key={i} style={{ display: 'block', background: '#1a1a2e', padding: '0.4rem 0.75rem', borderRadius: '6px', margin: '0.3rem 0', color: '#43D9AD', fontFamily: 'monospace', fontSize: '0.85rem' }}>{trimmed.replace(/`/g, '')}</code>;
              if (/^\d+[\.\d]*\s/.test(trimmed))
                return <p key={i} style={{ color: '#A29BFE', fontWeight: '600', marginTop: '0.5rem' }}>{trimmed.replace(/\*\*/g, '')}</p>;
              if (trimmed === '') return <br key={i} />;
              return <p key={i}>{trimmed.replace(/\*\*/g, '')}</p>;
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotesGenerator;