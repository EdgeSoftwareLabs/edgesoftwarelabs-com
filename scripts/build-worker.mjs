// Regenerates worker/worker.js from the files in public/.
// The Worker embeds every site file, so run this after editing anything in public/.
//
//   node scripts/build-worker.mjs          write worker/worker.js
//   node scripts/build-worker.mjs --check  exit 1 if worker/worker.js is out of date
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const outFile = join(root, "worker", "worker.js");

const types = {
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};
const binary = new Set([".webp", ".png", ".jpg", ".jpeg", ".ico"]);

// public/ may contain subfolders. public/spooky-boy/privacy.html is served at /spooky-boy/privacy.html.
function listFiles(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) found.push(...listFiles(full));
    else found.push(full);
  }
  return found;
}

const files = listFiles(publicDir).map((full) => relative(publicDir, full).split(sep).join("/"));
// index.html first, then the rest alphabetically (matches the deployed Worker)
files.sort((a, b) => (a === "index.html" ? -1 : b === "index.html" ? 1 : a.localeCompare(b)));

const assets = {};
for (const f of files) {
  const ext = f.slice(f.lastIndexOf(".")).toLowerCase();
  const type = types[ext];
  if (!type) throw new Error(`Unknown file type: public/${f}. Add it to "types" in scripts/build-worker.mjs.`);
  const buf = readFileSync(join(publicDir, f));
  assets["/" + f] = binary.has(ext) ? { b64: buf.toString("base64"), type } : { body: buf.toString("utf8"), type };
}


// JSON.stringify with Python-style spacing (", " and ": "), which is how the deployed Worker was built.
function spacedJson(v) {
  if (Array.isArray(v)) return "[" + v.map(spacedJson).join(", ") + "]";
  if (v && typeof v === "object") {
    return "{" + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ": " + spacedJson(x)).join(", ") + "}";
  }
  return JSON.stringify(v);
}

const runtime = `\nexport default {
  async fetch(request) {
    const url = new URL(request.url);
    let path = url.pathname;
    if (path === "/" ) path = "/index.html";
    const a = A[path];
    const common = { "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" };
    if (!a) {
      return new Response(A["/index.html"].body, { status: 404, headers: { ...common, "content-type": "text/html; charset=utf-8" } });
    }
    if (a.b64) {
      const bin = Uint8Array.from(atob(a.b64), c => c.charCodeAt(0));
      return new Response(bin, { headers: { ...common, "content-type": a.type, "cache-control": "public, max-age=86400" } });
    }
    return new Response(a.body, { headers: { ...common, "content-type": a.type } });
  },
};
`;

const output = `const A = ${spacedJson(assets)};${runtime}`;

if (process.argv.includes("--check")) {
  const current = readFileSync(outFile, "utf8");
  if (current === output) {
    console.log("worker/worker.js is up to date with public/.");
  } else {
    console.error("worker/worker.js is OUT OF DATE. Run: node scripts/build-worker.mjs");
    process.exit(1);
  }
} else {
  writeFileSync(outFile, output);
  console.log(`Wrote worker/worker.js from ${files.length} files in public/: ${files.join(", ")}`);
}
