import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getSocket } from '../socket.js';
import { Avatar } from './ui.jsx';

const LINKS = [
  ['/discover', 'Discover'],
  ['/exchanges', 'Exchanges'],
  ['/calendar', 'Calendar'],
  ['/chat', 'Chat'],
  ['/dashboard', 'History'],
  ['/profile', 'Profile'],
];

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api('/api/exchanges/summary')
      .then((data) => { if (!cancelled) setPending(data.incomingPending); })
      .catch(() => {});
    const socket = getSocket();
    const refresh = () => {
      api('/api/exchanges/summary').then((data) => setPending(data.incomingPending)).catch(() => {});
    };
    socket?.on('exchange:updated', refresh);
    return () => {
      cancelled = true;
      socket?.off('exchange:updated', refresh);
    };
  }, [location.pathname, user.id]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <span className="sidebar-orb orb-one" aria-hidden="true" />
        <span className="sidebar-orb orb-two" aria-hidden="true" />
        <NavLink to="/discover" className="brand">
          <span className="mark">SS</span>
          <span>
            <strong>SkillSwap</strong>
            <small>Campus exchange</small>
          </span>
        </NavLink>
        <nav className="nav">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              {label}
              {to === '/exchanges' && pending > 0 ? <em>{pending}</em> : null}
            </NavLink>
          ))}
          {user.role === 'admin' ? (
            <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Moderation</NavLink>
          ) : null}
        </nav>
        <div className="sidebar-user">
          <Avatar name={user.name} color={user.avatarColor} size={36} />
          <div>
            <strong>{user.name}</strong>
            <small>{user.role === 'admin' ? 'Admin' : user.program || 'Student'}</small>
          </div>
          <button type="button" className="btn ghost light" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="content">
        <div className="route-enter" key={location.pathname}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
