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
            <Link className="btn ghost" to="/login">Sign in</Link>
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
      <section className="landing-band" aria-label="SkillSwap platform features">
        <div>
          <p className="eyebrow">More than a match list</p>
          <h2>Everything students need to turn a skill swap into real progress.</h2>
          <p className="lede">SkillSwap helps students discover the right people, agree on a time, stay in touch, and build a record of what they have learned.</p>
        </div>
        <div className="feature-list">
          <article>
            <span className="feature-icon">↗</span>
            <div><h3>Personalised discovery</h3><p>Find students by skill, level, shared free time, college, and review history.</p></div>
          </article>
          <article>
            <span className="feature-icon">▣</span>
            <div><h3>Swap planning</h3><p>Send requests, accept or decline them, choose a duration, and keep sessions on a calendar.</p></div>
          </article>
          <article>
            <span className="feature-icon">◌</span>
            <div><h3>Campus chat</h3><p>Message your exchange partner in real time before and after a session.</p></div>
          </article>
          <article>
            <span className="feature-icon">★</span>
            <div><h3>Learning record</h3><p>Track completed sessions, earned badges, ratings, and the skills you have taught or learned.</p></div>
          </article>
        </div>
      </section>
      <section className="skill-showcase">
        <div className="showcase-copy">
          <p className="eyebrow">A place for practical learning</p>
          <h2>Build the skills that matter outside the classroom.</h2>
          <p>From technical skills to creative confidence, exchanges can be shaped around what each student needs next.</p>
          <Link className="text-link" to={user ? '/discover' : '/register'}>Create your exchange profile</Link>
        </div>
        <div className="skill-cloud" aria-label="Example skills on SkillSwap">
          <span className="skill-chip pine">React</span>
          <span className="skill-chip gold">Graphic Design</span>
          <span className="skill-chip clay">Spoken English</span>
          <span className="skill-chip ink">Video Editing</span>
          <span className="skill-chip mint">Mathematics</span>
          <span className="skill-chip cream">Data Structures</span>
          <span className="skill-chip blue">Figma</span>
          <span className="skill-chip pine">Python</span>
        </div>
      </section>
      <section className="trust-grid">
        <article>
          <p className="eyebrow">Made for campus</p>
          <h3>Learning with people you can meet.</h3>
          <p>College information and availability help students find exchanges that fit into actual campus life.</p>
        </article>
        <article>
          <p className="eyebrow">Built with trust</p>
          <h3>Reviews and reporting keep exchanges accountable.</h3>
          <p>Students can leave feedback after sessions and report spam, fake accounts, harassment, or no-shows.</p>
        </article>
        <article>
          <p className="eyebrow">Progress you can see</p>
          <h3>Every completed swap adds to your learning story.</h3>
          <p>Your dashboard keeps skills, completed sessions, hours, badges, and recent feedback in one place.</p>
        </article>
      </section>
      <section className="landing-cta">
        <div>
          <p className="eyebrow">Start with what you know</p>
          <h2>One useful skill can open the door to your next one.</h2>
        </div>
        <Link className="btn primary" to={user ? '/discover' : '/register'}>{user ? 'Explore matches' : 'Join SkillSwap'}</Link>
      </section>
    </div>
  );
}
