import { dayName } from '../format.js';

export function SkillFields({ skills, onChange, catalog, blurb = false }) {
  function update(index, patch) {
    onChange(skills.map((skill, i) => (i === index ? { ...skill, ...patch } : skill)));
  }

  return (
    <div className="stack tight">
      {skills.map((skill, index) => (
        <div className="skill-row" key={`${skill.name}-${index}`}>
          <select value={skill.name} onChange={(event) => update(index, { name: event.target.value })}>
            {catalog.map((name) => <option key={name} value={name}>{name}</option>)}
            {skill.name && !catalog.includes(skill.name) ? <option value={skill.name}>{skill.name}</option> : null}
          </select>
          <select value={skill.level} onChange={(event) => update(index, { level: event.target.value })}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <button type="button" className="btn ghost" onClick={() => onChange(skills.filter((_, i) => i !== index))}>Remove</button>
          {blurb ? (
            <input
              className="span-2"
              value={skill.blurb || ''}
              maxLength={160}
              placeholder="What can you actually help with?"
              onChange={(event) => update(index, { blurb: event.target.value })}
            />
          ) : null}
        </div>
      ))}
      <button
        type="button"
        className="btn ghost"
        onClick={() => onChange([...skills, { name: catalog[0] || '', level: 'intermediate', blurb: '' }])}
      >
        Add skill
      </button>
    </div>
  );
}

export function AvailabilityFields({ slots, onChange }) {
  function update(index, patch) {
    onChange(slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));
  }

  return (
    <div className="stack tight">
      {slots.map((slot, index) => (
        <div className="skill-row" key={`${slot.weekday}-${index}`}>
          <select value={slot.weekday} onChange={(event) => update(index, { weekday: Number(event.target.value) })}>
            {[0, 1, 2, 3, 4, 5, 6].map((day) => <option key={day} value={day}>{dayName(day)}</option>)}
          </select>
          <input type="time" value={slot.start} onChange={(event) => update(index, { start: event.target.value })} />
          <input type="time" value={slot.end} onChange={(event) => update(index, { end: event.target.value })} />
          <button type="button" className="btn ghost" onClick={() => onChange(slots.filter((_, i) => i !== index))}>Remove</button>
        </div>
      ))}
      <button
        type="button"
        className="btn ghost"
        onClick={() => onChange([...slots, { weekday: 1, start: '16:00', end: '18:00' }])}
      >
        Add hours
      </button>
    </div>
  );
}
