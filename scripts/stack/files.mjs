// files.mjs <folder> <port> [flat]: serves the files of a folder on 127.0.0.1. "flat" ignores the folders of the address,
// as the pictures of the CMS need. Use: node scripts/stack/files.mjs apps/cms/media 3003 flat
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const [folder, port, flat] = process.argv.slice(2);
const root = path.resolve(folder);
const types = {
  ".avif": "image/avif", ".css": "text/css", ".html": "text/html; charset=utf-8", ".ico": "image/x-icon",
  ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".js": "text/javascript", ".json": "application/json", ".png": "image/png",
  ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".webp": "image/webp", ".woff2": "font/woff2",
};

function fileOf(url) {
  const name = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const file = path.join(root, flat ? path.basename(name) : path.normalize(name));

  if (file !== root && !file.startsWith(root + path.sep)) return undefined;

  return [file, `${file.replace(/\/$/, "")}.html`, path.join(file, "index.html")].find((item) => existsSync(item) && statSync(item).isFile());
}

createServer((request, response) => {
  const file = fileOf(request.url);

  if (!file) { response.writeHead(404).end(); return; }
  response.writeHead(200, { "access-control-allow-origin": "*", "content-type": types[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
}).listen(Number(port), "127.0.0.1");
