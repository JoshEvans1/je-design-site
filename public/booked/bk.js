// Small stand-in for the JE Design site's helpers, so JE Booked's own light pages can talk to JE HQ
window.JE = (function () {
  var HQ = "https://pjpfmxjvovqgmpokawwr.supabase.co", KEY = "sb_publishable_cDD6ESouqEAbBThUDiGaBg_XgkVadE9", H = { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(p) { p = +p || 0; var v = p / 100; return "£" + (p % 100 ? v.toFixed(2) : v.toLocaleString("en-GB")); }
  async function rpc(fn, args) { try { var r = await fetch(HQ + "/rest/v1/rpc/" + fn, { method: "POST", headers: H, body: JSON.stringify(args || {}) }); var j = await r.json().catch(function () { return null; }); return r.ok ? { data: j, error: null } : { data: null, error: j || { message: "Error" } }; } catch (e) { return { data: null, error: { message: "Couldn't connect" } }; } }
  async function call(fn, body) { try { var r = await fetch(HQ + "/functions/v1/" + fn, { method: "POST", headers: H, body: JSON.stringify(body) }); var j = await r.json().catch(function () { return {}; }); if (!r.ok || j.error) return { error: { message: (j && (j.error && (j.error.message || j.error))) || "Something went wrong" } }; return { data: j }; } catch (e) { return { error: { message: "Couldn't connect. Try again." } }; } }
  return { $: $, $$: $$, esc: esc, money: money, call: call, sb: { rpc: rpc }, style: function () { return {}; } };
})();
