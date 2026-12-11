import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { buildSystemPrompt } from "@/lib/prompt";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const MODELS = (
  process.env.GROQ_MODELS || "openai/gpt-oss-120b,openai/gpt-oss-20b"
).split(",");

export const maxDuration = 30;

// ---------- Cache for the three example questions ----------
// These must be exactly the same text as EXAMPLES in components/Chat.js.
const EXAMPLES = [
  "Mera shohar kharcha nahi deta, kya kar sakti hoon?",
  "Office mein boss ghalat messages bhejta hai",
  "Talaq ka notice kya hota hai?",
];
// Change this number whenever you change the rules or laws, so old saved answers are ignored.
const CACHE_VERSION = 2;
const CACHE_SECONDS = 60 * 60 * 24; // keep for 24 hours

// ---------- Connection to Upstash (only if the keys exist) ----------
function makeRedis() {
  try {
    const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim();
    const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
    if (url && token) return new Redis({ url, token });
  } catch (err) {
    console.error("Upstash setup failed:", err.message);
  }
  return null; // no Upstash: the app still works, just without limits and cache
}

const redis = makeRedis();

// ---------- Rate limits ----------
const limits = redis
  ? {
      perMinute: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(8, "1 m"), prefix: "haq:min" }),
      perDay: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(40, "1 d"), prefix: "haq:day" }),
      global: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(25, "1 m"), prefix: "haq:global" }),
    }
  : null;

// Returns a message if she is over a limit, or null if she may continue.
  if (process.env.DISABLE_LIMITS === "true") return null; // for local testing only
async function checkLimits(ip) {
  if (!limits) return null; // no Upstash keys (for example on your laptop): no limits
  try {
    const a = await limits.perMinute.limit(ip);
    if (!a.success) return "Please wait a minute before sending more messages.";
    const b = await limits.perDay.limit(ip);
    if (!b.success) return "You have reached today's message limit. Please come back tomorrow.";
    const c = await limits.global.limit("all");
    if (!c.success) return "HaqBot is very busy right now. Please try again in a minute.";
  } catch (err) {
    console.error("Rate limit check failed:", err.message); // if Upstash is down, let her through
  }
  return null;
}

function getIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0].trim() : request.headers.get("x-real-ip")) || "anonymous";
}

function textResponse(text) {
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// A fake answer used only for load tests (MOCK_LLM=true). No AI is called.
function mockResponse() {
  const encoder = new TextEncoder();
  const words = "This is a test answer used only for load testing. No AI was called.".split(" ");
  const stream = new ReadableStream({
    async start(controller) {
      for (const w of words) {
        controller.enqueue(encoder.encode(w + " "));
        await new Promise((r) => setTimeout(r, 40));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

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

  // 1) Is this one of the three example questions, asked first in a chat? Try the cache.
  const first = messages.length === 1 ? recent[0].content.trim().toLowerCase() : "";
  const exampleIndex = EXAMPLES.findIndex((q) => q.toLowerCase() === first);
  const cacheKey = exampleIndex >= 0 ? `haq:answer:v${CACHE_VERSION}:${exampleIndex}` : null;

  if (cacheKey && redis) {
    try {
      const cached = await redis.get(cacheKey);
      if (cached) return textResponse(String(cached));
    } catch (err) {
      console.error("Cache read failed:", err.message);
    }
  }

  // The law router reads everything she has said so far.
  const userText = recent
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ");
  const system = buildSystemPrompt(userText);

  // 2) Load-test switch: skips limits and the AI, but still ran the law loading above.
  if (process.env.MOCK_LLM === "true") return mockResponse();

  // 3) Rate limits
  const blocked = await checkLimits(getIp(request));
  if (blocked) return Response.json({ error: blocked }, { status: 429 });

  // 4) Ask Groq, falling back to the next model on any failure.
  let upstream = null;
  for (const model of MODELS) {
    try {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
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

  if (!upstream) {
    return Response.json(
      { error: "HaqBot is very busy right now. Please try again in a minute." },
      { status: 503 }
    );
  }

  // 5) Turn Groq's stream into plain text, and remember the full answer if it is an example.
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const reader = upstream.body.getReader();
  let buffer = "";
  let full = "";

  const stream = new ReadableStream({
    async start(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop();
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;
            try {
              const delta = JSON.parse(data).choices?.[0]?.delta?.content;
              if (delta) {
                full += delta;
                controller.enqueue(encoder.encode(delta));
              }
            } catch {}
          }
        }
        if (cacheKey && redis && full.trim().length > 80) {
          try {
            await redis.set(cacheKey, full, { ex: CACHE_SECONDS });
          } catch (err) {
            console.error("Cache write failed:", err.message);
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return textResponse(stream);
}
