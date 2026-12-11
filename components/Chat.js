"use client";

import { useState, useRef, useEffect } from "react";

const EXAMPLES = [
  "Mera shohar kharcha nahi deta, kya kar sakti hoon?",
  "Office mein boss ghalat messages bhejta hai",
  "Talaq ka notice kya hota hai?",
];

// Turns **bold** pieces of text into real bold text.
function renderText(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      part
    )
  );
}

export default function Chat({ onOpenLetter }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function goBack() {
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    setLoading(false);
  }

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const next = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Something went wrong. Please try again.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: reply }]);
      }
    } catch (e) {
      if (e.name === "AbortError") return;
      const offline = e instanceof TypeError; // fetch fails this way when the internet is gone
      setMessages([
        ...next,
        {
          role: "assistant",
          content: offline
            ? "No internet connection, or it is too slow. Please check your connection and try again."
            : e.message,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // Show the letter shortcut once the bot has finished a real answer.
  const last = messages[messages.length - 1];
  const showLetterButton =
    !loading && onOpenLetter && last && last.role === "assistant" && last.content;

  return (
    <div className="chat">
      {messages.length > 0 && (
        <button className="back" onClick={goBack}>
          ← Back
        </button>
      )}

      <div className="chat-log">
        {messages.length === 0 && (
          <div className="examples">
            <p>Ask in Roman Urdu, Urdu or English:</p>
            {EXAMPLES.map((q) => (
              <button key={q} className="chip" onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`} dir="auto">
            {m.content ? renderText(m.content) : "Thinking..."}
          </div>
        ))}

        {showLetterButton && (
          <button className="letter-shortcut" onClick={onOpenLetter}>
            Make a letter (Darkhwast Banayein)
          </button>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your situation..."
          dir="auto"
        />
        <button type="submit" disabled={loading}>
          Send
        </button>
      </form>
      <p className="note">Please do not type your full name, phone number or address in the chat.</p>
    </div>
  );
}
