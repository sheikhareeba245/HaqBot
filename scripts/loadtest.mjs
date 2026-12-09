// Sends many chat requests at once and reports how many worked and how fast.
const url = process.argv[2] || "http://localhost:3000/api/chat";
const total = Number(process.argv[3] || 100);

async function one(i) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: `Office mein boss ghalat messages bhejta hai (${i})` }],
      }),
    });
    const text = await res.text();
    return { ok: res.ok && text.length > 0, status: res.status, ms: Date.now() - start };
  } catch {
    return { ok: false, status: 0, ms: Date.now() - start };
  }
}

const results = await Promise.all(Array.from({ length: total }, (_, i) => one(i)));

const ok = results.filter((r) => r.ok).length;
const times = results.map((r) => r.ms).sort((a, b) => a - b);
const pick = (p) => times[Math.min(times.length - 1, Math.floor(times.length * p))];

console.log(`Requests: ${total}`);
console.log(`Worked:   ${ok}`);
console.log(`Failed:   ${total - ok}`);
console.log(`Median:   ${pick(0.5)} ms`);
console.log(`Slowest 5%: ${pick(0.95)} ms`);
const statuses = {};
for (const r of results) statuses[r.status] = (statuses[r.status] || 0) + 1;
console.log("Status codes:", statuses);
