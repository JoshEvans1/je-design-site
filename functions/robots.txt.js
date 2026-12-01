import { visible } from "./_middleware.js";
export async function onRequest(ctx) {
  const body = (await visible(ctx))
    ? "User-agent: *\nDisallow: /hq.html\nDisallow: /account.html\nDisallow: /quote.html\nDisallow: /login.html\nSitemap: https://je-design.co.uk/sitemap.xml\n"
    : "User-agent: *\nAllow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "max-age=300" } });
}
