import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatWhen, titleLevel, toLocalInput } from '../format.js';
import { Modal } from './ui.jsx';

export function ProposeSwap({ student, initialOffer = '', initialRequest = '', onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const teachOptions = user.canTeach || [];
  const learnOptions = student.canTeach || [];
  const [offerSkill, setOfferSkill] = useState(initialOffer || teachOptions[0]?.name || '');
  const [requestSkill, setRequestSkill] = useState(initialRequest || learnOptions[0]?.name || '');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState('');
  const [suggestedTimes, setSuggestedTimes] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/exchanges', {
        method: 'POST',
        body: {
          recipientId: student.id,
          offerSkill: offerSkill || undefined,
          requestSkill: requestSkill || undefined,
          note,
          proposedTimes: suggestedTimes,
        },
      });
      onClose();
      navigate(`/exchanges/${data.exchange.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function addSuggestedTime() {
    const value = new Date(when);
    if (!when || Number.isNaN(value.getTime())) {
      setError('Choose a valid date and time first');
      return;
    }
    if (value.getTime() <= Date.now()) {
      setError('Suggested times must be in the future');
      return;
    }
    const iso = value.toISOString();
    if (suggestedTimes.includes(iso)) return;
    if (suggestedTimes.length >= 3) {
      setError('You can suggest up to three times');
      return;
    }
    setError('');
    setSuggestedTimes((current) => [...current, iso].sort());
    setWhen('');
  }

  return (
    <Modal title={`Swap with ${student.name}`} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted">Offer something from your Can Teach list, ask for something they teach, or do both.</p>
        <label className="field">
          You teach
          <select value={offerSkill} onChange={(event) => setOfferSkill(event.target.value)}>
            <option value="">No offer this time</option>
            {teachOptions.map((skill) => (
              <option key={skill.name} value={skill.name}>{skill.name} · {titleLevel(skill.level)}</option>
            ))}
          </select>
        </label>
        <label className="field">
          You want to learn
          <select value={requestSkill} onChange={(event) => setRequestSkill(event.target.value)}>
            <option value="">No request this time</option>
            {learnOptions.map((skill) => (
              <option key={skill.name} value={skill.name}>{skill.name} · {titleLevel(skill.level)}</option>
            ))}
          </select>
        </label>
        <div className="field">
          <span>Suggest times <small className="muted">Optional, up to three</small></span>
          <div className="time-suggestion-input">
            <input type="datetime-local" value={when} min={toLocalInput(new Date())} onChange={(event) => setWhen(event.target.value)} />
            <button type="button" className="btn ghost" onClick={addSuggestedTime}>Add time</button>
          </div>
          {suggestedTimes.length ? (
            <div className="suggested-times">
              {suggestedTimes.map((time) => (
                <span className="time-chip" key={time}>
                  {formatWhen(time)}
                  <button type="button" aria-label={`Remove ${formatWhen(time)}`} onClick={() => setSuggestedTimes((current) => current.filter((item) => item !== time))}>×</button>
                </span>
              ))}
            </div>
          ) : <small className="muted">The other student can accept one of these times or choose another.</small>}
        </div>
        <label className="field">
          Note
          <textarea rows={3} value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="What should the hour cover?" />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
      </form>
    </Modal>
  );
}
