import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import MainLayout from './components/layout/MainLayout';
import Board from './components/board/Board';
import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import Team from './pages/Team';
import Settings from './pages/Settings';
import Landing from './pages/Landing';
import StudentIntake from './pages/StudentIntake';
import { fetchProjects } from './redux/slices/projectSlice';

const ProtectedRoute = ({ children }) => {
  const { user } = useSelector((state) => state.auth);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'student') return <Navigate to="/student-intake" replace />;
  return children;
};

const PublicOrLandingRoute = () => {
  const { user } = useSelector((state) => state.auth);
  if (user?.role === 'student') return <Navigate to="/student-intake" replace />;
  return <Landing />;
};

function App() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  useEffect(() => {
    if (user && user.role !== 'student') {
      dispatch(fetchProjects());
    }
  }, [user, dispatch]);

  return (
    <Routes>
      {/* Dedicated locked Student Intake route — zero workspace navigation */}
      <Route path="/student-intake" element={<StudentIntake />} />

      <Route path="/login" element={<PublicOrLandingRoute />} />
      <Route path="/signup" element={<PublicOrLandingRoute />} />
      <Route path="/landing" element={<PublicOrLandingRoute />} />

      <Route
        path="/"
        element={
          user ? (
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          ) : (
            <Landing />
          )
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:projectId" element={<Board />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="team" element={<Team />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to={user?.role === 'student' ? '/student-intake' : '/'} replace />}
      />
    </Routes>
  );
}

export default App;
