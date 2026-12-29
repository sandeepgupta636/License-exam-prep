import Link from "next/link";

const examCategories = [
  {
    abbreviation: "NEC",
    title: "Engineering",
    description: "Computer, civil, electrical, and more",
    tone: "blue",
  },
  {
    abbreviation: "HA",
    title: "Health Assistant",
    description: "Focused practice for health exams",
    tone: "green",
  },
  {
    abbreviation: "NMC",
    title: "Medical",
    description: "Build confidence with exam-style questions",
    tone: "violet",
  },
  {
    abbreviation: "PSC",
    title: "Public Service",
    description: "Prepare for your next opportunity",
    tone: "orange",
  },
];

const benefits = [
  {
    number: "01",
    title: "Practice at your pace",
    description:
      "Short quizzes and full mock exams help you study in a way that works for you.",
  },
  {
    number: "02",
    title: "Learn from every answer",
    description:
      "Review explanations, spot knowledge gaps, and know what to focus on next.",
  },
  {
    number: "03",
    title: "See your progress",
    description:
      "Keep track of your scores and build a steady study habit before exam day.",
  },
];

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4"
    >
      <path
        d="M4.167 10h11.666M10 4.167 15.833 10 10 15.833"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 36" fill="none">
        <path d="M2 12.5 20 3l18 9.5H2Z" fill="currentColor" />
        <path
          d="M7 16h26v3H7zm2 5h22v3H9zm3 5h16v3H12z"
          fill="currentColor"
        />
        <path d="M16 11.5h8V16h-8z" fill="#dbeafe" />
      </svg>
    </span>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4 shrink-0"
    >
      <circle cx="10" cy="10" r="9" fill="#dbeafe" />
      <path
        d="m6.3 10.1 2.4 2.4 5-5"
        stroke="#155eef"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home" aria-label="NEC Prep home">
            <BrandMark />
            <span className="brand-name">
              NEC <span>Prep</span>
            </span>
          </a>

          <nav className="main-nav" aria-label="Main navigation">
            <a className="active" href="#home">
              Home
            </a>
            <a href="#exams">Exams</a>
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="header-actions">
            <Link className="button button-outline button-small" href="/login">
              Log in
            </Link>
            <a className="button button-primary button-small" href="#exams">
              Get started
            </a>
          </div>
        </div>
      </header>

      <section className="hero-section" id="home">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            MADE FOR YOUR NEXT BIG STEP
          </div>
          <h1>
            Prepare smart.
            <br />
            <span>Pass with confidence.</span>
          </h1>
          <p className="hero-description">
            Your focused study companion for Nepal&apos;s engineering and
            professional license exams. Practice with purpose and feel ready
            for exam day.
          </p>
          <div className="hero-actions">
            <a className="button button-primary button-large" href="#exams">
              Start practicing <ArrowIcon />
            </a>
            <a className="button button-outline button-large" href="#how-it-works">
              See how it works
            </a>
          </div>
          <ul className="hero-checks" aria-label="Platform benefits">
            <li>
              <CheckIcon /> Practice quizzes
            </li>
            <li>
              <CheckIcon /> Mock exams
            </li>
            <li>
              <CheckIcon /> Track your progress
            </li>
          </ul>
        </div>

        <div className="hero-art" aria-label="Study smarter, one step at a time">
          <div className="art-glow" />
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-note note-top">
            <span className="note-icon note-check">✓</span>
            <span>
              <strong>One question at a time</strong>
              <small>Your progress adds up</small>
            </span>
          </div>
          <div className="art-card">
            <div className="card-topline">
              <span className="mini-brand">
                <BrandMark /> NEC Prep
              </span>
              <span className="live-dot">READY WHEN YOU ARE</span>
            </div>
            <div className="art-illustration">
              <div className="sun" />
              <div className="mountain mountain-back" />
              <div className="mountain mountain-front" />
              <div className="temple">
                <div className="temple-roof roof-one" />
                <div className="temple-roof roof-two" />
                <div className="temple-body">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="temple-base" />
                <div className="temple-spire" />
              </div>
              <div className="book-stack">
                <span />
                <span />
                <span />
              </div>
              <div className="study-person">
                <div className="person-hair" />
                <div className="person-head" />
                <div className="person-body" />
                <div className="person-book" />
              </div>
            </div>
            <div className="art-card-bottom">
              <span className="progress-icon">↗</span>
              <span>
                <strong>Your goal is closer than you think.</strong>
                <small>Build a little momentum every day.</small>
              </span>
            </div>
          </div>
          <div className="art-note note-bottom">
            <span className="note-icon note-score">82</span>
            <span>
              <strong>Keep getting better</strong>
              <small>Every practice session counts</small>
            </span>
          </div>
          <span className="art-sparkle sparkle-one">✳</span>
          <span className="art-sparkle sparkle-two">✦</span>
        </div>
      </section>

      <section className="trust-strip" aria-label="Study tools">
        <div className="trust-item">
          <span className="trust-symbol">◷</span>
          <span>
            <strong>Study on your schedule</strong>
            <small>Pick up whenever you&apos;re ready</small>
          </span>
        </div>
        <div className="trust-item">
          <span className="trust-symbol">◎</span>
          <span>
            <strong>Exam-focused practice</strong>
            <small>Make every session count</small>
          </span>
        </div>
        <div className="trust-item">
          <span className="trust-symbol">↗</span>
          <span>
            <strong>Progress you can see</strong>
            <small>Know what to work on next</small>
          </span>
        </div>
        <div className="trust-item">
          <span className="trust-symbol">♡</span>
          <span>
            <strong>Made for learners</strong>
            <small>Simple tools, focused learning</small>
          </span>
        </div>
      </section>

      <section className="exam-section section-wrap" id="exams">
        <div className="section-heading">
          <div>
            <div className="eyebrow">FIND YOUR NEXT EXAM</div>
            <h2>Choose what you&apos;re preparing for.</h2>
          </div>
          <a className="text-link" href="#how-it-works">
            Explore all exams <ArrowIcon />
          </a>
        </div>
        <div className="exam-grid">
          {examCategories.map((exam) => (
            <a
              className={`exam-card exam-${exam.tone}`}
              href="#how-it-works"
              key={exam.abbreviation}
            >
              <span className="exam-icon">{exam.abbreviation}</span>
              <span className="exam-arrow">
                <ArrowIcon />
              </span>
              <strong>{exam.title}</strong>
              <small>{exam.description}</small>
            </a>
          ))}
        </div>
        <p className="exam-note">
          More exam categories and specializations are on the way.
        </p>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="section-wrap">
          <div className="section-heading how-heading">
            <div>
              <div className="eyebrow">A CLEARER WAY TO PREPARE</div>
              <h2>Make your study time work harder.</h2>
            </div>
            <p>
              A good plan turns preparation into progress. Start with a quiz,
              learn from the results, and keep moving forward.
            </p>
          </div>
          <div className="benefit-grid">
            {benefits.map((benefit) => (
              <article className="benefit-card" key={benefit.number}>
                <span className="benefit-number">{benefit.number}</span>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="closing-section section-wrap" id="pricing">
        <div className="closing-card">
          <div>
            <div className="eyebrow">YOUR NEXT STEP STARTS HERE</div>
            <h2>Ready to make progress?</h2>
            <p>Choose an exam and take your first practice quiz.</p>
          </div>
          <a className="button button-light button-large" href="#exams">
            Find your exam <ArrowIcon />
          </a>
        </div>
      </section>

      <footer className="site-footer" id="login">
        <a className="brand footer-brand" href="#home" aria-label="NEC Prep home">
          <BrandMark />
          <span className="brand-name">
            NEC <span>Prep</span>
          </span>
        </a>
        <p>Focused exam preparation for learners across Nepal.</p>
        <span className="footer-copy">
          NEC Prep. Built for your next step.
        </span>
      </footer>
    </main>
  );
}
