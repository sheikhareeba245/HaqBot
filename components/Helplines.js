import { HELPLINES } from "@/lib/helplines";

export default function Helplines() {
  // Group the numbers under their headings, keeping the order above.
  const groups = [];
  for (const h of HELPLINES) {
    let g = groups.find((x) => x.title === h.group);
    if (!g) {
      g = { title: h.group, items: [] };
      groups.push(g);
    }
    g.items.push(h);
  }

  return (
    <div className="builder">
      <p className="hint">Tap a number to call it.</p>
      <p className="note">
        Calls you make will show in your phone's call history. If someone checks your phone, delete the call from the history.
      </p>

      {groups.map((g) => (
        <div key={g.title}>
          <h3 className="group-title">{g.title}</h3>
          {g.items.map((h) => (
            <div key={h.name} className="help-card">
              <strong>{h.name}</strong>
              <p>{h.note}</p>
              <div className="row">
                <a className="primary link" href={"tel:" + h.number.replace(/\s/g, "")}>
                  Call {h.number}
                </a>
                {h.email && (
                  <a className="secondary link" href={"mailto:" + h.email}>
                    Email
                  </a>
                )}
                {h.website && (
                  <a
                    className="secondary link"
                    href={h.website}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Website
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}

      <p className="note">Numbers last checked on 6 December 2026. Numbers can change, so please check if a call does not connect.</p>
    </div>
  );
}
