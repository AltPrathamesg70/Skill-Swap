import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { Admin } from './pages/Admin.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { CalendarPage } from './pages/CalendarPage.jsx';
import { Chat } from './pages/Chat.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Discover } from './pages/Discover.jsx';
import { ExchangeDetail } from './pages/ExchangeDetail.jsx';
import { Exchanges } from './pages/Exchanges.jsx';
import { Landing } from './pages/Landing.jsx';
import { Profile } from './pages/Profile.jsx';

function Guard() {
  const { user, ready } = useAuth();
  if (!ready) return <p className="boot">Opening SkillSwap…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout />;
}

function AdminOnly() {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/discover" replace />;
  return <Admin />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<Guard />}>
        <Route path="/discover" element={<Discover />} />
        <Route path="/exchanges" element={<Exchanges />} />
        <Route path="/exchanges/:id" element={<ExchangeDetail />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/chat/:id" element={<Chat />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/students/:id" element={<Profile />} />
        <Route path="/admin" element={<AdminOnly />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
