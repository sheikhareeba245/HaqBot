"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// A hidden page that only appears when printing / saving as PDF.
export default function PrintSheet({ letter, files }) {
  const [images, setImages] = useState([]);

  // Make temporary links for the image files so they can be shown on the page.
  useEffect(() => {
    const made = files
      .filter((f) => f.type.startsWith("image/"))
      .map((f) => ({ name: f.name, url: URL.createObjectURL(f) }));
    setImages(made);
    return () => made.forEach((m) => URL.revokeObjectURL(m.url));
  }, [files]);

  const pdfs = files.filter((f) => f.type === "application/pdf");

  return createPortal(
    <div className="print-sheet">
      <div className="print-letter">{letter}</div>

      {images.length > 0 && (
        <div className="print-annex">
          <h2>Annexure: evidence</h2>
          {images.map((m) => (
            <figure key={m.url}>
              <img src={m.url} alt={m.name} />
              <figcaption>{m.name}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {pdfs.length > 0 && (
        <p className="print-note">
          PDF files to send together with this letter: {pdfs.map((f) => f.name).join(", ")}
        </p>
      )}
    </div>,
    document.body
  );
}
