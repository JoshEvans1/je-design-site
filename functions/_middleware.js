// Keeps je-design.co.uk off Google until "Show je-design.co.uk on Google" is ticked in HQ → Settings.
const HQ = "https://pjpfmxjvovqgmpokawwr.supabase.co";
const KEY = "sb_publishable_cDD6ESouqEAbBThUDiGaBg_XgkVadE9";

export async function visible(ctx) {
  const cache = caches.default, ck = new Request("https://cache.je/visible");
  const hit = await cache.match(ck);
  if (hit) return (await hit.text()) === "1";
  let v = false;
  try {
    const r = await fetch(HQ + "/rest/v1/rpc/public_style", { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: "{}" });
    if (r.ok) v = (await r.json()).search_visible === true;
  } catch (e) {}
  ctx.waitUntil(cache.put(ck, new Response(v ? "1" : "0", { headers: { "cache-control": "max-age=300" } })));
  return v;
}

export async function onRequest(ctx) {
  // graft.je-design.co.uk serves JE Graft from /graft/, booked.je-design.co.uk serves JE Booked from /booked/
  const u = new URL(ctx.request.url);
  const sub = u.hostname.startsWith("graft.") ? "graft" : u.hostname.startsWith("booked.") ? "booked" : "";
  if (sub && !u.pathname.startsWith("/" + sub + "/")) {
    u.pathname = "/" + sub + (u.pathname === "/" ? "/" : u.pathname);
    const r = await ctx.env.ASSETS.fetch(new Request(u.toString(), ctx.request));
    const o = new Response(r.body, r);
    if (sub === "graft" || !(await visible(ctx))) o.headers.set("X-Robots-Tag", "noindex, nofollow");
    return o;
  }
  const res = await ctx.next();
  const type = res.headers.get("content-type") || "";
  if (!type.includes("text/html")) return res;
  if (await visible(ctx)) return res;
  const out = new Response(res.body, res);
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
}
