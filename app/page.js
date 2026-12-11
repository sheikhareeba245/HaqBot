import QuickExit from "@/components/QuickExit";
import HaqApp from "@/components/HaqApp";
import PrivacyNote from "@/components/PrivacyNote";

export default function Home() {
  return (
    <main className="page">
      <header className="top">
        <h1>HaqBot</h1>
        <QuickExit />
      </header>

      <p className="tagline">Know your rights. File your complaint.</p>

      <HaqApp />

      <PrivacyNote />

      <footer className="disclaimer">
        HaqBot provides legal information for educational purposes, not formal
        legal representation.
      </footer>
    </main>
  );
}
