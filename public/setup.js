// Self-serve setup form: business details, hours, services, about, logo and photos.
(function () {
  var J = window.JE, box = J.$("#sBox"), t = (new URLSearchParams(location.search).get("t") || "").toLowerCase();
  var D = {}, F = [], timer = null, DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  function v(k) { return D[k] == null ? "" : String(D[k]); }
  function field(k, label, opts) { opts = opts || {}; return '<label class="field' + (opts.full ? " full" : "") + '"><span>' + label + (opts.hint ? ' <span class="dim small">' + opts.hint + "</span>" : "") + "</span>" + (opts.long ? '<textarea class="inp" data-k="' + k + '" rows="' + (opts.rows || 4) + '" placeholder="' + J.esc(opts.ph || "") + '">' + J.esc(v(k)) + "</textarea>" : '<input class="inp" data-k="' + k + '" value="' + J.esc(v(k)) + '" placeholder="' + J.esc(opts.ph || "") + '"' + (opts.type ? ' type="' + opts.type + '"' : "") + ">") + "</label>"; }
  function files(kind) { return F.filter(function (f) { return f.kind === kind; }); }
  function render(info) {
    J.$("#sTitle").textContent = "Let's get " + (info.business || "you") + " set up.";
    box.innerHTML = (info.submitted_at ? '<div class="banner info" style="margin-bottom:20px">Thanks, we\'ve got this. You can still make changes. Just press Send again when you\'re done.</div>' : "") +
      '<form id="sF" class="stack" style="gap:30px" novalidate>' +
      '<section class="stack"><h2 class="h3">1. Your business</h2><div class="form2">' + field("business_name", "Business name") + field("tagline", "Short tagline", { hint: "optional", ph: "e.g. Lashes, brows & nails in Barry" }) + field("phone", "Phone for clients") + field("email", "Email for clients", { type: "email" }) + field("address", "Address", { full: true }) + field("instagram", "Instagram", { hint: "optional", ph: "@yourname" }) + field("facebook", "Facebook", { hint: "optional" }) + "</div></section>" +
      '<section class="stack"><h2 class="h3">2. Opening hours</h2><div class="form2">' + DAYS.map(function (d) { return field("hours_" + d.toLowerCase(), d, { ph: "e.g. 9–5, or Closed" }); }).join("") + "</div></section>" +
      '<section class="stack"><h2 class="h3">3. Your treatments and prices</h2>' + field("services", "One per line: name, how long, price", { long: true, rows: 8, full: true, ph: "Lash lift & tint, 1 hour, £45\nBrow wax & tint, 30 mins, £20\nInfills, 1 hour 15, £35" }) + '<p class="dim small">Rough is fine. Or upload your price list below and we\'ll type it in.</p></section>' +
      '<section class="stack"><h2 class="h3">4. About you</h2>' + field("about", "A few lines about your business", { long: true, full: true, ph: "What you do, how long you've been doing it, what makes you different" }) + field("about_me", "About you", { long: true, full: true, hint: "for the About me page, optional" }) + "</section>" +
      '<section class="stack"><h2 class="h3">5. Logo and photos</h2><p class="dim small">Your logo, photos of your work and your space, and your price list if you have one. Up to 10MB each.</p>' +
      '<div class="row" style="flex-wrap:wrap;gap:12px"><label class="btn">Upload logo<input type="file" accept="image/*,.pdf" data-up="logo" hidden></label><label class="btn">Upload photos<input type="file" accept="image/*" data-up="photo" multiple hidden></label><label class="btn">Upload price list<input type="file" accept="image/*,.pdf" data-up="prices" hidden></label></div>' +
      '<p class="small" id="sFiles">' + (F.length ? F.length + " file" + (F.length === 1 ? "" : "s") + " uploaded: " + F.map(function (f) { return J.esc(f.name); }).join(", ") : "Nothing uploaded yet.") + "</p></section>" +
      '<section class="stack"><h2 class="h3">6. Your web address</h2><div class="form2">' + field("domain", "Do you have one?", { ph: "e.g. mybusiness.co.uk, or 'no'" }) + field("domain_where", "Where did you buy it?", { hint: "optional", ph: "e.g. IONOS, GoDaddy" }) + "</div></section>" +
      '<section class="stack"><h2 class="h3">7. Anything else?</h2>' + field("colours", "Colours you like", { hint: "optional", ph: "e.g. soft pink and gold" }) + field("sites_like", "Websites you like the look of", { hint: "optional" }) + field("extra", "Anything else we should know", { long: true, full: true }) + "</section>" +
      '<div class="row between"><span class="small dim" id="sSaved">Saves as you type.</span><button class="btn pri big" id="sGo">Send to JE Design</button></div><p class="msg" id="sMsg"></p></form>';
  }
  function collect() { J.$$("[data-k]", box).forEach(function (el) { D[el.dataset.k] = el.value.slice(0, 5000); }); }
  async function save(submit) {
    collect(); var s = J.$("#sSaved"); if (s) s.textContent = "Saving…";
    var r = await J.call("hq-public", { action: "setup_save", token: t, data: D, files: F, submit: !!submit });
    if (s) s.textContent = r.error ? "Couldn't save: " + r.error.message : "Saved " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return r;
  }
  box.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { save(false); }, 1500); });
  box.addEventListener("change", async function (e) {
    var inp = e.target; if (!inp.dataset.up) return;
    var list = Array.prototype.slice.call(inp.files || []), s = J.$("#sFiles"); if (!list.length) return;
    for (var i = 0; i < list.length; i++) {
      var f = list[i]; if (f.size > 10485760) { J.toast(f.name + " is over 10MB"); continue; }
      if (F.length >= 30) { J.toast("That's the maximum number of files"); break; }
      s.textContent = "Uploading " + f.name + "…";
      var path = t + "/" + Date.now() + "-" + f.name.replace(/[^a-z0-9._-]+/gi, "-").slice(-60);
      var r = await J.sb.storage.upload("setup", path, f, f.type);
      if (r.error) { J.toast("Couldn't upload " + f.name); continue; }
      F.push({ path: path, kind: inp.dataset.up, name: f.name });
    }
    inp.value = ""; s.textContent = F.length + " file" + (F.length === 1 ? "" : "s") + " uploaded: " + F.map(function (f) { return f.name; }).join(", ");
    save(false);
  });
  box.addEventListener("submit", async function (e) {
    e.preventDefault(); var b = J.$("#sGo"); b.disabled = true; b.textContent = "Sending…";
    var r = await save(true); b.disabled = false; b.textContent = "Send to JE Design";
    if (r.error) { J.$("#sMsg").className = "msg err"; J.$("#sMsg").textContent = r.error.message; return; }
    box.innerHTML = '<span class="pill ok">Sent</span><h2 class="h2" style="font-size:32px;margin-top:14px">Thank you!</h2><p class="lead">We\'ve got everything. We\'ll be in touch when your site\'s ready to look at.</p><p class="dim small">Need to change something? Use the same link and send it again.</p>';
  });
  async function load() {
    if (!J.sb || !/^[0-9a-f-]{36}$/.test(t)) { box.innerHTML = '<p class="mute">This link doesn\'t look right. Please use the link from our email.</p>'; return; }
    var r = await J.sb.rpc("setup_info", { t: t }), info = r.data;
    if (!info) { box.innerHTML = '<p class="mute">This link has expired or doesn\'t look right. Please get in touch.</p>'; return; }
    D = info.data || {}; F = info.files || [];
    if (!D.business_name) D.business_name = info.business || ""; if (!D.email) D.email = info.email || ""; if (!D.phone) D.phone = info.phone || ""; if (!D.domain && info.domain) D.domain = info.domain;
    render(info);
  }
  load();
})();
