import fs from "fs";
import path from "path";

const LAWS_DIR = path.join(process.cwd(), "data", "laws");

let cache = null;

export function loadLaws() {
  if (cache) return cache;

  const files = fs
    .readdirSync(LAWS_DIR)
    .filter((f) => f.endsWith(".txt"))
    .sort();

  cache = files.map((file) => {
    const text = fs.readFileSync(path.join(LAWS_DIR, file), "utf8");
    return { file, text, chars: text.length };
  });

  return cache;
}
