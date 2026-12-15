import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Landing() {
  const { user } = useAuth();
  return (
    <div className="landing">
      <header className="landing-bar">
        <span className="brand bare">
          <span className="mark">SS</span>
          <strong>SkillSwap</strong>
        </span>
        <div className="row">
          {user ? <Link className="btn primary" to="/discover">Open the board</Link> : (
            <>
              <Link className="btn ghost" to="/login">Sign in</Link>
              <Link className="btn primary" to="/register">Join the campus</Link>
            </>
          )}
        </div>
      </header>
      <section className="hero">
        <div>
          <p className="eyebrow">For one college, not the whole internet</p>
          <h1>Trade an hour of what you know for an hour of what you want to learn.</h1>
          <p className="lede">
            A React developer teaches a component workshop. A design student rebuilds their portfolio.
            Spoken English for calculus. Video editing for data structures. No payments — just a fair swap.
          </p>
          <div className="row">
            <Link className="btn primary" to={user ? '/discover' : '/register'}>Find a swap</Link>
            <Link className="btn ghost" to="/login">Use a demo account</Link>
          </div>
        </div>
        <article className="ticket sample">
          <div className="ticket-score">
            <span className="score-num">86</span>
            <span>Match score</span>
            <span className="pill">Mutual</span>
          </div>
          <div className="ticket-body">
            <header>
              <h2>Rohan Iyer</h2>
              <p>Communication Design · Year 2</p>
            </header>
            <div className="split">
              <div>
                <span className="kicker">You teach</span>
                <strong>React</strong>
                <small>You are advanced · they are starting</small>
              </div>
              <div>
                <span className="kicker">You learn</span>
                <strong>Graphic Design</strong>
                <small>They are advanced · you want beginner</small>
              </div>
            </div>
            <p>2h a week of overlapping free time · also at Northwind College</p>
          </div>
        </article>
      </section>
      <section className="steps">
        <article>
          <span>01</span>
          <h3>List both sides</h3>
          <p>Can Teach and Want to Learn live on the same profile, with the hours you are actually free.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Take the mutual match</h3>
          <p>The board ranks students who can teach you and want something you already know.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Meet, then review</h3>
          <p>Accept a request, pick a time, open a chat or a meeting link, and leave a rating when you are done.</p>
        </article>
      </section>
    </div>
  );
}
