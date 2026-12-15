import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Avatar } from '../components/ui.jsx';
import { formatWhen, REASON_LABELS } from '../format.js';

export function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [query, setQuery] = useState('');
  const [notes, setNotes] = useState({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load(search = query) {
    const [statData, userData, reportData] = await Promise.all([
      api('/api/admin/stats'),
      api(`/api/admin/users?q=${encodeURIComponent(search)}`),
      api('/api/admin/reports'),
    ]);
    setStats(statData);
    setUsers(userData.users);
    setReports(reportData.reports);
  }

  useEffect(() => {
    load('').catch((err) => setError(err.message));
  }, []);

  async function run(id, task) {
    setBusyId(id);
    setError('');
    try {
      await task();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Moderation</p>
          <h1>Reports and accounts</h1>
        </div>
      </header>
      {error ? <p className="error">{error}</p> : null}
      {stats ? (
        <div className="stat-grid">
          <article><span>Students</span><strong>{stats.students}</strong></article>
          <article><span>Suspended</span><strong>{stats.suspended}</strong></article>
          <article><span>Open reports</span><strong>{stats.openReports}</strong></article>
          <article><span>Sessions</span><strong>{stats.sessions}</strong></article>
        </div>
      ) : <p className="muted">Loading the desk…</p>}

      <section className="panel stack">
        <h2>Open and recent reports</h2>
        {reports.length === 0 ? <p className="muted">No reports filed.</p> : reports.map((report) => (
          <article key={report.id} className="report">
            <div className="person-line">
              <Avatar name={report.targetUser?.name} color={report.targetUser?.avatarColor} />
              <div>
                <strong>{report.targetUser?.name || 'Removed student'}</strong>
                <p>{REASON_LABELS[report.reason] || report.reason} · {report.status} · {formatWhen(report.createdAt)}</p>
                <small>Filed by {report.reporter?.name || 'someone'}{report.targetUser?.email ? ` · ${report.targetUser.email}` : ''}</small>
              </div>
            </div>
            {report.details ? <p>{report.details}</p> : null}
            {report.adminNote ? <p className="muted">Note: {report.adminNote}</p> : null}
            {report.status === 'open' ? (
              <div className="stack tight">
                <input
                  value={notes[report.id] || ''}
                  placeholder="Admin note"
                  onChange={(event) => setNotes((current) => ({ ...current, [report.id]: event.target.value }))}
                />
                <div className="row wrap">
                  <button type="button" className="btn pine" disabled={busyId === report.id} onClick={() => run(report.id, () => api(`/api/admin/reports/${report.id}`, { method: 'PATCH', body: { status: 'resolved', adminNote: notes[report.id] || '' } }))}>Resolve</button>
                  <button type="button" className="btn ghost" disabled={busyId === report.id} onClick={() => run(report.id, () => api(`/api/admin/reports/${report.id}`, { method: 'PATCH', body: { status: 'dismissed', adminNote: notes[report.id] || '' } }))}>Dismiss</button>
                  {report.targetUser && report.targetUser.status !== 'suspended' ? (
                    <button type="button" className="btn danger" disabled={busyId === report.targetUser.id} onClick={() => run(report.targetUser.id, () => api(`/api/admin/users/${report.targetUser.id}`, { method: 'PATCH', body: { flaggedFake: true } }))}>Mark fake and suspend</button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </article>
        ))}
      </section>

      <section className="panel stack">
        <div className="page-head tight-head">
          <h2>Students</h2>
          <form className="row" onSubmit={(event) => { event.preventDefault(); load().catch((err) => setError(err.message)); }}>
            <input className="search" value={query} placeholder="Name, email, or college" onChange={(event) => setQuery(event.target.value)} />
            <button className="btn ghost" type="submit">Search</button>
          </form>
        </div>
        {users.map((student) => (
          <article key={student.id} className="list-card slim">
            <Avatar name={student.name} color={student.avatarColor} />
            <div>
              <strong>{student.name}</strong>
              <p>{student.email} · {student.program || student.college}</p>
              <small>
                {student.status === 'suspended' ? 'Suspended' : 'Active'}
                {student.flaggedFake ? ' · Flagged fake' : ''}
                {student.openReports ? ` · ${student.openReports} open report${student.openReports === 1 ? '' : 's'}` : ''}
              </small>
            </div>
            <div className="row wrap">
              {student.status === 'suspended' ? (
                <button type="button" className="btn ghost" disabled={busyId === student.id} onClick={() => run(student.id, () => api(`/api/admin/users/${student.id}`, { method: 'PATCH', body: { status: 'active', flaggedFake: false } }))}>Restore</button>
              ) : (
                <button type="button" className="btn danger" disabled={busyId === student.id} onClick={() => run(student.id, () => api(`/api/admin/users/${student.id}`, { method: 'PATCH', body: { status: 'suspended' } }))}>Suspend</button>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
