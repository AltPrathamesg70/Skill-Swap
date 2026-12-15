import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { SkillFields } from '../components/editors.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EMPTY_SKILL = { name: 'React', level: 'intermediate', blurb: '' };

export function AuthPage({ mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  const [catalog, setCatalog] = useState(['React', 'Graphic Design', 'Spoken English', 'Mathematics']);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    college: 'Northwind College',
    program: '',
    year: 2,
    bio: '',
    canTeach: [{ ...EMPTY_SKILL }],
    wantToLearn: [{ name: 'Graphic Design', level: 'beginner' }],
  });

  useEffect(() => {
    api('/api/skills').then((data) => setCatalog(data.skills)).catch(() => {});
  }, []);

  if (user) return <Navigate to="/discover" replace />;

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isRegister) {
        await register({
          ...form,
          canTeach: form.canTeach.filter((skill) => skill.name),
          wantToLearn: form.wantToLearn.filter((skill) => skill.name),
        });
      } else {
        await login(form.email, form.password);
      }
      navigate('/discover');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function demo(email) {
    setBusy(true);
    setError('');
    try {
      await login(email, email.startsWith('admin') ? 'Admin@123' : 'Student@123');
      navigate(email.startsWith('admin') ? '/admin' : '/discover');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <Link to="/" className="brand bare">
          <span className="mark">SS</span>
          <strong>SkillSwap</strong>
        </Link>
        <h1>{isRegister ? 'Create your campus profile' : 'Welcome back'}</h1>
        <p className="muted">
          {isRegister
            ? 'Add at least one skill you can teach or want to learn. You can edit the rest later.'
            : 'Demo students share the password Student@123. Admin is Admin@123.'}
        </p>
        <form className="stack" onSubmit={submit}>
          {isRegister ? (
            <label className="field">Name
              <input value={form.name} onChange={(event) => setField('name', event.target.value)} required />
            </label>
          ) : null}
          <label className="field">Email
            <input type="email" value={form.email} onChange={(event) => setField('email', event.target.value)} required />
          </label>
          <label className="field">Password
            <input type="password" value={form.password} minLength={8} onChange={(event) => setField('password', event.target.value)} required />
          </label>
          {isRegister ? (
            <>
              <div className="split">
                <label className="field">College
                  <input value={form.college} onChange={(event) => setField('college', event.target.value)} />
                </label>
                <label className="field">Program
                  <input value={form.program} onChange={(event) => setField('program', event.target.value)} />
                </label>
              </div>
              <label className="field">Year
                <input type="number" min="1" max="6" value={form.year} onChange={(event) => setField('year', event.target.value)} />
              </label>
              <label className="field">Bio
                <textarea rows={3} value={form.bio} maxLength={500} onChange={(event) => setField('bio', event.target.value)} />
              </label>
              <fieldset className="plain">
                <legend>Can teach</legend>
                <SkillFields skills={form.canTeach} catalog={catalog} blurb onChange={(canTeach) => setField('canTeach', canTeach)} />
              </fieldset>
              <fieldset className="plain">
                <legend>Want to learn</legend>
                <SkillFields skills={form.wantToLearn} catalog={catalog} onChange={(wantToLearn) => setField('wantToLearn', wantToLearn)} />
              </fieldset>
            </>
          ) : (
            <div className="row wrap">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => demo('ananya@skillswap.campus')}>Enter as Ananya</button>
              <button type="button" className="btn ghost" disabled={busy} onClick={() => demo('admin@skillswap.campus')}>Enter as admin</button>
            </div>
          )}
          {error ? <p className="error">{error}</p> : null}
          <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create profile' : 'Sign in'}</button>
        </form>
        <p className="muted">
          {isRegister ? <Link to="/login">Already have a profile?</Link> : <Link to="/register">New here? Create a profile</Link>}
        </p>
      </div>
    </div>
  );
}
