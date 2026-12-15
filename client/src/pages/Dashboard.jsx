import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { LiveNumber, Stars } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatWhen, sameId } from '../format.js';

export function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error page">{error}</p>;
  if (!data) return <p className="muted page">Loading your history…</p>;

  const { stats, badges, history, upcoming, reviews } = data;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Learning history</p>
          <h1>{user.name.split(' ')[0]}’s record</h1>
        </div>
      </header>
      <div className="stat-grid">
        <article><span>Hours exchanged</span><strong><LiveNumber value={stats.hours} /></strong></article>
        <article><span>Sessions</span><strong><LiveNumber value={stats.sessionCount} /></strong></article>
        <article><span>Taught</span><strong><LiveNumber value={stats.taughtCount} /></strong></article>
        <article><span>Learned</span><strong><LiveNumber value={stats.learnedCount} /></strong></article>
      </div>
      <div className="split align-start">
        <section className="panel stack">
          <h2>Badges</h2>
          {badges.map((badge) => (
            <div key={badge.key} className={`badge-row${badge.earned ? ' earned' : ''}`}>
              <div>
                <strong>{badge.label}</strong>
                <small>{badge.hint}</small>
              </div>
              <progress value={Math.min(badge.progress, badge.target)} max={badge.target} />
              <span>{badge.earned ? 'Earned' : `${Math.min(badge.progress, badge.target)}/${badge.target}`}</span>
            </div>
          ))}
        </section>
        <section className="panel stack">
          <h2>Skills on your record</h2>
          <div>
            <span className="kicker">Taught</span>
            <div className="chip-row">
              {data.user.taughtSkills?.length ? data.user.taughtSkills.map((skill) => <span key={skill} className="chip teach">{skill}</span>) : <span className="muted">None yet</span>}
            </div>
          </div>
          <div>
            <span className="kicker">Learned</span>
            <div className="chip-row">
              {data.user.learnedSkills?.length ? data.user.learnedSkills.map((skill) => <span key={skill} className="chip learn">{skill}</span>) : <span className="muted">None yet</span>}
            </div>
          </div>
          <div>
            <span className="kicker">Recent reviews of you</span>
            {reviews.length === 0 ? <p className="muted">Reviews show up after a completed session.</p> : reviews.map((review) => (
              <article key={review.id} className="review">
                <Stars value={review.rating} />
                <p>{review.comment || 'No written comment.'}</p>
                <small>{review.reviewer?.name}{review.skill ? ` · ${review.skill}` : ''}</small>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section className="panel stack">
        <h2>Completed swaps</h2>
        {history.length === 0 ? <p className="muted">Finish a session and it will land here.</p> : history.map((exchange) => {
          const partner = sameId(exchange.requester.id, user.id) ? exchange.recipient : exchange.requester;
          const taught = sameId(exchange.requester.id, user.id) ? exchange.offerSkill : exchange.requestSkill;
          const learned = sameId(exchange.requester.id, user.id) ? exchange.requestSkill : exchange.offerSkill;
          return (
            <Link key={exchange.id} className="list-card slim" to={`/exchanges/${exchange.id}`}>
              <div>
                <strong>{partner.name}</strong>
                <p>{taught ? `Taught ${taught}` : 'Listened'}{learned ? ` · Learned ${learned}` : ''}</p>
                <small>{formatWhen(exchange.completedAt || exchange.scheduledAt)}</small>
              </div>
            </Link>
          );
        })}
      </section>
      {upcoming.length ? (
        <section className="panel stack">
          <h2>Still ahead</h2>
          {upcoming.map((exchange) => {
            const partner = sameId(exchange.requester.id, user.id) ? exchange.recipient : exchange.requester;
            return (
              <Link key={exchange.id} className="list-card slim" to={`/exchanges/${exchange.id}`}>
                <div>
                  <strong>{formatWhen(exchange.scheduledAt)}</strong>
                  <p>{partner.name} · {exchange.durationMin} min</p>
                </div>
              </Link>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
