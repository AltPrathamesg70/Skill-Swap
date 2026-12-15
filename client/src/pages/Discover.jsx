import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ProposeSwap } from '../components/ProposeSwap.jsx';
import { Avatar, MatchMeter, Stars } from '../components/ui.jsx';
import { titleLevel } from '../format.js';

export function Discover() {
  const [matches, setMatches] = useState([]);
  const [query, setQuery] = useState('');
  const [mutualOnly, setMutualOnly] = useState(false);
  const [sort, setSort] = useState('best');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState(null);

  useEffect(() => {
    api('/api/matches')
      .then((data) => setMatches(data.matches))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = matches.filter((match) => {
      if (mutualOnly && !match.mutual) return false;
      if (!needle) return true;
      const haystack = [
        match.user.name,
        match.user.program,
        ...match.teachThem.map((skill) => skill.name),
        ...match.learnFromThem.map((skill) => skill.name),
      ].join(' ').toLowerCase();
      return haystack.includes(needle);
    });
    if (sort === 'overlap') return [...filtered].sort((a, b) => b.overlapMinutes - a.overlapMinutes);
    if (sort === 'new') return [...filtered].sort((a, b) => a.user.ratingCount - b.user.ratingCount);
    return filtered;
  }, [matches, query, mutualOnly, sort]);

  function clearFilters() {
    setQuery('');
    setMutualOnly(false);
    setSort('best');
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Recommendations</p>
          <h1>Students who fit a swap</h1>
        </div>
        <div className="row wrap">
          <input className="search" value={query} placeholder="Search name or skill" onChange={(event) => setQuery(event.target.value)} />
          <label className="check">
            <input type="checkbox" checked={mutualOnly} onChange={(event) => setMutualOnly(event.target.checked)} />
            Mutual only
          </label>
          <select className="filter-select" value={sort} aria-label="Sort matches" onChange={(event) => setSort(event.target.value)}>
            <option value="best">Best fit</option>
            <option value="overlap">Most shared time</option>
            <option value="new">Newest mentors</option>
          </select>
        </div>
      </header>
      {!loading && !error ? (
        <div className="discovery-status" aria-live="polite">
          <span className="pulse-dot" aria-hidden="true" />
          <span><strong>{visible.length}</strong> students fit your exchange profile</span>
          {(query || mutualOnly || sort !== 'best') ? <button type="button" onClick={clearFilters}>Clear filters</button> : null}
        </div>
      ) : null}
      {loading ? <p className="muted">Ranking the campus…</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {!loading && !error && visible.length === 0 ? (
        <div className="empty">
          <h2>No matches on this filter</h2>
          <p>Add skills you want to learn and a few weekly hours. Mutual swaps appear when someone else wants what you teach.</p>
          <Link className="btn primary" to="/profile">Update your profile</Link>
        </div>
      ) : null}
      <div className="stack">
        {visible.map((match) => (
          <article className="ticket reveal" key={match.user.id}>
            <div className="ticket-score">
              <MatchMeter score={match.score} />
              <span>Match score</span>
              {match.mutual ? <span className="pill">Mutual</span> : <span className="pill quiet">One way</span>}
            </div>
            <div className="ticket-body">
              <header className="person-line">
                <Avatar name={match.user.name} color={match.user.avatarColor} />
                <div>
                  <h2><Link to={`/students/${match.user.id}`}>{match.user.name}</Link></h2>
                  <p>{[match.user.program, match.user.year ? `Year ${match.user.year}` : '', match.user.college].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="rating-side">
                  <Stars value={match.user.ratingAvg} />
                  <small>{match.user.ratingCount ? `${match.user.ratingAvg.toFixed(1)} · ${match.user.ratingCount}` : 'New'}</small>
                </div>
              </header>
              <div className="split">
                <div>
                  <span className="kicker">You teach</span>
                  {match.teachThem.length ? match.teachThem.map((skill) => (
                    <p key={skill.name}><strong>{skill.name}</strong> <small>you {titleLevel(skill.teacherLevel)} · they want {titleLevel(skill.learnerLevel)}</small></p>
                  )) : <p className="muted">Nothing they asked for yet</p>}
                </div>
                <div>
                  <span className="kicker">You learn</span>
                  {match.learnFromThem.length ? match.learnFromThem.map((skill) => (
                    <p key={skill.name}><strong>{skill.name}</strong> <small>they {titleLevel(skill.teacherLevel)} · you want {titleLevel(skill.learnerLevel)}</small></p>
                  )) : <p className="muted">Nothing on your want list yet</p>}
                </div>
              </div>
              <ul className="reasons">
                {match.reasons.slice(0, 3).map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
              {match.overlapMinutes > 0 ? <p className="match-availability"><span className="pulse-dot" aria-hidden="true" /> {Math.round(match.overlapMinutes / 6) / 10} hours of shared free time each week</p> : null}
              <div className="row">
                <button type="button" className="btn primary" onClick={() => setTarget(match)}>Propose a swap</button>
                <Link className="btn ghost" to={`/students/${match.user.id}`}>View profile</Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      {target ? (
        <ProposeSwap
          student={target.user}
          initialOffer={target.teachThem[0]?.name || ''}
          initialRequest={target.learnFromThem[0]?.name || ''}
          onClose={() => setTarget(null)}
        />
      ) : null}
    </div>
  );
}
