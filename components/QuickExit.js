"use client";

export default function QuickExit() {
  function leave() {
    window.location.replace("https://www.google.com");
  }

  return (
    <button className="quick-exit" onClick={leave}>
      Quick Exit
    </button>
  );
}
