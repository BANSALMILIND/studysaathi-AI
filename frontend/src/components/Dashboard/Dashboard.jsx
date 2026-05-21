import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyCurriculums, getMySubmissions, getMySessions } from '../../utils/api';
import { FiBook, FiFileText, FiMessageCircle, FiUsers, FiLogOut, FiUpload, FiTrendingUp } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ curriculums: 0, submissions: 0, sessions: 0 });
  const [weakTopics, setWeakTopics] = useState([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [curr, subs, sess] = await Promise.all([
          getMyCurriculums(), getMySubmissions(), getMySessions()
        ]);
        setStats({
          curriculums: curr.data.length,
          submissions: subs.data.length,
          sessions: sess.data.length
        });
      } catch (err) {
        console.error(err);
      }
    };
    fetchStats();
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully!');
    navigate('/login');
  };

  const menuItems = [
    { icon: <FiUpload />, label: 'Upload Curriculum', path: '/curriculum', color: '#6C63FF', desc: 'Add your syllabus & reference books' },
    { icon: <FiBook />, label: 'Generate Notes', path: '/notes', color: '#FF6584', desc: 'AI creates notes from your syllabus' },
    { icon: <FiFileText />, label: 'Tests & Assignments', path: '/tests', color: '#43D9AD', desc: 'Practice with AI-generated questions' },
    { icon: <FiMessageCircle />, label: 'Solve Doubts', path: '/doubts', color: '#FF9F43', desc: 'Ask anything, get instant answers' },
    { icon: <FiUpload />, label: 'Submit Answer Sheet', path: '/submit', color: '#A29BFE', desc: 'Upload handwritten answers for AI grading' },
    { icon: <FiUsers />, label: 'Study Sessions', path: '/sessions', color: '#FD79A8', desc: 'Study together in real-time' },
  ];

  return (
    <div className="dashboard">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <span>📚</span> StudySaathiAI
        </div>
        <div className="nav-user">
          <span>👋 {user?.name}</span>
          <button onClick={handleLogout} className="btn-logout">
            <FiLogOut /> Logout
          </button>
        </div>
      </nav>

      <div className="dashboard-content">
        {/* Welcome Banner */}
        <div className="welcome-banner">
          <div>
            <h1>Welcome back, {user?.name?.split(' ')[0]}! 🚀</h1>
            <p>{user?.college} • {user?.branch} • Semester {user?.semester}</p>
          </div>
          <div className="welcome-emoji">🎓</div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <FiBook className="stat-icon" style={{ color: '#6C63FF' }} />
            <div>
              <h3>{stats.curriculums}</h3>
              <p>Subjects Uploaded</p>
            </div>
          </div>
          <div className="stat-card">
            <FiFileText className="stat-icon" style={{ color: '#43D9AD' }} />
            <div>
              <h3>{stats.submissions}</h3>
              <p>Tests Taken</p>
            </div>
          </div>
          <div className="stat-card">
            <FiUsers className="stat-icon" style={{ color: '#FD79A8' }} />
            <div>
              <h3>{stats.sessions}</h3>
              <p>Study Sessions</p>
            </div>
          </div>
          <div className="stat-card">
            <FiTrendingUp className="stat-icon" style={{ color: '#FF9F43' }} />
            <div>
              <h3>{user?.weakTopics?.length || 0}</h3>
              <p>Weak Topics</p>
            </div>
          </div>
        </div>

        {/* Menu Grid */}
        <h2 className="section-title">What would you like to do?</h2>
        <div className="menu-grid">
          {menuItems.map((item, i) => (
            <div key={i} className="menu-card" onClick={() => navigate(item.path)}
              style={{ borderTop: `4px solid ${item.color}` }}>
              <div className="menu-icon" style={{ color: item.color }}>{item.icon}</div>
              <h3>{item.label}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
