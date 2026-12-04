import { loadLaws } from "@/lib/laws";

export async function GET() {
  const laws = loadLaws().map(({ file, chars }) => ({ file, chars }));
  return Response.json({ ok: true, count: laws.length, laws });
}
