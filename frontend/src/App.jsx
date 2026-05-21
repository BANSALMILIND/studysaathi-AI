import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Components
import Login from './components/Auth/Login';
import Signup from './components/Auth/Signup';
import Dashboard from './components/Dashboard/Dashboard';
import UploadCurriculum from './components/Curriculum/UploadCurriculum';
import NotesGenerator from './components/AI/NotesGenerator';
import TestGenerator from './components/AI/TestGenerator';
import DoubtsChat from './components/AI/DoubtsChat';
import SubmitAnswer from './components/AI/SubmitAnswer';
import StudySession from './components/Session/StudySession';

// Protected Route
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">📚 Loading StudySaathiAI...</div>;
  return user ? children : <Navigate to="/login" />;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/curriculum" element={<ProtectedRoute><UploadCurriculum /></ProtectedRoute>} />
      <Route path="/notes" element={<ProtectedRoute><NotesGenerator /></ProtectedRoute>} />
      <Route path="/tests" element={<ProtectedRoute><TestGenerator /></ProtectedRoute>} />
      <Route path="/doubts" element={<ProtectedRoute><DoubtsChat /></ProtectedRoute>} />
      <Route path="/submit" element={<ProtectedRoute><SubmitAnswer /></ProtectedRoute>} />
      <Route path="/sessions" element={<ProtectedRoute><StudySession /></ProtectedRoute>} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
