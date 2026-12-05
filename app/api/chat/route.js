import { buildSystemPrompt } from "@/lib/prompt";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// Try models in this order. If one is busy (rate limit), try the next.
const MODELS = (
  process.env.GROQ_MODELS || "llama-3.3-70b-versatile,llama-3.1-8b-instant"
).split(",");

export const maxDuration = 30; // seconds Vercel allows this function to run

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const messages = body.messages;

  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "No message received." }, { status: 400 });
  }

  // Keep only the last 8 messages and cap their length (saves tokens, blocks abuse).
  const recent = messages.slice(-8).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content || "").slice(0, 1500),
  }));

    const userText = recent
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ");
  const system = buildSystemPrompt(userText);

  // Ask Groq, falling back to the next model on any failure.
//   let upstream = null;
//   for (const model of MODELS) {
//     const res = await fetch(GROQ_URL, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
//       },
//       body: JSON.stringify({
//         model: model.trim(),
//         stream: true,
//         temperature: 0.2,
//         max_tokens: 700,
//         messages: [{ role: "system", content: system }, ...recent],
//       }),
//     });
//     if (res.ok) {
//       upstream = res;
//       break;
//     }
//   }

//   if (!upstream) {
//     return Response.json(
//       { error: "HaqBot is very busy right now. Please try again in a minute." },
//       { status: 503 }
//     );
//   }
  let upstream = null;
  for (const model of MODELS) {
    try {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        // body: JSON.stringify({
        //   model: model.trim(),
        //   stream: true,
        //   temperature: 0.2,
        //   max_tokens: 700,
        //   messages: [{ role: "system", content: system }, ...recent],
        // }),
                body: JSON.stringify({
          model: model.trim(),
          stream: true,
          temperature: 0.2,
          max_tokens: 1500,
          reasoning_effort: "low",
          messages: [{ role: "system", content: system }, ...recent],
        }),
      });
      if (res.ok) {
        upstream = res;
        break;
      }
      console.error("Groq error:", model, res.status, await res.text());
    } catch (err) {
      console.error("Groq fetch failed:", model, err.message);
    }
  }
  // Groq streams "data: {...}" lines. Convert them into plain text for the browser.
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const reader = upstream.body.getReader();
  let buffer = "";

  const stream = new ReadableStream({
    async start(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop(); // last piece may be incomplete, keep it
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;
            try {
              const delta = JSON.parse(data).choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {}
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
