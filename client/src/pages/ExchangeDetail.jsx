import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Avatar, Stars } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatWhen, sameId, STATUS_LABELS, toLocalInput } from '../format.js';
import { getSocket } from '../socket.js';
import { useToast } from '../components/ui.jsx';

export function ExchangeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [exchange, setExchange] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [when, setWhen] = useState(toLocalInput());
  const [duration, setDuration] = useState(60);
  const [link, setLink] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await api(`/api/exchanges/${id}`);
    setExchange(data.exchange);
    setReviews(data.reviews);
    if (data.exchange.proposedTimes?.[0]) setWhen(toLocalInput(data.exchange.proposedTimes[0]));
    else if (data.exchange.scheduledAt) setWhen(toLocalInput(data.exchange.scheduledAt));
    if (data.exchange.durationMin) setDuration(data.exchange.durationMin);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    const socket = getSocket();
    const refresh = (payload) => {
      if (sameId(payload.exchangeId, id)) load().catch(() => {});
    };
    socket?.on('exchange:updated', refresh);
    return () => socket?.off('exchange:updated', refresh);
  }, [id]);

  if (error) return <p className="error page">{error}</p>;
  if (!exchange) return <p className="muted page">Loading session…</p>;

  const incoming = sameId(exchange.recipient.id, user.id);
  const partner = incoming ? exchange.requester : exchange.recipient;
  const youTeach = incoming ? exchange.requestSkill : exchange.offerSkill;
  const youLearn = incoming ? exchange.offerSkill : exchange.requestSkill;
  const mineReview = reviews.find((review) => sameId(review.reviewer.id, user.id));

  async function act(path, body) {
    setBusy(true);
    setError('');
    try {
      const data = await api(`/api/exchanges/${id}${path}`, { method: 'POST', body });
      if (data.exchange) setExchange(data.exchange);
      if (data.review) setReviews((current) => [...current, data.review]);
      toast('Saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function acceptSuggestedTime(time) {
    act('/accept', {
      scheduledAt: new Date(time).toISOString(),
      durationMin: Number(duration),
      meetingLink: link,
    });
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Exchange</p>
          <h1>{partner.name}</h1>
          <p className="muted">{STATUS_LABELS[exchange.status]} · opened {formatWhen(exchange.createdAt)}</p>
        </div>
        <span className={`status ${exchange.status}`}>{STATUS_LABELS[exchange.status]}</span>
      </header>
      <section className="panel">
        <div className="person-line">
          <Avatar name={partner.name} color={partner.avatarColor} />
          <div>
            <h2><Link to={`/students/${partner.id}`}>{partner.name}</Link></h2>
            <p>{partner.program}{partner.college ? ` · ${partner.college}` : ''}</p>
          </div>
        </div>
        <div className="split">
          <div><span className="kicker">You teach</span><strong>{youTeach || '—'}</strong></div>
          <div><span className="kicker">You learn</span><strong>{youLearn || '—'}</strong></div>
        </div>
        {exchange.note ? <blockquote>{exchange.note}</blockquote> : null}
        {exchange.status === 'pending' && exchange.proposedTimes?.length ? (
          <div className="proposed-time-summary">
            <span className="kicker">Suggested times</span>
            <div className="suggested-times">
              {exchange.proposedTimes.map((time) => <span className="time-chip" key={time}>{formatWhen(time)}</span>)}
            </div>
          </div>
        ) : null}
        {exchange.scheduledAt ? <p><strong>{formatWhen(exchange.scheduledAt)}</strong> · {exchange.durationMin} min</p> : null}
        {exchange.meetingLink ? <p><a href={exchange.meetingLink} target="_blank" rel="noreferrer">Open meeting link</a></p> : null}
        <div className="row wrap">
          <Link className="btn ghost" to="/chat">Open chat</Link>
        </div>
      </section>

      {exchange.status === 'pending' && incoming ? (
        <section className="panel stack">
          <h2>Respond</h2>
          {exchange.proposedTimes?.length ? (
            <div className="suggestion-actions">
              <p className="muted">Accept one of the suggested times, or choose a different time below.</p>
              {exchange.proposedTimes.map((time) => (
                <div className="suggestion-action" key={time}>
                  <strong>{formatWhen(time)}</strong>
                  <button type="button" className="btn primary" disabled={busy} onClick={() => acceptSuggestedTime(time)}>Accept this time</button>
                </div>
              ))}
            </div>
          ) : null}
          <ScheduleFields when={when} setWhen={setWhen} duration={duration} setDuration={setDuration} link={link} setLink={setLink} />
          <div className="row">
            <button type="button" className="btn primary" disabled={busy} onClick={() => act('/accept', { scheduledAt: new Date(when).toISOString(), durationMin: Number(duration), meetingLink: link })}>Accept and schedule</button>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => act('/accept', {})}>Accept, pick time later</button>
            <button type="button" className="btn danger" disabled={busy} onClick={() => act('/decline', {})}>Decline</button>
          </div>
        </section>
      ) : null}

      {exchange.status === 'pending' && !incoming ? (
        <section className="panel">
          <p>Waiting for {partner.name} to accept.</p>
          <button type="button" className="btn danger" disabled={busy} onClick={() => act('/cancel', {})}>Withdraw request</button>
        </section>
      ) : null}

      {(exchange.status === 'accepted' || exchange.status === 'scheduled') ? (
        <section className="panel stack">
          <h2>{exchange.status === 'scheduled' ? 'Reschedule' : 'Pick a time'}</h2>
          <ScheduleFields when={when} setWhen={setWhen} duration={duration} setDuration={setDuration} link={link} setLink={setLink} />
          <div className="row wrap">
            <button type="button" className="btn primary" disabled={busy} onClick={() => act('/schedule', { scheduledAt: new Date(when).toISOString(), durationMin: Number(duration), meetingLink: link })}>Save schedule</button>
            <button type="button" className="btn pine" disabled={busy} onClick={() => act('/complete', {})}>Mark complete</button>
            <button type="button" className="btn danger" disabled={busy} onClick={() => act('/cancel', {})}>Cancel swap</button>
          </div>
        </section>
      ) : null}

      {exchange.status === 'completed' ? (
        <section className="panel stack">
          <h2>Reviews</h2>
          {reviews.length === 0 ? <p className="muted">No reviews yet.</p> : reviews.map((review) => (
            <article key={review.id} className="review">
              <Stars value={review.rating} />
              <p>{review.comment || 'No written comment.'}</p>
              <small>{review.reviewer.name}{review.skill ? ` · ${review.skill}` : ''} · {formatWhen(review.createdAt)}</small>
            </article>
          ))}
          {mineReview ? null : (
            <form className="stack" onSubmit={(event) => { event.preventDefault(); act('/reviews', { rating, comment }); }}>
              <span className="kicker">Your review</span>
              <Stars value={rating} onChange={setRating} />
              <textarea rows={3} value={comment} maxLength={500} placeholder="What did you learn?" onChange={(event) => setComment(event.target.value)} />
              <button className="btn primary" type="submit" disabled={busy}>Publish review</button>
            </form>
          )}
        </section>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

function ScheduleFields({ when, setWhen, duration, setDuration, link, setLink }) {
  return (
    <div className="split">
      <label className="field">When
        <input type="datetime-local" value={when} min={toLocalInput(new Date())} onChange={(event) => setWhen(event.target.value)} required />
      </label>
      <label className="field">Duration
        <select value={duration} onChange={(event) => setDuration(event.target.value)}>
          {[30, 45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}
        </select>
      </label>
      <label className="field span-2">Meeting link
        <input value={link} placeholder="Leave blank to generate a Jitsi room" onChange={(event) => setLink(event.target.value)} />
      </label>
    </div>
  );
}
