import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Avatar } from '../components/ui.jsx';
import { formatWhen, sameId, STATUS_LABELS } from '../format.js';
import { useAuth } from '../context/AuthContext.jsx';

const TABS = [
  ['incoming', 'Incoming'],
  ['sent', 'Sent'],
  ['upcoming', 'Upcoming'],
  ['past', 'Past'],
  ['all', 'All'],
];

function bucket(exchange, me) {
  if (exchange.status === 'pending' && sameId(exchange.recipient.id, me)) return 'incoming';
  if (exchange.status === 'pending') return 'sent';
  if (exchange.status === 'accepted' || exchange.status === 'scheduled') return 'upcoming';
  return 'past';
}

export function Exchanges() {
  const { user } = useAuth();
  const [exchanges, setExchanges] = useState([]);
  const [tab, setTab] = useState('incoming');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/exchanges')
      .then((data) => {
        setExchanges(data.exchanges);
        if (!data.exchanges.some((item) => bucket(item, user.id) === 'incoming')) setTab('upcoming');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user.id]);

  const visible = exchanges.filter((item) => tab === 'all' || bucket(item, user.id) === tab);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Sessions</p>
          <h1>Requests and scheduled swaps</h1>
        </div>
      </header>
      <div className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {loading ? <p className="muted">Loading exchanges…</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {!loading && visible.length === 0 ? <div className="empty"><h2>Nothing in {tab}</h2><p>Matches on the discover board are the fastest way to start a swap.</p><Link className="btn primary" to="/discover">See matches</Link></div> : null}
      <div className="stack">
        {visible.map((exchange) => {
          const partner = sameId(exchange.requester.id, user.id) ? exchange.recipient : exchange.requester;
          const teach = sameId(exchange.requester.id, user.id) ? exchange.offerSkill : exchange.requestSkill;
          const learn = sameId(exchange.requester.id, user.id) ? exchange.requestSkill : exchange.offerSkill;
          return (
            <Link className="list-card" key={exchange.id} to={`/exchanges/${exchange.id}`}>
              <Avatar name={partner.name} color={partner.avatarColor} />
              <div>
                <strong>{partner.name}</strong>
                <p>{teach ? `You teach ${teach}` : 'You are not teaching this round'}{learn ? ` · You learn ${learn}` : ''}</p>
                <small>{exchange.scheduledAt ? formatWhen(exchange.scheduledAt) : formatWhen(exchange.createdAt)}</small>
              </div>
              <span className={`status ${exchange.status}`}>{STATUS_LABELS[exchange.status]}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
