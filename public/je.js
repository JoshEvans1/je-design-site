// JE Design — shared site code (header, footer, animations, database client)
// Friendlier message when the internet drops mid-request (instead of "TypeError: Failed to fetch")
(function () { if (!window.fetch || window.fetch.__nice) return; var f = window.fetch; var n = function () { return f.apply(this, arguments).catch(function (e) { if (e && e.name === "AbortError") throw e; var er = new Error("Couldn't connect. Check your internet and try again."); er.name = ""; throw er; }); }; n.__nice = true; window.fetch = n; })();
window.JE = (function () {
  var C = window.JE_CONFIG || {};
  var ready = !!(C.URL && C.KEY && !/YOUR-/.test(C.URL + C.KEY));
  function makeClient(URL, KEY) {
    var SKEY = "je-session";
    function loadSession() { try { return JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) { return null; } }
    function saveSession(s) { try { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); } catch (e) {} }
    async function readJson(r) { var t = await r.text(); if (!t) return null; try { return JSON.parse(t); } catch (e) { return { message: t }; } }
    async function freshSession() {
      var s = loadSession();
      if (!s) return null;
      if (s.expires_at && s.expires_at * 1000 - Date.now() > 60000) return s;
      try {
        var r = await fetch(URL + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
        if (!r.ok) { saveSession(null); return null; }
        var n = await r.json();
        if (!n.expires_at) n.expires_at = Math.floor(Date.now() / 1000) + (n.expires_in || 3600);
        saveSession(n); return n;
      } catch (e) { return s; }
    }
    async function headers(extra) {
      var h = { apikey: KEY, "Content-Type": "application/json" };
      var s = await freshSession();
      if (s && s.access_token) h.Authorization = "Bearer " + s.access_token;
      if (extra) for (var k in extra) h[k] = extra[k];
      return h;
    }
    function Query(table) { this.t = table; this.method = "GET"; this.filters = []; this.orders = []; this.cols = null; this.body = null; this.one = false; this.ret = false; }
    Query.prototype.select = function (cols) { this.cols = cols || "*"; if (this.method !== "GET") this.ret = true; return this; };
    Query.prototype.eq = function (col, v) { this.filters.push(encodeURIComponent(col) + "=eq." + encodeURIComponent(v)); return this; };
    Query.prototype.ilike = function (col, pattern) { this.filters.push(encodeURIComponent(col) + "=ilike." + encodeURIComponent(pattern)); return this; };
    Query.prototype["in"] = function (col, list) { this.filters.push(encodeURIComponent(col) + "=in.(" + list.map(function (v) { return encodeURIComponent('"' + String(v).replace(/"/g, "") + '"'); }).join(",") + ")"); return this; };
    Query.prototype.limit = function (n) { this.filters.push("limit=" + (+n || 0)); return this; };
    Query.prototype.order = function (col) { this.orders.push(col); return this; };
    Query.prototype.single = function () { this.one = true; return this; };
    Query.prototype.insert = function (row) { this.method = "POST"; this.body = row; return this; };
    Query.prototype.update = function (row) { this.method = "PATCH"; this.body = row; return this; };
    Query.prototype["delete"] = function () { this.method = "DELETE"; return this; };
    Query.prototype.run = async function () {
      var q = this.filters.slice();
      if (this.cols && (this.method === "GET" || this.ret)) q.push("select=" + encodeURIComponent(this.cols));
      if (this.orders.length) q.push("order=" + this.orders.map(encodeURIComponent).join(","));
      var extra = {};
      if (this.one) extra.Accept = "application/vnd.pgrst.object+json";
      if (this.method !== "GET") extra.Prefer = this.ret ? "return=representation" : "return=minimal";
      try {
        var r = await fetch(URL + "/rest/v1/" + this.t + (q.length ? "?" + q.join("&") : ""), { method: this.method, headers: await headers(extra), body: this.body ? JSON.stringify(this.body) : undefined });
        var j = await readJson(r);
        return r.ok ? { data: j, error: null } : { data: null, error: j || { message: "Request failed" } };
      } catch (e) { return { data: null, error: { message: String(e) } }; }
    };
    Query.prototype.then = function (a, b) { return this.run().then(a, b); };
    return {
      from: function (t) { return new Query(t); },
      rpc: async function (fn, args) {
        try {
          var r = await fetch(URL + "/rest/v1/rpc/" + fn, { method: "POST", headers: await headers(), body: JSON.stringify(args || {}) });
          var j = await readJson(r);
          return r.ok ? { data: j, error: null } : { data: null, error: j };
        } catch (e) { return { data: null, error: { message: String(e) } }; }
      },
      functions: {
        invoke: async function (fn, opts) {
          try {
            var r = await fetch(URL + "/functions/v1/" + fn, { method: "POST", headers: await headers(), body: JSON.stringify((opts && opts.body) || {}) });
            if (!r.ok) return { data: null, error: { context: r } };
            return { data: await readJson(r), error: null };
          } catch (e) { return { data: null, error: { message: String(e) } }; }
        },
      },
      auth: {
        getSession: async function () { return { data: { session: await freshSession() } }; },
        signInWithPassword: async function (creds) {
          try {
            var r = await fetch(URL + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email: creds.email, password: creds.password }) });
            var j = await readJson(r);
            if (!r.ok) return { data: null, error: j || { message: "Sign in failed" } };
            if (!j.expires_at) j.expires_at = Math.floor(Date.now() / 1000) + (j.expires_in || 3600);
            saveSession(j); return { data: { session: j }, error: null };
          } catch (e) { return { data: null, error: { message: String(e) } }; }
        },
        signOut: async function () {
          var s = loadSession(); saveSession(null);
          if (s && s.access_token) { try { await fetch(URL + "/auth/v1/logout", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + s.access_token } }); } catch (e) {} }
          return { error: null };
        },
        updateUser: async function (attrs) {
          try {
            var r = await fetch(URL + "/auth/v1/user", { method: "PUT", headers: await headers(), body: JSON.stringify(attrs || {}) });
            var j = await readJson(r);
            return r.ok ? { data: j, error: null } : { data: null, error: j || { message: "Update failed" } };
          } catch (e) { return { data: null, error: { message: String(e) } }; }
        },
      },
      storage: {
        upload: async function (bucket, path, body, type) {
          try {
            var h = await headers({ "Content-Type": type || "application/octet-stream" });
            var r = await fetch(URL + "/storage/v1/object/" + bucket + "/" + path, { method: "POST", headers: h, body: body });
            var j = await readJson(r);
            return r.ok ? { data: { path: path }, error: null } : { data: null, error: j || { message: "Upload failed" } };
          } catch (e) { return { data: null, error: { message: String(e) } }; }
        },
        sign: async function (bucket, path, secs) {
          try {
            var r = await fetch(URL + "/storage/v1/object/sign/" + bucket + "/" + path, { method: "POST", headers: await headers(), body: JSON.stringify({ expiresIn: secs || 3600 }) });
            var j = await readJson(r);
            return r.ok && j && (j.signedURL || j.signedUrl) ? URL + "/storage/v1" + (j.signedURL || j.signedUrl) : null;
          } catch (e) { return null; }
        },
        publicUrl: function (bucket, path) { return URL + "/storage/v1/object/public/" + bucket + "/" + path; },
      },
    };
  }
  var sb = ready ? makeClient(C.URL, C.KEY) : null;

  // ---------- helpers ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(p, keepPence) { p = +p || 0; var v = p / 100; return "£" + (keepPence || p % 100 ? v.toFixed(2) : v.toFixed(0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function day(d, opts) { if (!d) return "–"; var x = new Date(String(d).length === 10 ? d + "T12:00:00" : d); return x.toLocaleDateString("en-GB", opts || { day: "numeric", month: "short", year: "numeric" }); }
  function time(d) { return new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }); }
  function toast(t) { var el = $(".toast"); if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); } el.textContent = t; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove("on"); }, 2600); }
  async function call(fn, body) {
    if (!sb) return { error: { message: "Not connected yet" } };
    var r = await sb.functions.invoke(fn, { body: body });
    if (r.error && r.error.context) { try { var j = await r.error.context.json(); return { error: { message: j.error || "Something went wrong" } }; } catch (e) { return { error: { message: "Something went wrong" } }; } }
    if (r.data && r.data.error) return { error: { message: r.data.error } };
    return r;
  }

  // ---------- accent colour (changeable from the dashboard) ----------
  function setAccent(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return;
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    document.documentElement.style.setProperty("--ac", hex);
    document.documentElement.style.setProperty("--ac-ink", lum > 0.5 ? "#07080c" : "#ffffff");
  }
  var style = {}; try { style = JSON.parse(localStorage.getItem("je-style") || "{}"); } catch (e) {}
  setAccent(style.accent);
  if (sb) sb.rpc("public_style").then(function (r) { if (r.data) { style = r.data; try { localStorage.setItem("je-style", JSON.stringify(style)); } catch (e) {} setAccent(style.accent); var cn = $("#coNum"); if (cn) cn.textContent = legal(); contacts(); } });

  // ---------- header + footer ----------
  var LG_B = '<span class="plg">JE<i style="color:#14b8a6">.</i> Booked</span>', LIVE = ' <em class="live" title="Live now"><span></span>Live</em>', LG_G = '<span class="plg">JE<i style="color:#f59e0b">.</i> Graft</span>';
  var NAV = [["index.html#what", "Products", [["https://booked.je-design.co.uk", LG_B + LIVE, "Booking websites for salons, barbers & beauty", "prod"], ["index.html#demos", "Try a live demo", "Salon, barber and nails", "sub"], ["https://booked.je-design.co.uk/compare.html", "Compare with Fresha & Booksy", "See how we stack up on price", "sub"], ["https://graft.je-design.co.uk", LG_G + ' <em class="soon">Coming soon</em>', "The app for trades – coming soon", "prod"]]], ["websites.html", "Websites & apps"], ["pricing.html", "Pricing", [["pricing.html", "Websites & apps prices", "Fixed prices, from \u00a3895", "prod"], ["https://booked.je-design.co.uk/pricing.html", LG_B + " prices", "Booking websites, from \u00a329 a month", "prod"]]], ["work.html", "Our work"], ["contact.html", "Contact"]];
  function here() { var p = location.pathname.split("/").pop() || "index.html"; return p.indexOf(".") < 0 ? p + ".html" : p; }
  // ---- Currency menu: prices are set in GBP; other currencies are a guide, and overseas clients are quoted and invoiced in their own currency ----
  var FX = { GBP: { f: "🇬🇧", n: "Pound", s: "£", r: 1 }, EUR: { f: "🇪🇺", n: "Euro", s: "€", r: 1.17 }, USD: { f: "🇺🇸", n: "US dollar", s: "$", r: 1.27 }, AUD: { f: "🇦🇺", n: "Australian dollar", s: "A$", r: 1.93 }, CAD: { f: "🇨🇦", n: "Canadian dollar", s: "C$", r: 1.74 } };
  function fxLbl(k) { return "<span>" + FX[k].f + '</span><span class="fx-c">' + k + "</span>"; }
  // Only website & app prices convert: JE Booked is UK-only for now, so its prices stay in pounds
  var FXP = /^(websites|quote)\.html$/;
  function fxGuess() { var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {} if (/^Australia\//.test(z)) return "AUD"; if (/^America\/(Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Whitehorse|Yellowknife|Iqaluit)/.test(z)) return "CAD"; if (/^(America|Pacific\/Honolulu)/.test(z)) return "USD"; if (/^Europe\//.test(z) && !/^Europe\/(London|Belfast|Guernsey|Jersey|Isle_of_Man|Gibraltar)$/.test(z)) return "EUR"; return "GBP"; }
  function fxCur() { var c = null; try { c = localStorage.getItem("je-cur"); } catch (e) {} c = c || fxGuess(); return FX[c] ? c : "GBP"; }
  function fxRates() {
    var cached = null; try { cached = JSON.parse(localStorage.getItem("je-fx") || "null"); } catch (e) {}
    if (cached && cached.at > Date.now() - 864e5) { Object.keys(cached.r).forEach(function (k) { if (FX[k]) FX[k].r = cached.r[k]; }); return Promise.resolve(); }
    return fetch("https://api.frankfurter.app/latest?from=GBP&to=EUR,USD,AUD,CAD").then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.rates) return; Object.keys(j.rates).forEach(function (k) { if (FX[k]) FX[k].r = j.rates[k]; });
      try { localStorage.setItem("je-fx", JSON.stringify({ at: Date.now(), r: j.rates })); } catch (e) {}
    }).catch(function () {});
  }
  function fxSync() { var c = fxCur(); $$(".fxrow [data-fx]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.fx === c)); }); }
  // Swap every "£123" on the page for the chosen currency (and back again for GBP)
  function fx() {
    if (document.body.classList.contains("appbody") || !FXP.test(here())) return;
    var c = FX[fxCur()], main = $("main"); if (!main) return;
    var w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      if (t.parentNode && t.parentNode.closest && t.parentNode.closest("script,style,textarea,input,.no-fx")) return;
      if (t.__gbp == null) { if (!/£\s?\d/.test(t.nodeValue)) return; t.__gbp = t.nodeValue; }
      t.nodeValue = c.r === 1 ? t.__gbp : t.__gbp.replace(/£\s?(\d[\d,]*(?:\.\d{1,2})?)/g, function (m, v) { var x = parseFloat(v.replace(/,/g, "")) * c.r; return "≈" + c.s + (x >= 100 ? Math.round(x).toLocaleString("en-GB") : (Math.round(x * 100) / 100).toFixed(x % 1 ? 2 : 0)); });
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".fx-b"), m = $(".fx-m");
    if (b) { var o = m.hidden; m.hidden = !o; b.setAttribute("aria-expanded", o); return; }
    var it = e.target.closest("[data-fx]");
    if (it) { try { localStorage.setItem("je-cur", it.dataset.fx); } catch (x) {} var fb = $(".fx-b"); if (fb) fb.innerHTML = fxLbl(it.dataset.fx); if (m) m.hidden = true; fxSync(); fxRates().then(fx); return; }
    if (m && !m.hidden && !e.target.closest(".fx")) m.hidden = true;
  });
  // Tablets and touch screens have no hover: the first tap opens a dropdown, the second follows the link
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".nav .mdd>a"); var open = document.querySelectorAll(".nav .mdd.open");
    if (!a) { if (!(e.target.closest && e.target.closest(".mdd-m"))) Array.prototype.forEach.call(open, function (d) { d.classList.remove("open"); }); return; }
    var menu = document.getElementById("menu"); if (menu && menu.classList.contains("open")) return; // phone menu: links show in full already
    if (!window.matchMedia || !matchMedia("(hover: none)").matches) return;
    var d = a.parentNode; if (d.classList.contains("open")) return;
    e.preventDefault(); Array.prototype.forEach.call(open, function (x) { x.classList.remove("open"); }); d.classList.add("open");
  });
  function header() {
    var h = $("header[data-je]"); if (!h) return;
    var cur = here();
    h.className = "nav";
    h.innerHTML = '<div class="wrap"><a href="index.html" class="logo" aria-label="JE Design home"><svg class="mk" viewBox="0 0 2946 1490" aria-hidden="true"><path fill="currentColor" d="M586 1510C931 1510 1124 1335 1124 1022V0H726V1030C726 1142 676 1196 586 1196C495 1196 444 1142 444 1032V931H40V1024C40 1336 236 1510 586 1510ZM1234 1490H2304V1164H1638V896H2252V578H1638V326H2308V0H1234Z"/><rect x="2536" y="1080" width="410" height="410" fill="var(--ac)"/></svg><span class="lw">Design</span></a>' +
      '<nav class="menu" id="menu" aria-label="Main">' + NAV.map(function (n) {
        if (!n[2]) return '<a href="' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : "") + ">" + n[1] + "</a>";
        var on = n[2].some(function (x) { return x[0] === cur; });
        return '<div class="mdd"><a href="' + n[0] + '"' + (on ? ' aria-current="page"' : "") + ' aria-haspopup="true">' + n[1] + '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></a><div class="mdd-m">' + n[2].map(function (x) { var c = (x[3] || "") + (cur === x[0] ? " on" : ""); return '<a href="' + x[0] + '"' + (c.trim() ? ' class="' + c.trim() + '"' : "") + "><b>" + x[1] + "</b><small>" + x[2] + "</small></a>"; }).join("") + "</div></div>";
      }).join("") + '<a href="login.html" class="m-only m-login">Log in to your account</a></nav>' +
      '<div class="acts">' + (document.body.classList.contains("appbody") || !FXP.test(cur) ? "" : '<div class="fx"><button type="button" class="btn sm fx-b" aria-haspopup="true" aria-expanded="false" aria-label="Show prices in another currency">' + fxLbl(fxCur()) + '</button><div class="fx-m" hidden role="menu">' + Object.keys(FX).map(function (k) { return '<button type="button" role="menuitem" data-fx="' + k + '">' + FX[k].f + " " + k + " <small>" + FX[k].n + "</small></button>"; }).join("") + '<p>Other currencies are a guide at today\'s rate. Outside the UK? We\'ll quote and invoice you in your own currency.</p></div></div>') + '<a href="login.html" class="btn sm hide-m">Log in</a><a href="call.html" class="btn sm pri">Book a call</a>' +
      '<button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span></button></div></div>';
    var bg = $(".burger", h), menu = $("#menu");
    bg.onclick = function () { var o = menu.classList.toggle("open"); bg.setAttribute("aria-expanded", o); };
    var tick = 0, onScroll = function () { if (tick) return; tick = requestAnimationFrame(function () { tick = 0; h.classList.toggle("solid", window.scrollY > 10 || menu.classList.contains("open")); }); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }
  function footer() {
    var f = $("footer[data-je]"); if (!f) return;
    f.className = "foot";
    f.innerHTML = '<div class="wrap">' +
      '<div><a href="index.html" class="logo" style="margin-bottom:12px"><svg class="mk" viewBox="0 0 2946 1490" aria-hidden="true"><path fill="currentColor" d="M586 1510C931 1510 1124 1335 1124 1022V0H726V1030C726 1142 676 1196 586 1196C495 1196 444 1142 444 1032V931H40V1024C40 1336 236 1510 586 1510ZM1234 1490H2304V1164H1638V896H2252V578H1638V326H2308V0H1234Z"/><rect x="2536" y="1080" width="410" height="410" fill="var(--ac)"/></svg><span class="lw">Design</span></a><p class="dim small" style="max-width:260px">Booking websites, business websites and apps, built and looked after in South Wales, UK, for businesses in the UK and around the world.</p><span id="footContact" class="fcont"></span><span class="fsoc" data-social hidden></span></div>' +
      '<div><h4>Products</h4><a href="https://booked.je-design.co.uk">JE Booked – booking websites</a><a href="https://graft.je-design.co.uk">JE Graft – coming soon</a><a href="index.html#demos">Try a live demo</a><a href="websites.html">Websites &amp; apps</a><a href="websites.html#builds">What we can build</a><a href="pricing.html">Websites &amp; apps prices</a><a href="https://booked.je-design.co.uk/pricing.html">JE Booked prices</a></div>' +
      '<div><h4>Company</h4><a href="about.html">About us</a><a href="work.html">Our work</a><a href="faq.html">FAQ</a><a href="contact.html">Contact us</a></div>' +
      '<div><h4>Get started</h4><a href="https://booked.je-design.co.uk/trial.html">JE Booked free trial</a><a href="brief.html">Start your brief</a><a href="call.html">Book a free call</a><a href="https://booked.je-design.co.uk/compare.html">Compare JE Booked</a><a href="login.html">Log in or create an account</a></div>' +
      '<div class="legal"><span id="coNum">' + esc(legal()) + '</span><span style="display:flex;gap:20px"><a href="privacy.html" style="display:inline;padding:0">Privacy</a><a href="terms.html" style="display:inline;padding:0">Terms</a></span></div></div>';
  }
  // Your public email, phone and WhatsApp (HQ → Settings → Your contact details)
  // WhatsApp: a WhatsApp Business short link (wa.me/message/…, no number on show) or a number
  function waLink(n) { n = String(n || "").trim(); if (/^https:\/\/(wa\.me|api\.whatsapp\.com|whatsapp\.com)\//i.test(n)) return n; var d = n.replace(/\D/g, ""); if (d.charAt(0) === "0") d = "44" + d.slice(1); return d.length > 9 ? "https://wa.me/" + d : ""; }
  window.JE_waLink = waLink;
  function contacts() {
    var s = style || {}, html = (s.contact_email ? '<a href="mailto:' + esc(s.contact_email) + '">' + esc(s.contact_email) + "</a>" : "") + (s.contact_phone ? '<a href="tel:' + esc(String(s.contact_phone).replace(/\s/g, "")) + '">' + esc(s.contact_phone) + "</a>" : "") + (waLink(s.whatsapp) ? '<a href="' + waLink(s.whatsapp) + '" target="_blank" rel="noopener">WhatsApp us</a>' : "");
    $$("#footContact").forEach(function (el) { el.innerHTML = html; });
    // Social media icons: footer, and the contact page
    var SI = { instagram: ['Instagram', '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>'], facebook: ['Facebook', '<path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>'], linkedin: ['LinkedIn', '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 10.5V17M7.5 7.2v.1M11 17v-6.5M11 13.5c0-2 1.3-3 2.8-3s2.7 1 2.7 3V17"/>'], tiktok: ['TikTok', '<path d="M14 3v11.5a3.5 3.5 0 11-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/>'] };
    var so = s.social || {}, soc = Object.keys(SI).filter(function (k) { return /^https:\/\//.test(so[k] || ""); }).map(function (k) { return '<a href="' + esc(so[k]) + '" target="_blank" rel="noopener me" aria-label="JE Design on ' + SI[k][0] + '" title="' + SI[k][0] + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SI[k][1] + "</svg></a>"; }).join("");
    $$("[data-social]").forEach(function (el) { el.innerHTML = soc; el.hidden = !soc; });
    $$("[data-contacts]").forEach(function (el) { el.innerHTML = html; el.hidden = !html; var h = el.previousElementSibling; if (h && h.classList.contains("ct-sub")) h.hidden = !html; });
  }
  // Show / hide password, on every password box
  function eyes(root) {
    $$('input[type="password"]:not([data-eye])', root || document).forEach(function (i) {
      i.setAttribute("data-eye", "1");
      var w = document.createElement("span"); w.className = "pw-wrap"; i.parentNode.insertBefore(w, i); w.appendChild(i);
      var b = document.createElement("button"); b.type = "button"; b.className = "pw-eye"; b.setAttribute("aria-label", "Show password"); b.innerHTML = EYE;
      b.onclick = function () { var show = i.type === "password"; i.type = show ? "text" : "password"; b.setAttribute("aria-label", show ? "Hide password" : "Show password"); b.innerHTML = show ? EYE_OFF : EYE; };
      w.appendChild(b);
    });
  }
  var EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.9 10.9 0 0112 5c6.4 0 10 7 10 7a17.6 17.6 0 01-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a10 10 0 005.4-1.6"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/></svg>';
  if (window.MutationObserver) new MutationObserver(function () { eyes(); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", function () { eyes(); contacts(); }); // no "Powered by" pill on our own site: the logo is already on every page
  // "Powered by JE Design" pill on every page (same as on customers' sites)
  function powered() {
    if (document.getElementById("jePowered") || /hq(\.html)?$/.test(location.pathname)) return; // not needed inside HQ itself
    var a = document.createElement("a"); a.id = "jePowered"; a.href = "index.html"; a.innerHTML = "Powered by <b>JE<i>.</i> Design</b>";
    document.body.appendChild(a); // always bottom right
    // Phones: shrink to a small "JE." chip so it never covers buttons or form boxes,
    // grow back to the full pill at the very bottom of the page, and hide while typing
    a.innerHTML = '<span class="jp-l">Powered by </span><b>JE<i>.</i><span class="jp-l"> Design</span></b>';
    var ft = 0; function fit() { var f = document.querySelector("footer.foot"), end = !!f && f.getBoundingClientRect().top < window.innerHeight - 40; a.classList.toggle("away", end); }
    window.addEventListener("scroll", function () { if (!ft) ft = requestAnimationFrame(function () { ft = 0; fit(); }); }, { passive: true }); window.addEventListener("resize", fit); fit();
    document.addEventListener("focusin", function (e) { if (e.target.matches("input,textarea,select")) a.classList.add("typing"); });
    document.addEventListener("focusout", function () { a.classList.remove("typing"); });
  }
  // Tabs: [data-tabs] with role=tab buttons and panels
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-tabs] [role=tab]"); if (!b) return;
    var box = b.closest("[data-tabs]");
    $$("[role=tab]", box).forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
    $$("[role=tabpanel]", box).forEach(function (p) { p.hidden = p.id !== b.getAttribute("aria-controls"); });
  });
  // Legal line required on a trading name's website, emails and paperwork
  function legal() {
    var s = style || {}, tn = s.trading_name || "JE Design", y = "© " + new Date().getFullYear() + " ";
    // Only claim to be a company once there's a company number in HQ settings
    if (!s.company_number) return y + tn + ". Based in South Wales, UK.";
    var co = s.business && !/^JE Design/i.test(s.business) ? s.business : "JE Group Ltd";
    return y + tn + " is a trading name of " + co + ", registered in " + (s.registered_in || "England and Wales") + ", company no. " + s.company_number + (s.registered_office ? ". Registered office: " + s.registered_office : "") + ".";
  }
  function reveals() {
    var els = $$(".reveal"); if (!els.length) return;
    if (!("IntersectionObserver" in window)) return;
    document.documentElement.className += " rv";
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (e, i) { e.style.transitionDelay = (e.dataset.d || 0) + "ms"; io.observe(e); });
  }
  function boot() { try { header(); } catch (e) {} try { footer(); } catch (e) {} try { reveals(); } catch (e) {} fxSync(); if (fxCur() !== "GBP" && FXP.test(here())) fxRates().then(fx); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  // Email or mobile: a mobile is checked with the password on the server, which only then gives back the account's email
  async function loginEmail(who, pw) {
    who = String(who || "").trim(); if (who.indexOf("@") >= 0) return { email: who };
    if (who.replace(/\D/g, "").length < 10) return { error: "Check your email or mobile number." };
    var r = await sb.rpc("login_email", { who: who, pw: pw });
    if (r.error) return { error: (r.error && r.error.message) || "Couldn't log in. Please try again." };
    return r.data ? { email: r.data } : { error: "That mobile number and password don't match." };
  }
  function isWho(v) { v = String(v || "").trim(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || (v.indexOf("@") < 0 && v.replace(/\D/g, "").length >= 10); }
  // Setup fee discount for a plan and payment term. Solo/Team: 25% off on a 12-month contract, 50% off paid yearly.
  // Max always gets more: 50% off monthly, 75% off on a 12-month contract, free when paid yearly. HQ settings can change any of these.
  function setupPct(plan, term, st) {
    st = st || style || {}; var n = function (k, d) { return st[k] != null ? +st[k] : d; };
    if (plan === "pro") return term === "contract12" ? n("setup_disc_pro_contract_pct", 75) : term === "prepaid" ? n("setup_disc_pro_annual_pct", 100) : n("setup_disc_pro_pct", 50);
    return term === "contract12" ? n("setup_disc_contract_pct", 25) : term === "prepaid" ? n("setup_disc_annual_pct", 50) : 0;
  }
  function setupFee(plan, term, st) { st = st || style || {}; var full = st.setup_fee_pence != null ? +st.setup_fee_pence : 14900; return Math.round(full * (100 - setupPct(plan, term, st)) / 100); }
  return { setupPct: setupPct, setupFee: setupFee, loginEmail: loginEmail, isWho: isWho, fx: fx, legal: legal, sb: sb, ready: ready, $: $, $$: $$, esc: esc, money: money, day: day, time: time, toast: toast, call: call, setAccent: setAccent, style: function () { return style; } };
})();
