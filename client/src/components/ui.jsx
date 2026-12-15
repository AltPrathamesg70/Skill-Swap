import { createContext, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState('');
  const timer = useRef(null);

  function show(text) {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 3400);
  }

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message ? <div className="toast" role="status">{message}</div> : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside ToastProvider');
  return show;
}

export function Avatar({ name = '', color = '#1e6b57', size = 42 }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return (
    <span className="avatar" style={{ background: color, width: size, height: size, fontSize: size < 36 ? 12 : 15 }} aria-hidden="true">
      {initials || '?'}
    </span>
  );
}

export function LiveNumber({ value = 0, suffix = '' }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const started = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / 650);
      setShown(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown}{suffix}</>;
}

export function MatchMeter({ score }) {
  return (
    <div className="match-meter" style={{ '--score': Math.max(0, Math.min(100, Number(score) || 0)) }} aria-label={`${score} percent match`}>
      <strong>{score}</strong>
      <span>fit</span>
    </div>
  );
}

export function Stars({ value = 0, onChange }) {
  const rounded = Math.round(Number(value) || 0);
  if (!onChange) {
    return (
      <span className="stars" aria-label={`${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= rounded ? 'on' : ''}>★</span>
        ))}
      </span>
    );
  }
  return (
    <span className="stars interactive" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= value ? 'on' : ''} aria-label={`${n} star${n === 1 ? '' : 's'}`} onClick={() => onChange(n)}>
          ★
        </button>
      ))}
    </span>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="btn ghost" onClick={onClose}>Close</button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function SkillList({ skills, tone = 'teach' }) {
  if (!skills?.length) return <span className="muted">None yet</span>;
  return (
    <span className="chip-row">
      {skills.map((skill) => (
        <span key={`${skill.name}-${skill.level}`} className={`chip ${tone}`}>
          {skill.name}
          {skill.level ? <small>{skill.level}</small> : null}
        </span>
      ))}
    </span>
  );
}
