import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const extension = join(root, "extension");
const contentTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const headers = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };

export function catalogResponse(pathname: string): Response {
  if (pathname === "/" || pathname === "/catalog.html") {
    return new Response(Bun.file(join(root, "catalog.html")), {
      headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
    });
  }
  if (pathname.startsWith("/extension/")) {
    const relative = pathname.slice("/extension/".length);
    if (!/^[\w.-]+(\/[\w.-]+)*$/.test(relative) || relative.includes("..")) {
      return new Response("Not found", { status: 404, headers });
    }
    const file = join(extension, relative);
    if (!file.startsWith(extension) || !existsSync(file)) {
      return new Response("Not found", { status: 404, headers });
    }
    const type = contentTypes[relative.slice(relative.lastIndexOf("."))];
    if (!type) return new Response("Not found", { status: 404, headers });
    return new Response(Bun.file(file), { headers: { ...headers, "Content-Type": type } });
  }
  return new Response("Not found", { status: 404, headers });
}

export function serveCatalog(port = Number(process.env.PORT ?? 8787)) {
  return Bun.serve({ port, fetch: (request) => catalogResponse(new URL(request.url).pathname) });
}

if (import.meta.main) {
  const server = serveCatalog();
  console.log(`UI catalog: http://localhost:${server.port}/catalog.html`);
}
