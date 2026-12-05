"use client";

import { useState } from "react";
import { LETTER_TYPES } from "@/lib/letters";
import PrintSheet from "@/components/PrintSheet";

// Very long web links can fail, so past this size we do not put the letter in the link.
const MAX_URL = 6500;

// File rules
const MAX_FILES = 5;
const MAX_MB = 10;
const ALLOWED = ["image/png", "image/jpeg", "application/pdf"];

// Builds the Gmail link and the normal mailto link for the finished letter.
function buildMailLinks(letter, config) {
  const found = letter.match(/^Subject:\s*(.+)$/m);
  const subject = found ? found[1].trim() : config.label;
  const to = config.email || "";

  const gmailBase =
    "https://mail.google.com/mail/?view=cm&fs=1" +
    (to ? "&to=" + encodeURIComponent(to) : "") +
    "&su=" + encodeURIComponent(subject);
  const gmailFull = gmailBase + "&body=" + encodeURIComponent(letter);

  const mailtoBase = "mailto:" + to + "?subject=" + encodeURIComponent(subject);
  const mailtoFull =
    mailtoBase + "&body=" + encodeURIComponent(letter.replace(/\n/g, "\r\n"));

  const tooLong = gmailFull.length > MAX_URL;
  return {
    subject,
    gmail: tooLong ? gmailBase : gmailFull,
    mailto: mailtoFull.length > MAX_URL ? mailtoBase : mailtoFull,
    tooLong,
  };
}

// Redraws an image on a canvas. This drops hidden data (like GPS location)
// and makes the file smaller. Returns null if the image cannot be read.
async function cleanImage(file) {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);

    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));
    if (!blob) return null;
    return new File([blob], file.name, { type });
  } catch {
    return null;
  }
}

function sizeText(bytes) {
  return bytes > 1024 * 1024
    ? (bytes / 1024 / 1024).toFixed(1) + " MB"
    : Math.max(1, Math.round(bytes / 1024)) + " KB";
}

export default function ComplaintBuilder() {
  const [step, setStep] = useState("pick"); // pick -> form -> letter
  const [type, setType] = useState(null);
  const [values, setValues] = useState({});
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [letter, setLetter] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const config = type ? LETTER_TYPES[type] : null;

  function go(next) {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function change(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  function choose(key) {
    setType(key);
    setValues({});
    setFiles([]);
    setFileError("");
    setLetter("");
    setError("");
    go("form");
  }

  async function addFiles(fileList) {
    setFileError("");
    const next = [...files];
    for (const f of Array.from(fileList)) {
      if (next.length >= MAX_FILES) {
        setFileError(`You can add up to ${MAX_FILES} files.`);
        break;
      }
      if (!ALLOWED.includes(f.type)) {
        setFileError(`${f.name}: only PNG, JPG or PDF files are allowed.`);
        continue;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        setFileError(`${f.name} is bigger than ${MAX_MB} MB.`);
        continue;
      }
      if (f.type.startsWith("image/")) {
        const cleaned = await cleanImage(f);
        if (!cleaned) {
          setFileError(`${f.name} could not be read.`);
          continue;
        }
        next.push(cleaned);
      } else {
        next.push(f);
      }
    }
    setFiles(next);
  }

  function removeFile(index) {
    setFiles((list) => list.filter((_, i) => i !== index));
  }

  function make() {
    const clean = {};
    for (const f of config.fields) {
      clean[f.name] =
        f.type === "checkbox" ? !!values[f.name] : (values[f.name] || "").trim();
    }
    const missing = config.fields.filter((f) => f.required && !clean[f.name]);
    if (missing.length) {
      setError("Please fill in: " + missing.map((f) => f.label).join(", "));
      return;
    }
    setError("");

    // Mention the attached files in the evidence line of the letter.
    if (files.length) {
      const names = "Attached files: " + files.map((f) => f.name).join(", ");
      clean.evidence = [clean.evidence, names].filter(Boolean).join("\n");
    }

    const today = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    setLetter(config.build(clean, today));
    go("letter");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  // Screen 1: choose a letter
  if (step === "pick") {
    return (
      <div className="builder">
        <p className="hint">Which letter do you need?</p>
        {Object.entries(LETTER_TYPES).map(([key, t]) => (
          <button key={key} className="pick-card" onClick={() => choose(key)}>
            <strong>{t.label}</strong>
            <span>{t.desc}</span>
          </button>
        ))}
      </div>
    );
  }

  // Screen 3: the finished letter
  if (step === "letter") {
    const links = buildMailLinks(letter, config);
    const canShareFiles =
      files.length > 0 &&
      typeof navigator !== "undefined" &&
      !!navigator.canShare &&
      navigator.canShare({ files });

    async function shareAll() {
      try {
        await navigator.share({ title: links.subject, text: letter, files });
      } catch {}
    }
        function savePdf() {
      const oldTitle = document.title;
      document.title = "HaqBot-letter"; // becomes the PDF file name
      window.print();
      document.title = oldTitle;
    }

    return (
      <div className="builder">
        <button className="back" onClick={() => go("form")}>
          ← Back to my answers
        </button>

        <textarea
          className="letter-box"
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
        />

        {files.length > 0 && (
          <div className="file-box">
            <strong>Your files ({files.length})</strong>
            <ul>
              {files.map((f, i) => (
                <li key={i}>{f.name}</li>
              ))}
            </ul>
            {canShareFiles ? (
              <button className="primary" onClick={shareAll}>
                Share letter + files
              </button>
            ) : (
              <p className="note">
                Email links cannot attach files by themselves. After Gmail opens, tap the paperclip and add these files from your device.
              </p>
            )}
          </div>
        )}

                <div className="row">
          <button className="primary" onClick={savePdf}>
            Save as PDF
          </button>
        </div>

        <div className="row">
          <a
            className="primary link"
            href={links.gmail}
            target="_blank"
            rel="noopener noreferrer"
            onClick={links.tooLong ? copy : undefined}
          >
            Open in Gmail
          </a>
          <a
            className="secondary link"
            href={links.mailto}
            onClick={links.tooLong ? copy : undefined}
          >
            Other email app
          </a>
        </div>

        <div className="row">
          <button className="secondary" onClick={copy}>
            {copied ? "Copied!" : "Copy letter"}
          </button>
          <button className="secondary" onClick={() => go("pick")}>
            New letter
          </button>
        </div>

        <p className="note">
          {links.tooLong
            ? "Your letter is long, so it was copied for you. Paste it into the email body after the email opens. "
            : config.email
            ? config.emailNote + " "
            : "Add the office's email address in the To box. We only fill in addresses we have checked. "}
          This is a draft made in your browser; our server never sees it or your files. Check that every fact is true and complete, and ask a lawyer to review it before you send it.
        </p>
            <PrintSheet letter={letter} files={files} />
      </div>
    );
  }

  // Screen 2: fill in the form
  return (
    <div className="builder">
      <button className="back" onClick={() => go("pick")}>
        ← Back
      </button>
      <h2 className="form-title">{config.label}</h2>

      {config.fields.map((f) => (
        <div key={f.name}>
          <label className={f.type === "checkbox" ? "field check" : "field"}>
            {f.type === "checkbox" ? (
              <>
                <input
                  type="checkbox"
                  checked={!!values[f.name]}
                  onChange={(e) => change(f.name, e.target.checked)}
                />
                <span>{f.label}</span>
              </>
            ) : (
              <>
                <span>
                  {f.label}
                  {f.required ? " *" : ""}
                </span>
                {f.type === "select" ? (
                  <select
                    value={values[f.name] || ""}
                    onChange={(e) => change(f.name, e.target.value)}
                  >
                    <option value="">Choose...</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.text}
                      </option>
                    ))}
                  </select>
                ) : f.long ? (
                  <textarea
                    rows={4}
                    dir="auto"
                    value={values[f.name] || ""}
                    placeholder={f.placeholder || ""}
                    onChange={(e) => change(f.name, e.target.value)}
                  />
                ) : (
                  <input
                    dir="auto"
                    value={values[f.name] || ""}
                    placeholder={f.placeholder || ""}
                    onChange={(e) => change(f.name, e.target.value)}
                  />
                )}
              </>
            )}
          </label>

          {f.files && (
            <div className="file-box">
              <label className="add-file">
                + Add screenshots or PDF
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              <p className="note">
                PNG, JPG or PDF. Up to {MAX_FILES} files, {MAX_MB} MB each. Files stay on your device. Photos are re-saved to remove hidden data like location. PDFs are not cleaned, so check them first.
              </p>
              {fileError && <p className="error">{fileError}</p>}
              <ul>
                {files.map((file, i) => (
                  <li key={i}>
                    {file.name} <span className="size">({sizeText(file.size)})</span>
                    <button className="remove" onClick={() => removeFile(i)}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}

      {error && <p className="error">{error}</p>}
      <button className="primary" onClick={make}>
        Make my letter
      </button>
    </div>
  );
}
