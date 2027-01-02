import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = fileURLToPath(new URL("../../", import.meta.url));
const base = process.env.PUBLICOLA_BASELINE;
const chrome = process.env.CHROME_BIN;
const lighthouse = process.env.LIGHTHOUSE_CLI;
if (!base || !chrome || !lighthouse) throw new Error("Defina PUBLICOLA_BASELINE, CHROME_BIN y LIGHTHOUSE_CLI.");
const output = process.env.PUBLICOLA_BENCH_OUTPUT || await mkdtemp(join(tmpdir(), "publicola-lighthouse-"));
const contentTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon",
};

function host(directory, pilot) {
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, "http://127.0.0.1").pathname;
    if (path.startsWith("/api/")) {
      response.writeHead(path === "/api/v1/mi-publicola/contexto" ? 401 : 200, { "Content-Type": "application/json" });
      response.end('{"items":[],"total":0}');
      return;
    }
    if (pilot && path === "/analitica/config.js") {
      response.writeHead(200, { "Content-Type": contentTypes[".js"] });
      response.end("export default { enabled:true, debug:true, utm:{} };");
      return;
    }
    let file = resolve(directory, "." + path);
    if (!file.startsWith(resolve(directory) + sep) && file !== resolve(directory)) {
      response.writeHead(404).end();
      return;
    }
    try {
      if ((await stat(file)).isDirectory()) file = join(file, "index.html");
      const body = await readFile(file);
      response.writeHead(200, { "Content-Type": contentTypes[extname(file)] || "application/octet-stream" });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((success, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => success(server));
  });
}

function report(data) {
  const audit = key => Math.round(data.audits[key]?.numericValue ?? 0);
  return {
    lighthouse: data.lighthouseVersion,
    rendimiento: Math.round(data.categories.performance.score * 100),
    seo: Math.round(data.categories.seo.score * 100),
    LCP_ms: audit("largest-contentful-paint"),
    FCP_ms: audit("first-contentful-paint"),
    TBT_ms: audit("total-blocking-time"),
    CLS: Number(data.audits["cumulative-layout-shift"].numericValue.toFixed(4)),
    solicitudes: data.audits["network-requests"].details.items.length,
  };
}

for (const [name, folder, pilot] of [["base", base, false], ["integracion_apagada", root, false], ["piloto_local", root, true]]) {
  const server = await host(folder, pilot);
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const destination = join(output, name + ".json");
    await run(process.execPath, [
      lighthouse, url, "--quiet", "--output=json", "--output-path=" + destination,
      "--only-categories=performance,seo",
      '--chrome-flags=--headless --no-sandbox --disable-background-networking --host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"',
    ], { env: { ...process.env, CHROME_PATH: chrome }, timeout: 90_000 });
    const result = report(JSON.parse(await readFile(destination, "utf8")));
    await writeFile(join(output, name + ".resumen.json"), JSON.stringify(result, null, 2) + "\n");
    console.log(name, JSON.stringify(result));
  } finally {
    await new Promise(resolveClose => server.close(resolveClose));
  }
}
console.log("Resultados Lighthouse:", output);
