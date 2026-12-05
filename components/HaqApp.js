"use client";

import { useState } from "react";
import Chat from "@/components/Chat";
import ComplaintBuilder from "@/components/ComplaintBuilder";
import Helplines from "@/components/Helplines";

export default function HaqApp() {
  const [tab, setTab] = useState("chat");

  function open(next) {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <div className="tabs">
        <button className={tab === "chat" ? "tab active" : "tab"} onClick={() => open("chat")}>
          Apna Haq Janein
        </button>
        <button className={tab === "letter" ? "tab active" : "tab"} onClick={() => open("letter")}>
          Darkhwast Banayein
        </button>
        <button className={tab === "help" ? "tab active" : "tab"} onClick={() => open("help")}>
          Madad Numbers
        </button>
      </div>

      {/* All stay on the page and are only hidden, so nothing she typed is lost when switching tabs. */}
      <div style={{ display: tab === "chat" ? "block" : "none" }}>
        <Chat onOpenLetter={() => open("letter")} />
      </div>
      <div style={{ display: tab === "letter" ? "block" : "none" }}>
        <ComplaintBuilder />
      </div>
      <div style={{ display: tab === "help" ? "block" : "none" }}>
        <Helplines />
      </div>
    </>
  );
}
