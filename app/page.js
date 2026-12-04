import QuickExit from "@/components/QuickExit";

export default function Home() {
  return (
    <main className="page">
      <header className="top">
        <h1>HaqBot</h1>
        <QuickExit />
      </header>

      <p className="tagline">Know your rights. File your complaint.</p>

      <section className="card">
        <p>Day 1: the app is live. The chat arrives on Day 2.</p>
      </section>

      <footer className="disclaimer">
        HaqBot provides legal information for educational purposes, not formal
        legal representation.
      </footer>
    </main>
  );
}
