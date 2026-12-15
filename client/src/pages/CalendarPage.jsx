import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { AvailabilityFields } from '../components/editors.jsx';
import { useToast } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatSlot, formatWhen, sameId } from '../format.js';

export function CalendarPage() {
  const { user, replaceUser } = useAuth();
  const toast = useToast();
  const [slots, setSlots] = useState(user.availability || []);
  const [upcoming, setUpcoming] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/dashboard')
      .then((data) => setUpcoming(data.upcoming))
      .catch((err) => setError(err.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/users/me', { method: 'PATCH', body: { availability: slots } });
      replaceUser(data.user);
      toast('Availability saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Calendar</p>
          <h1>When you can meet</h1>
        </div>
      </header>
      <div className="split align-start">
        <form className="panel stack" onSubmit={save}>
          <h2>Weekly hours</h2>
          <p className="muted">These repeating blocks are what the matcher uses. A shared hour raises your match score.</p>
          <AvailabilityFields slots={slots} onChange={setSlots} />
          <WeekPreview slots={slots} />
          <div className="chip-row">
            {slots.map((slot) => <span key={`${slot.weekday}-${slot.start}-${slot.end}`} className="chip">{formatSlot(slot)}</span>)}
          </div>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save hours'}</button>
        </form>
        <section className="panel stack">
          <h2>Upcoming sessions</h2>
          {upcoming.length === 0 ? <p className="muted">Nothing scheduled. Accepted swaps can be placed on a time from the exchange page.</p> : upcoming.map((exchange) => {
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
      </div>
    </div>
  );
}

function WeekPreview({ slots }) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <div className="week-preview" aria-label="Weekly availability preview">
      <span className="kicker">Live weekly preview</span>
      <div className="week-days">
        {days.map((day, weekday) => {
          const count = slots.filter((slot) => Number(slot.weekday) === weekday).length;
          return <div key={day} className={count ? 'available' : ''}><span>{day}</span><b>{count ? `${count} slot${count > 1 ? 's' : ''}` : '—'}</b></div>;
        })}
      </div>
    </div>
  );
}
