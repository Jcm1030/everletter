const occasions = [
  { title: "For the ones you love", detail: "Romantic letters, anniversaries & monthsaries", mark: "♡" },
  { title: "For your forever friend", detail: "Best-friend notes and little reminders", mark: "✳" },
  { title: "For their special day", detail: "Birthdays, greetings and celebrations", mark: "✧" },
  { title: "For no reason at all", detail: "A simple letter that says you care", mark: "❀" },
];

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">A little corner for heartfelt words</p>
          <h1>Every feeling deserves <em>a letter.</em></h1>
          <p className="hero-description">
            Turn the words in your heart into something they can open, keep, and read again.
            Create a letter for someone who makes your world a little softer.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="/sign-up">Create your letter <span aria-hidden="true">↗</span></a>
            <a className="text-link" href="#how-it-works">Discover the magic</a>
          </div>
          <p className="quiet-note">A thoughtful little gift. Always free to begin.</p>
        </div>
        <div className="envelope-scene" aria-label="An illustrated blush envelope sealed with a heart">
          <div className="sparkle sparkle-one">✦</div>
          <div className="sparkle sparkle-two">✧</div>
          <div className="letter-paper"><span>for you,</span><i>with love</i></div>
          <div className="envelope">
            <div className="envelope-flap" />
            <div className="envelope-front" />
            <div className="wax-seal" aria-hidden="true">♡</div>
          </div>
          <p className="envelope-caption">A message, wrapped with feeling.</p>
        </div>
      </section>

      <section className="occasion-section" id="occasions">
        <div className="section-heading">
          <p className="eyebrow">Made for every kind of connection</p>
          <h2>Whatever the moment, <em>make it meaningful.</em></h2>
        </div>
        <div className="occasion-grid">
          {occasions.map((occasion) => (
            <a className="occasion-card" href="/sign-up" key={occasion.title}>
              <span className="occasion-mark" aria-hidden="true">{occasion.mark}</span>
              <span className="occasion-title">{occasion.title}</span>
              <span className="occasion-detail">{occasion.detail}</span>
              <span className="card-arrow" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <p className="eyebrow">Simple as a handwritten note</p>
        <h2>Three little steps. <em>A memory that lasts.</em></h2>
        <div className="steps-grid">
          <article><span>01</span><h3>Write from the heart</h3><p>Choose a style and put your feelings into words.</p></article>
          <article><span>02</span><h3>Wrap it beautifully</h3><p>Add a personal touch, then seal your letter.</p></article>
          <article><span>03</span><h3>Send a little joy</h3><p>Share a private link and let them open their surprise.</p></article>
        </div>
      </section>
      <section className="closing-section">
        <p className="eyebrow">Some words deserve more than a message bubble</p>
        <h2>Make their day a little more <em>rememberable.</em></h2>
        <a className="button button-primary" href="/sign-up">Write your first letter <span aria-hidden="true">↗</span></a>
      </section>
    </main>
  );
}
