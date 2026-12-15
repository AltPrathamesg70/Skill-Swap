import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { SkillFields } from '../components/editors.jsx';
import { ProposeSwap } from '../components/ProposeSwap.jsx';
import { Avatar, Modal, SkillList, Stars } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/ui.jsx';
import { formatSlot, formatWhen, REASON_LABELS, sameId } from '../format.js';

export function Profile() {
  const { id } = useParams();
  const { user, replaceUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const mine = !id || sameId(id, user.id);
  const [profile, setProfile] = useState(mine ? user : null);
  const [reviews, setReviews] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [swapping, setSwapping] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [skillData, reviewData] = await Promise.all([
          api('/api/skills'),
          api(`/api/users/${mine ? user.id : id}/reviews`),
        ]);
        if (cancelled) return;
        setCatalog(skillData.skills);
        setReviews(reviewData.reviews);
        if (!mine) {
          const data = await api(`/api/users/${id}`);
          if (!cancelled) setProfile(data.user);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }
    setProfile(mine ? user : null);
    load();
    return () => { cancelled = true; };
  }, [id, mine, user]);

  function startEdit() {
    setForm({
      name: user.name,
      college: user.college || '',
      program: user.program || '',
      year: user.year || '',
      bio: user.bio || '',
      canTeach: user.canTeach?.length ? user.canTeach : [{ name: catalog[0] || 'React', level: 'intermediate', blurb: '' }],
      wantToLearn: user.wantToLearn?.length ? user.wantToLearn : [],
    });
    setEditing(true);
  }

  async function save(event) {
    event.preventDefault();
    try {
      const data = await api('/api/users/me', { method: 'PATCH', body: form });
      replaceUser(data.user);
      setProfile(data.user);
      setEditing(false);
      toast('Profile updated');
    } catch (err) {
      setError(err.message);
    }
  }

  async function message() {
    const data = await api('/api/conversations', { method: 'POST', body: { userId: profile.id } });
    navigate(`/chat/${data.conversation.id}`);
  }

  if (error && !profile) return <p className="error page">{error}</p>;
  if (!profile) return <p className="muted page">Loading profile…</p>;

  return (
    <div className="page">
      <header className="page-head">
        <div className="person-line">
          <Avatar name={profile.name} color={profile.avatarColor} size={64} />
          <div>
            <p className="eyebrow">{mine ? 'Your profile' : profile.college}</p>
            <h1>{profile.name}</h1>
            <p>{[profile.program, profile.year ? `Year ${profile.year}` : ''].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <div className="row wrap">
          {mine ? <button type="button" className="btn primary" onClick={startEdit}>Edit profile</button> : (
            <>
              <button type="button" className="btn primary" onClick={() => setSwapping(true)}>Propose a swap</button>
              <button type="button" className="btn ghost" onClick={message}>Message</button>
              <button type="button" className="btn danger" onClick={() => setReporting(true)}>Report</button>
            </>
          )}
        </div>
      </header>
      <section className="panel stack">
        <div className="rating-side">
          <Stars value={profile.ratingAvg} />
          <span>{profile.ratingCount ? `${profile.ratingAvg.toFixed(1)} from ${profile.ratingCount} reviews` : 'No reviews yet'}</span>
        </div>
        <p>{profile.bio || 'No bio yet.'}</p>
        <div>
          <span className="kicker">Badges</span>
          <div className="chip-row">
            {profile.badges?.length ? profile.badges.map((badge) => <span key={badge.key} className="chip badge">{badge.label}</span>) : <span className="muted">Badges appear after completed swaps.</span>}
          </div>
        </div>
        <div className="split">
          <div>
            <span className="kicker">Can teach</span>
            <SkillList skills={profile.canTeach} tone="teach" />
            {profile.canTeach?.filter((skill) => skill.blurb).map((skill) => (
              <p key={skill.name}><strong>{skill.name}.</strong> {skill.blurb}</p>
            ))}
          </div>
          <div>
            <span className="kicker">Want to learn</span>
            <SkillList skills={profile.wantToLearn} tone="learn" />
          </div>
        </div>
        <div>
          <span className="kicker">Weekly hours</span>
          <div className="chip-row">
            {profile.availability?.length ? profile.availability.map((slot) => <span key={`${slot.weekday}-${slot.start}`} className="chip">{formatSlot(slot)}</span>) : <span className="muted">No hours published.</span>}
          </div>
          {mine ? <p><Link to="/calendar">Edit availability</Link></p> : null}
        </div>
      </section>
      <section className="panel stack">
        <h2>Reviews</h2>
        {reviews.length === 0 ? <p className="muted">No reviews yet.</p> : reviews.map((review) => (
          <article key={review.id} className="review">
            <Stars value={review.rating} />
            <p>{review.comment || 'No written comment.'}</p>
            <small>{review.reviewer.name}{review.skill ? ` · ${review.skill}` : ''} · {formatWhen(review.createdAt)}</small>
          </article>
        ))}
      </section>
      {editing && form ? (
        <Modal title="Edit profile" onClose={() => setEditing(false)}>
          <form className="stack" onSubmit={save}>
            <label className="field">Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <div className="split">
              <label className="field">College<input value={form.college} onChange={(event) => setForm({ ...form, college: event.target.value })} /></label>
              <label className="field">Program<input value={form.program} onChange={(event) => setForm({ ...form, program: event.target.value })} /></label>
            </div>
            <label className="field">Year<input type="number" min="1" max="6" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></label>
            <label className="field">Bio<textarea rows={3} value={form.bio} maxLength={500} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>
            <fieldset className="plain"><legend>Can teach</legend><SkillFields skills={form.canTeach} catalog={catalog} blurb onChange={(canTeach) => setForm({ ...form, canTeach })} /></fieldset>
            <fieldset className="plain"><legend>Want to learn</legend><SkillFields skills={form.wantToLearn} catalog={catalog} onChange={(wantToLearn) => setForm({ ...form, wantToLearn })} /></fieldset>
            {error ? <p className="error">{error}</p> : null}
            <button className="btn primary" type="submit">Save profile</button>
          </form>
        </Modal>
      ) : null}
      {swapping ? <ProposeSwap student={profile} onClose={() => setSwapping(false)} /> : null}
      {reporting ? <ReportDialog student={profile} onClose={() => setReporting(false)} /> : null}
    </div>
  );
}

function ReportDialog({ student, onClose }) {
  const toast = useToast();
  const [reason, setReason] = useState('fake_account');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api('/api/reports', { method: 'POST', body: { targetUserId: student.id, reason, details } });
      toast('Report sent to campus admin');
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Report ${student.name}`} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field">Reason
          <select value={reason} onChange={(event) => setReason(event.target.value)}>
            {Object.entries(REASON_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="field">Details
          <textarea rows={4} value={details} maxLength={800} onChange={(event) => setDetails(event.target.value)} />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn danger" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit report'}</button>
      </form>
    </Modal>
  );
}
