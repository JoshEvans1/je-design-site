// JE Design HQ dashboard
(function () {
  var J = window.JE, sb = J.sb, $ = J.$, $$ = J.$$, esc = J.esc, money = J.money, day = J.day;
  var ME = null, view = $("#hView"), D = {}, seg = { customers: "all", avail: "hours", calls: "diary", briefs: "new", quotes: "open" };
  var ROLE = { owner: "Owner", admin: "Admin", sales: "Sales", support: "Support" };
  var CAT = { paying: "Paying", free: "Free", prospect: "Prospect" };
  var STATUS = { lead: "Lead", setup: "Setting up", live: "Live", paused: "Paused", cancelled: "Cancelled" };
  var TERM = { monthly: "Monthly", contract12: "12-month contract", prepaid: "12 months upfront" };
  var PROD = { booking: "Booking system", website: "Websites", custom: "Custom work" };
  var PAY = { paid: ["ok", "Paid"], due: ["warn", "Due"], overdue: ["bad", "Overdue"], failed: ["bad", "Failed"], none: ["", "No billing"] };
  // Every switch on a customer's booking site, grouped the way an owner thinks about them. [key, name, what it does, off unless set]
  var FGROUPS = [
    ["Website", [["page_gallery", "Gallery page", "Photos of their work"], ["page_about", "About page", "Their story and team"], ["page_services", "Services page", "Treatments and prices"], ["home_reviews", "Reviews on the home page", "Star ratings from clients"], ["colours", "Owner can change colours", "Pick a colour theme in their Settings"]]],
    ["Diary & team", [["tab_clients", "Clients tab", "Client records and history"], ["tab_reviews", "Reviews tab", "Read and hide reviews"], ["tab_services", "Services tab", "Owner edits treatments and prices"], ["staff_accounts", "Staff logins", "Each team member gets their own login"], ["phone_calendar", "Phone calendar sync", "Bookings show in their phone's calendar"], ["app", "Home-screen app", "Diary and website install like an app"], ["staff_pay", "Team pay", "Commission, wages, tips and chair rent"], ["insights", "Owner insights", "Busiest times, top treatments and ideas"]]],
    ["Getting paid", [["take_payments", "QR code and text link payments", "Clients pay on their phone, with tips"], ["payments", "Card machine and deposits", "Stripe card reader, deposits and payment requests"], ["noshow", "No-show protection", "Saved card, with a fee if they don't turn up"], ["vouchers", "Gift vouchers", "Sell and use gift vouchers"], ["packages", "Packages", "Courses of treatments"], ["shop", "Shop", "Sell products, collected in the salon"]]],
    ["Bringing clients back", [["texts", "Text messages", "Confirmations and reminders by text"], ["rebooking", "Rebook reminders", "A nudge when they're due back"], ["waitlist", "Waiting list", "Clients join a list when a day is full"], ["offers", "Offers", "Gap offers and offers to clients"], ["loyalty", "Stamp card", "Money off every few visits"], ["refer", "Refer a friend", "Both get money off"]]],
    ["Clients", [["forms", "Consultation forms", "Forms and patch tests before their visit"], ["photos", "Photos when booking", "Clients add a photo when they book"]]],
    ["Add-ons", [["reports", "Accountant reports", "Included in every plan"], ["no_badge", "Hide the footer credit", "Free", 1]]]
  ];
  var FEATS = []; FGROUPS.forEach(function (g) { g[1].forEach(function (x) { FEATS.push(x); }); });
  function featOn(fe, x) { return x[3] ? fe[x[0]] === true : fe[x[0]] !== false; }

  function admin() { return ME && (ME.role === "owner" || ME.role === "admin"); }
  function seller() { return admin() || (ME && ME.role === "sales"); }
  function poss(n) { n = String(n || ""); return /s$/i.test(n) ? n + "\u2019" : n + "\u2019s"; }
  function pill(cls, t) { return '<span class="pill ' + (cls || "") + '">' + esc(t) + "</span>"; }
  function payPill(c) { if (c.category === "free") return pill("ac", "Free"); if (c.category === "prospect") return pill("", "Prospect"); var p = PAY[c.payment_status] || PAY.none; return pill(p[0], p[1]); }
  function unpaid(c) { return c.category === "paying" && ["due", "overdue", "failed"].indexOf(c.payment_status) >= 0; }
  function pounds(p) { return ((+p || 0) / 100).toFixed(2); }
  function pence(v) { return Math.round(parseFloat(String(v).replace(/[^0-9.]/g, "")) * 100) || 0; }
  function when(t) { return new Date(t).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }); }
  function kv(pairs) { return '<div class="kv">' + pairs.map(function (p) { return "<div><span>" + p[0] + "</span><b>" + p[1] + "</b></div>"; }).join("") + "</div>"; }
  // Fuller client record, in tidy fold-out groups (saved with the Edit form)
  var XF = [
    ["Legal & billing", "For proper invoices and contracts", [["biz_type", "Business type", "sel", { "": "Not set", sole_trader: "Sole trader", ltd: "Limited company", partnership: "Partnership", other: "Other" }], ["company_number", "Company number"], ["vat_number", "VAT number"], ["accounts_email", "Accounts email", "email"], ["billing_address", "Billing address", "area"]]],
    ["Data protection", "Proof they agreed. You hold their clients' data, so keep this up to date", [["terms_accepted_at", "Accepted our terms on", "date"], ["terms_version", "Terms version"], ["dpa_accepted_at", "Agreed data processing on", "date"], ["marketing_ok", "Happy to get news and offers from us", "chk"]]],
    ["Website & domain", "We buy and own domains by default. Mark it if they already had their own", [["domain_owner", "Domain owned by", "sel", { je: "JE Design (us)", client: "The client" }], ["domain_registrar", "Registered with", "", "e.g. Cloudflare, 123-reg"], ["domain_renews", "Domain renews", "date"], ["google_business", "Google Business link"], ["instagram", "Instagram", "", "@theirbusiness"], ["facebook", "Facebook"]]],
    ["Sales", "Where they came from and what they used before", [["industry", "Industry", "", "e.g. Hair salon, Barber, Nails"], ["team_size", "Team size", "sel", { "": "Not set", "1": "Just them", "2-3": "2–3", "4-6": "4–6", "7+": "7 or more" }], ["source", "How they found us", "sel", { "": "Not set", google: "Google search", social: "Instagram / Facebook", referral: "Recommended", walkin: "Met in person", ad: "Advert", other: "Other" }], ["referred_by", "Referred by"], ["previous_system", "What they used before", "", "e.g. Fresha, Booksy, paper diary"]]]
  ];
  // Who's taking a call. Owners, admins and team leaders hand them out; until then the client is told "someone from our team"
  var SOCIAL = [["instagram", "Instagram", "https://instagram.com/jedesign"], ["facebook", "Facebook", "https://facebook.com/jedesign"], ["linkedin", "LinkedIn", "https://linkedin.com/company/je-design"], ["tiktok", "TikTok", "https://tiktok.com/@jedesign"]];
  function canAssign() { var m = (D.staff || []).filter(function (x) { return ME && x.user_id === ME.user_id; })[0]; return admin() || !!(m && m.lead && m.active); }
  function callers() { return (D.staff || []).filter(function (x) { return x.active && x.takes_calls !== false; }); }
  function lonMins(t) { var p = new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/London" }).split(":"); return +p[0] * 60 + +p[1]; }
  function lonDate(t) { return new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/London" }); }
  function isoDow(dstr) { var d = new Date(dstr + "T12:00:00Z").getUTCDay(); return d === 0 ? 7 : d; }
  // Is this person free for this call? (working then, not off, not on another call)
  function freeFor(u, c) {
    var dd = lonDate(c.starts_at), a = lonMins(c.starts_at), b = lonMins(c.ends_at), s0 = +new Date(c.starts_at), e0 = +new Date(c.ends_at);
    var works = (D.hours || []).some(function (h) { return h.user_id === u && h.weekday === isoDow(dd) && h.start_min <= a && h.end_min >= b; });
    var off = (D.blocks || []).some(function (k) { return (!k.user_id || k.user_id === u) && +new Date(k.starts_at) < e0 && +new Date(k.ends_at) > s0; });
    var busy = D.calls.some(function (x) { return x.id !== c.id && x.status === "booked" && x.host_id === u && +new Date(x.starts_at) < e0 && +new Date(x.ends_at) > s0; });
    return busy ? "busy" : off ? "off" : works ? "free" : "out";
  }
  function hostPick(c) {
    var team = callers(), h = (D.staff || []).filter(function (x) { return x.user_id === c.host_id; })[0];
    if (!canAssign() || !team.length || c.status !== "booked") return h ? esc(h.name) + (h.title ? ' <span class="dim">· ' + esc(h.title) + "</span>" : "") : '<span class="dim">Not assigned yet</span>';
    var L = { free: "free", busy: "on another call", off: "off", out: "not working then" };
    return '<select class="inp" data-host="' + c.id + '" style="width:100%;min-width:210px;max-width:280px;min-height:38px"><option value="">Not assigned yet</option>' + team.map(function (x) { var f = x.user_id === c.host_id ? "free" : freeFor(x.user_id, c); return '<option value="' + x.user_id + '"' + (x.user_id === c.host_id ? " selected" : "") + (f === "busy" ? " disabled" : "") + ">" + esc(x.name || x.email) + (x.user_id === c.host_id ? "" : " (" + L[f] + ")") + "</option>"; }).join("") + "</select>";
  }
  function moreFields(c) {
    return '<div class="xf">' + XF.map(function (g) {
      var filled = g[2].filter(function (f) { var v = c[f[0]]; return f[2] === "chk" ? v : v && String(v) !== "" && !(f[0] === "domain_owner"); }).length;
      return '<details class="xfg"><summary><b>' + g[0] + '</b><small class="dim">' + g[1] + '</small><span class="pill">' + filled + " / " + g[2].length + "</span></summary><div class=\"form2\">" + g[2].map(function (f) {
        var k = f[0], v = c[k] == null ? "" : c[k], t = f[2] || "";
        if (t === "chk") return '<label class="row small full"><input type="checkbox" name="x_' + k + '"' + (v ? " checked" : "") + "> " + esc(f[1]) + "</label>";
        if (t === "sel") return '<label class="field"><span>' + esc(f[1]) + '</span><select class="inp" name="x_' + k + '">' + opts(f[3], String(v)) + "</select></label>";
        if (t === "area") return '<label class="field full"><span>' + esc(f[1]) + '</span><textarea class="inp" name="x_' + k + '" rows="2">' + esc(v) + "</textarea></label>";
        if (t === "date") v = String(v).slice(0, 10);
        return '<label class="field"><span>' + esc(f[1]) + '</span><input class="inp" name="x_' + k + '" type="' + (t || "text") + '" value="' + esc(v) + '"' + (f[3] ? ' placeholder="' + esc(f[3]) + '"' : "") + "></label>";
      }).join("") + "</div></details>";
    }).join("") + "</div>";
  }
  function moreRow(f, row) {
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || el.name.indexOf("x_") !== 0) return; var k = el.name.slice(2);
      row[k] = el.type === "checkbox" ? el.checked : el.type === "date" ? (el.value || null) : el.value.trim();
    });
    return row;
  }
  function opts(map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + esc(map[k]) + "</option>"; }).join(""); }
  function segs(name, list) { return '<div class="seg" data-seg="' + name + '">' + list.map(function (x) { return '<button type="button" data-k="' + x[0] + '"' + (x[3] ? ' data-tone="' + x[3] + '"' : "") + ' aria-pressed="' + (seg[name] === x[0]) + '">' + esc(x[1]) + (x[2] != null ? (x[3] ? ' <span class="cnt">' + x[2] + "</span>" : " · " + x[2]) : "") + "</button>"; }).join("") + "</div>"; }
  var BTONE = { new: "ac", contacted: "warn", quoted: "pu", won: "ok", lost: "bad" }, BLBL = { new: "New", contacted: "Contacted", quoted: "Quoted", won: "Won", lost: "Lost" };
  var QTONE = { draft: "", sent: "ac", accepted: "warn", paid: "ok", declined: "bad" }, QLBL = { draft: "Draft", sent: "Sent", accepted: "Accepted", paid: "Paid", declined: "Declined" };
  function bref(b) { return b && b.ref ? "JE-" + b.ref : ""; }
  async function q(p) { var r = await p; if (r.error) { J.toast(r.error.message || "Something went wrong"); throw r.error; } return r.data; }

  // ---------- data ----------
  async function loadAll() {
    var rs = await Promise.all([
      sb.rpc("hq_overview"),
      sb.from("hq_customers").select("*").order("business_name"),
      sb.from("hq_plans").select("*").order("sort"),
      sb.from("hq_calls").select("*").order("starts_at"),
      sb.from("hq_briefs").select("*").order("created_at.desc"),
      sb.from("hq_quotes").select("*").order("created_at.desc"),
      sb.from("hq_messages").select("*").order("created_at"),
      sb.from("hq_hosts").select("*"),
      sb.from("hq_call_requests").select("*").order("created_at.desc"),
    ]);
    D.ov = rs[0].data || {}; D.cust = rs[1].data || []; D.plans = rs[2].data || []; D.calls = rs[3].data || []; D.briefs = rs[4].data || []; D.quotes = rs[5].data || []; D.msgs = rs[6].data || []; D.hosts = rs[7].data || []; D.creq = rs[8].error ? null : (rs[8].data || []);
    if (seller()) { var iv = await sb.from("hq_invoices").select("*").order("created_at.desc"); D.inv = iv.data || []; }
    var st = await Promise.all([sb.from("hq_staff").select("*").order("created_at"), admin() ? sb.from("hq_settings").select("*").eq("id", 1).single() : Promise.resolve({ data: null }), sb.from("hq_hours").select("*").order("weekday"), sb.from("hq_blocks").select("*").order("starts_at")]);
    try { var tp = await sb.from("hq_text_packs").select("*").order("created_at.desc").limit(300); D.packs = tp.error ? [] : (tp.data || []); } catch (e) { D.packs = []; }
    D.staff = st[0].data || []; D.set = st[1].data || D.set || null; D.hours = st[2].data || []; D.blocks = st[3].data || [];
    var nb = D.briefs.filter(function (b) { return b.status === "new"; }).length, nc = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.starts_at) > new Date(); }).length, nm = D.msgs.filter(function (m) { return m.from_customer && !m.read_at; }).length;
    [["#nBriefs", nb], ["#nCalls", nc], ["#nMsgs", nm]].forEach(function (x) { var el = $(x[0]); el.hidden = !x[1]; el.textContent = x[1]; });
  }
  function effCap(c) { return c.max_staff || (plan(c.plan_id) || {}).max_staff || null; }
  function cust(id) { return D.cust.filter(function (c) { return c.id === id; })[0]; }
  function plan(id) { return D.plans.filter(function (p) { return p.id === id; })[0]; }

  // ---------- views ----------
  var V = {};
  V.overview = function () {
    var o = D.ov || {}, now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), t2 = new Date(+t0 + 2 * 864e5), soon = new Date(+t0 + 30 * 864e5);
    var bad = D.cust.filter(unpaid);
    var callsSoon = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.ends_at) > now && new Date(c.starts_at) < t2; });
    var briefs = D.briefs.filter(function (b) { return b.status === "new"; });
    var unread = {}; D.msgs.forEach(function (m) { if (m.from_customer && !m.read_at) unread[m.customer_id] = (unread[m.customer_id] || 0) + 1; });
    var quotes = (D.quotes || []).filter(function (x) { return x.status === "sent" && (!x.valid_until || new Date(x.valid_until + "T23:59:59") > now); });
    var down = D.cust.filter(function (c) { return c.site_url && c.site_ok === false; });
    var ending = D.cust.filter(function (c) { return c.cancel_effective && new Date(c.cancel_effective) >= t0 && new Date(c.cancel_effective) <= soon; });
    var renew = D.cust.filter(function (c) { return c.term !== "monthly" && c.contract_end && !c.cancel_effective && new Date(c.contract_end) >= t0 && new Date(c.contract_end) <= soon; });
    var setup = D.cust.filter(function (c) { return c.status === "setup"; });
    var reqs = (D.creq || []).filter(function (r) { return r.status === "open"; });
    var T = [];
    function add(tone, title, sub, href) { T.push('<a class="todo ' + tone + '" href="' + href + '"><span class="dot" aria-hidden="true"></span><span><b>' + title + "</b>" + (sub ? '<span class="sub">' + sub + "</span>" : "") + '</span><span class="go" aria-hidden="true">→</span></a>'); }
    bad.forEach(function (c) { add("bad", (c.chase_level >= 3 ? "Call " : "Chase ") + esc(c.business_name), money(c.balance_due_pence, true) + " owed · " + (PAY[c.payment_status] || ["", ""])[1] + (c.chase_level ? " · " + c.chase_level + " of 3 reminders sent automatically" : ""), "#customers/" + c.id); });
    down.forEach(function (c) { add("bad", esc(poss(c.business_name)) + " site isn't responding", "Checked " + (c.stats_at ? when(c.stats_at) : "recently"), "#customers/" + c.id); });
    callsSoon.forEach(function (c) { var td = new Date(c.starts_at) < new Date(+t0 + 864e5); add("ac", (td ? "Call today: " : "Call tomorrow: ") + esc(c.name) + (c.business ? " · " + esc(c.business) : ""), when(c.starts_at) + " · " + (c.method === "meet" ? "Google Meet" : c.method === "whatsapp" ? "WhatsApp video " + esc(c.phone) : "Phone " + esc(c.phone)), "#calls"); });
    Object.keys(unread).forEach(function (id) { var c = cust(id); if (c) add("ac", "Reply to " + esc(c.business_name), unread[id] + " unread message" + (unread[id] > 1 ? "s" : ""), "#customers/" + id); });
    D.msgs.filter(function (m) { return m.kind === "edit" && !m.done_at; }).forEach(function (m) { var c = cust(m.customer_id); if (c) add("ac", "Website change for " + esc(c.business_name), esc(m.body.length > 70 ? m.body.slice(0, 70) + "…" : m.body), "#customers/" + c.id); });
    briefs.forEach(function (b) { add("ac", "New brief: " + esc(b.business || b.name), esc((b.answers.need || []).join(", ")) + " · " + day(b.created_at), "#briefs/" + b.id); });
    ending.forEach(function (c) { add("warn", esc(c.business_name) + " leaves on " + day(c.cancel_effective), "Worth a call to see if you can keep them", "#customers/" + c.id); });
    renew.forEach(function (c) { add("warn", esc(poss(c.business_name)) + " " + (c.term === "prepaid" ? "year" : "contract") + " ends " + day(c.contract_end), "Time to talk about renewing", "#customers/" + c.id); });
    quotes.forEach(function (x) { add("", "Waiting on a quote: " + esc(x.title), esc(x.to_name || "") + (x.valid_until ? " · valid until " + day(x.valid_until) : ""), "#quotes/" + x.id); });
    reqs.forEach(function (r) { var c = r.customer_id ? cust(r.customer_id) : null; add("", "Waiting for " + esc(c ? c.business_name : r.name) + " to book a call", "Requested " + day(r.created_at), "#calls"); });
    setup.forEach(function (c) { add("", "Finish setting up " + esc(c.business_name), checkDone(c) + " of " + STEPS.length + " setup steps done", "#customers/" + c.id); });
    // Upsell: customers using everything their plan gives them
    D.cust.forEach(function (c) { var s = c.stats || {}; if (c.category !== "paying") return;
      if (s.max_staff && s.staff >= s.max_staff) add("ok", esc(c.business_name) + " is using all " + s.max_staff + " staff", "A good time to offer the next plan up", "#customers/" + c.id);
      if (s.sms_cap && s.texts_month >= s.sms_cap * 0.9) add("ok", esc(c.business_name) + " has used " + s.texts_month + " of " + s.sms_cap + " texts", "They can top up themselves in Settings → Buy texts. Worth a heads-up.", "#customers/" + c.id); });
    var nextCalls = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.starts_at) >= t2; }).slice(0, 4);
    return '<div class="ovgrid"><section class="panel stack"><div class="row between"><h2 class="h3">To do</h2><span class="dim small">' + (T.length ? T.length + " thing" + (T.length > 1 ? "s" : "") : "") + "</span></div>" +
      (T.length ? '<div class="todos">' + T.join("") + "</div>" : '<div class="empty" style="margin:0">All clear. Nothing needs you right now.</div>') + "</section>" +
      '<aside class="stack"><div class="stats one">' +
      '<div class="stat"><span>Monthly income</span><b>' + money(o.mrr_pence) + "</b></div>" +
      '<div class="stat"><span>Customers</span><b>' + (o.paying || 0) + ' <small class="dim" style="font-size:14px">paying · ' + (o.free || 0) + " free</small></b></div>" +
      '<div class="stat' + (o.unpaid ? " bad" : "") + '"><span>Owed to you</span><b>' + money(o.owed_pence || 0, true) + "</b></div>" +
      (function () { var m0 = new Date(now.getFullYear(), now.getMonth(), 1), L = (D.packs || []).filter(function (x) { return new Date(x.created_at) >= m0; }); return '<div class="stat"><span>Text packs this month</span><b>' + money(L.reduce(function (t, x) { return t + (+x.pence || 0); }, 0)) + ' <small class="dim" style="font-size:14px">' + L.length + " sold · " + L.reduce(function (t, x) { return t + (+x.texts || 0); }, 0) + " texts</small></b></div>"; })() + "</div>" +
      '<div class="panel stack" style="padding:22px"><h2 class="h3" style="font-size:18px">Later calls</h2>' + (nextCalls.length ? nextCalls.map(function (c) { return '<a class="row between small" href="#calls" style="padding:8px 0;border-top:1px solid var(--line)"><span>' + esc(c.name) + '</span><span class="dim">' + when(c.starts_at) + "</span></a>"; }).join("") : '<p class="dim small" style="margin:0">None booked after tomorrow.</p>') + "</div></aside></div>";
  };
  var ovBase = V.overview; V.overview = function () { return ovBase() + ovCharts(); };
  V.customers = function (sub) {
    var L = D.cust, n = function (f) { return L.filter(f).length; };
    var f = { all: function (c) { return c.category !== "prospect"; }, paying: function (c) { return c.category === "paying"; }, free: function (c) { return c.category === "free"; }, prospect: function (c) { return c.category === "prospect"; }, unpaid: unpaid }[seg.customers];
    var list = L.filter(f), q2 = (seg.cq || "").toLowerCase();
    if (q2) list = list.filter(function (c) { return (c.business_name + " " + c.contact_name + " " + c.email + " " + (c.domain || "")).toLowerCase().indexOf(q2) >= 0; });
    var groups = seg.customers === "prospect" ? [["prospect", "Prospects", list]] : Object.keys(PROD).map(function (k) { return [k, PROD[k], list.filter(function (c) { return (c.products || ["booking"]).indexOf(k) >= 0; })]; });
    var none = seg.customers === "prospect" ? [] : list.filter(function (c) { return !(c.products || ["booking"]).length; });
    if (none.length) groups.push(["none", "Not sorted yet", none]);
    return '<div class="row between" style="flex-wrap:wrap;gap:12px">' + segs("customers", [["all", "All", n(function (c) { return c.category !== "prospect"; })], ["paying", "Paying", n(function (c) { return c.category === "paying"; })], ["free", "Free", n(function (c) { return c.category === "free"; })], ["unpaid", "Unpaid", n(unpaid)], ["prospect", "Prospects", n(function (c) { return c.category === "prospect"; })]]) +
      '<input class="inp" id="cSearch" type="search" placeholder="Search customers" value="' + esc(seg.cq || "") + '" style="max-width:260px" aria-label="Search customers"></div>' +
      (list.length ? groups.filter(function (g) { return g[2].length; }).map(function (g) {
        var openG = seg["g_" + g[0]] !== false, mrr = g[2].filter(function (c) { return c.category === "paying"; }).reduce(function (a, c) { return a + (+c.monthly_pence || 0); }, 0);
        return '<details class="grp" data-grp="' + g[0] + '"' + (openG || g[2].some(function (c) { return c.id === sub; }) ? " open" : "") + '><summary><span><b>' + esc(g[1]) + '</b> <span class="dim">' + g[2].length + "</span></span>" + (mrr ? '<span class="dim small">' + money(mrr, true) + "/mo</span>" : "") + '</summary><div class="list">' + g[2].map(function (c) { return custItem(c, sub === c.id); }).join("") + "</div></details>";
      }).join("") : '<div class="empty">No customers here yet.</div>');
  };
  function custItem(c, open) {
    var p = plan(c.plan_id), s = c.stats || {}, hosts = D.hosts.filter(function (h) { return h.customer_id === c.id; });
    var msgs = D.msgs.filter(function (m) { return m.customer_id === c.id; }), unread = msgs.filter(function (m) { return m.from_customer && !m.read_at; }).length;
    var planName = c.custom_plan ? (c.custom_name || "Custom") : p ? p.name : "No plan";
    return '<details class="item' + (unpaid(c) ? " flag" : "") + '" data-c="' + c.id + '"' + (open ? " open" : "") + "><summary><div><div class=\"ttl\">" + esc(c.business_name) + (c.contact_name ? ' <span class="who">· ' + esc(c.contact_name) + "</span>" : "") + (unread ? ' <span class="pill ac">' + unread + " new</span>" : "") + '</div><div class="sub">' + esc(planName) + (c.category === "paying" ? " · " + money(c.monthly_pence, true) + "/mo" : "") + " · " + (STATUS[c.status] || c.status) + (c.domain ? " · " + esc(c.domain) : "") + (c.site_url ? udot(c, true) : "") + (c.on_google == null ? "" : gdot(c.on_google, true)) + "</div></div>" + payPill(c) + "</summary>" +
      '<div class="bd">' +
      kv([["Contact", esc(c.contact_name || "–") + (c.email ? '<br><a class="link small" href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>" : "") + (c.phone ? '<br><a class="link small" href="tel:' + esc(c.phone) + '">' + esc(c.phone) + "</a>" : "")],
        ["Plan", esc(planName) + (c.texts_addon ? " + texts" : "") + (c.reports_addon ? " + reports" : "")], ["Term", TERM[c.term] || c.term], ["Monthly", c.category === "free" ? "Free" : money(c.monthly_pence, true)],
        ["Start date", day(c.start_date)], ["End date", c.term === "contract12" ? day(c.contract_end) : c.cancel_effective ? "Ends " + day(c.cancel_effective) : "Rolling"],
        ["Next payment", c.next_payment_date ? day(c.next_payment_date) + " · " + money(c.next_payment_pence, true) : "–"], ["Balance due", '<span' + (c.balance_due_pence > 0 ? ' style="color:var(--bad)"' : "") + ">" + money(c.balance_due_pence, true) + "</span>"]]) +
      '<div class="panel" style="padding:18px"><div class="row between" style="margin-bottom:12px"><b>Their site</b><div class="row">' + (c.domain ? '<a class="btn sm" target="_blank" rel="noopener" href="https://' + esc(c.domain) + '">Open site</a><a class="btn sm" target="_blank" rel="noopener" href="https://' + esc(c.domain) + '/admin.html">Open admin</a>' : "") + (c.site_url ? '<button class="btn sm" data-a="stats">Refresh numbers</button>' : "") + "</div></div>" +
      (c.site_url ? kv([["Site", udot(c)], ["Bookings this month", s.bookings_month != null ? s.bookings_month : "–"], ["Upcoming bookings", s.upcoming != null ? s.upcoming : "–"], ["Texts this month", s.texts_month != null ? s.texts_month + (s.sms_cap ? " / " + s.sms_cap : "") : "–"], ["Their plan switches", esc(s.plan || "–")], ["Google", c.on_google == null ? '<span class="dim">Open Site switches to check</span>' : gdot(c.on_google)], ["Checked", c.stats_at ? new Date(c.stats_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Never"]]) : '<p class="dim small">No booking site linked yet. Add their database details under Edit.</p>') +
      (hosts.length ? '<p class="dim small" style="margin-top:10px">Domains: ' + hosts.map(function (h) { return esc(h.host); }).join(", ") + "</p>" : "") + "</div>" +
      (c.notes ? '<p class="mute small" style="white-space:pre-wrap">' + esc(c.notes) + "</p>" : "") +
      '<div class="cacts"><div class="ctabs">' +
      '<button class="btn sm" data-a="edit">Edit</button>' +
      (admin() ? '<button class="btn sm" data-a="billing">Plan &amp; billing</button>' : "") +
      (c.site_url && ME.role !== "sales" ? '<button class="btn sm" data-a="switches">Site switches</button>' : "") +
      (seller() ? '<button class="btn sm" data-a="setup">Setup' + (function () { var d = checkDone(c); return d < STEPS.length ? " (" + d + "/" + STEPS.length + ")" : " ✓"; })() + "</button>" : "") +
      '<button class="btn sm" data-a="msgs">Messages' + (msgs.length ? " (" + msgs.length + ")" : "") + "</button></div><div class=\"row\">" +
      (seller() ? '<a class="btn sm pri" href="#quotes/new/' + c.id + '">New quote</a>' : "") +
      (admin() ? '<button class="btn sm" data-a="login">' + (c.user_id ? "Reset their login" : "Give them a login") + "</button>" : "") +
      (admin() ? '<button class="btn sm danger" data-a="del">Delete</button>' : "") +
      '</div></div><div data-pane></div></div></details>';
  }
  // Setup checklist, ticked off as each customer goes live
  var STEPS = [["call", "Call or brief done"], ["signed", "Quote accepted / signed up"], ["details", "Setup form received"], ["domain", "Domain connected"], ["brand", "Logo and colours on the site"], ["services", "Services, prices and hours added"], ["photos", "Photos and about text added"], ["payments", "Card payments set up (if Max)"], ["texts", "Texts set up (if they have them)"], ["login", "Owner login sent and walkthrough done"], ["live", "Live and on Google"]];
  function checkDone(c) { var k = c.checklist || {}; return STEPS.filter(function (x) { return k[x[0]]; }).length; }
  var PANES = {
    setup: function (c) {
      var k = c.checklist || {}, link = location.origin + location.pathname.replace(/hq(\.html)?$/, "") + "setup.html?t=" + c.setup_token;
      return '<div class="panel stack"><div class="row between"><b>Setup checklist</b><span class="dim small">' + checkDone(c) + " of " + STEPS.length + " done</span></div>" +
        '<div class="progress" aria-hidden="true"><i style="width:' + Math.round(checkDone(c) / STEPS.length * 100) + '%"></i></div>' +
        '<div class="stack" style="gap:6px">' + STEPS.map(function (x) { return '<label class="row small"><input type="checkbox" data-step="' + x[0] + '"' + (k[x[0]] ? " checked" : "") + "> " + esc(x[1]) + "</label>"; }).join("") + "</div>" +
        (c.setup_token ? '<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:8px"><b class="small" style="width:100%">Self-serve setup form</b><button type="button" class="btn sm" data-copy="' + esc(link) + '">Copy link</button><button type="button" class="btn sm" data-sendsetup>Email it to them</button><span class="msg" data-m></span></div><div data-setupview><p class="dim small">Loading what they\'ve sent…</p></div>' : "") + "</div>";
    },
    edit: function (c) {
      return '<form class="panel stack" data-f="edit"><div class="form2">' +
        '<label class="field"><span>Business name</span><input class="inp" name="business_name" value="' + esc(c.business_name) + '"' + (ME.role === "support" ? " readonly" : "") + "></label>" +
        '<label class="field"><span>Contact name</span><input class="inp" name="contact_name" value="' + esc(c.contact_name) + '"></label>' +
        '<label class="field"><span>Email</span><input class="inp" name="email" type="email" value="' + esc(c.email) + '"></label>' +
        '<label class="field"><span>Phone</span><input class="inp" name="phone" value="' + esc(c.phone) + '"></label>' +
        '<label class="field"><span>Status</span><select class="inp" name="status"' + (ME.role === "support" ? " disabled" : "") + ">" + opts(STATUS, c.status) + "</select></label>" +
        '<label class="field"><span>Website domain</span><input class="inp" name="domain" value="' + esc(c.domain) + '" placeholder="theirbusiness.co.uk"></label>' +
        '<label class="field"><span>Their Supabase URL</span><input class="inp" name="site_url" value="' + esc(c.site_url) + '" placeholder="https://xxxx.supabase.co"></label>' +
        '<label class="field"><span>Their publishable key</span><input class="inp" name="site_key" value="' + esc(c.site_key) + '" placeholder="sb_publishable_…"></label>' +
        '<label class="field full"><span>Notes</span><textarea class="inp" name="notes">' + esc(c.notes) + "</textarea></label></div>" + moreFields(c) +
        (admin() ? '<label class="row small"><input type="checkbox" name="link_domain" checked> Point this domain (and www.) at their database on the shared booking site</label>' : "") +
        '<div class="row" style="flex-wrap:wrap;gap:16px"><span class="small dim">What they have from us:</span>' + Object.keys(PROD).map(function (k) { return '<label class="row small"><input type="checkbox" name="prod_' + k + '"' + ((c.products || ["booking"]).indexOf(k) >= 0 ? " checked" : "") + "> " + PROD[k] + "</label>"; }).join("") + "</div>" +
        '<div class="row"><button class="btn pri">Save</button>' + (ME.role === "owner" && c.site_url ? '<button type="button" class="btn" data-secret>Show control key</button>' : "") + '<span class="msg" data-m></span></div><p class="dim small" data-sec hidden></p></form>';
    },
    billing: function (c) {
      return '<form class="panel stack" data-f="billing"><div class="form2">' +
        '<label class="field"><span>Category</span><select class="inp" name="category">' + opts(CAT, c.category) + "</select></label>" +
        '<label class="field"><span>Plan</span><select class="inp" name="plan_id"><option value="">None</option>' + D.plans.map(function (p) { return '<option value="' + p.id + '"' + (p.id === c.plan_id ? " selected" : "") + ">" + esc(p.name) + " (" + money(p.monthly_pence) + ")</option>"; }).join("") + "</select></label>" +
        '<label class="field"><span>Term</span><select class="inp" name="term">' + opts(TERM, c.term) + "</select></label>" +
        '<p class="dim small full" data-termhint style="margin:-6px 0 0"></p>' +
        '<label class="field"><span>Extra discount %</span><input class="inp" name="discount_pct" type="number" min="0" max="100" value="' + c.discount_pct + '"></label>' +
        '<label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" name="texts_addon"' + (c.texts_addon ? " checked" : "") + "> More texts (+150, £12)</label>" +
        '<label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" name="reports_addon"' + (c.reports_addon ? " checked" : "") + "> Reports add-on (£5)</label>" +
        '<label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" name="nobadge_addon"' + (c.nobadge_addon ? " checked" : "") + "> Hide badge</label>" +
        '<label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" name="custom_plan"' + (c.custom_plan ? " checked" : "") + "> Custom plan</label>" +
        '<label class="field"><span>Custom plan name</span><input class="inp" name="custom_name" value="' + esc(c.custom_name) + '"></label>' +
        '<label class="field"><span>Monthly price £ (worked out for you, or type your own)</span><input class="inp" name="monthly" inputmode="decimal" value="' + pounds(c.monthly_pence) + '"></label>' +
        '<label class="field"><span>Setup fee £</span><input class="inp" name="setup" inputmode="decimal" value="' + pounds(c.setup_fee_pence) + '"></label>' +
        '<label class="field"><span>Start date</span><input class="inp" type="date" name="start_date" value="' + (c.start_date || "") + '"></label>' +
        '<label class="field"><span>Contract end</span><input class="inp" type="date" name="contract_end" value="' + (c.contract_end || "") + '"></label>' +
        '<label class="field"><span>Next payment date</span><input class="inp" type="date" name="next_payment_date" value="' + (c.next_payment_date || "") + '"></label>' +
        '<label class="field"><span>Balance due £</span><input class="inp" name="balance" inputmode="decimal" value="' + pounds(c.balance_due_pence) + '"></label>' +
        '<label class="field"><span>People (Team+: £9/month for each person over 4; blank = plan\'s ' + ((plan(c.plan_id) || {}).max_staff || "–") + ')</span><input class="inp" name="max_staff" type="number" min="1" max="500" value="' + (c.max_staff || "") + '"></label>' +
        '<label class="field"><span>Payment status</span><select class="inp" name="payment_status">' + opts({ none: "No billing", paid: "Paid", due: "Due", overdue: "Overdue", failed: "Failed" }, c.payment_status) + "</select></label></div>" +
        '<p class="dim small">Once they\'re signed up through Stripe, payments, dates and balances update by themselves. You can still change them by hand here.</p>' +
        '<div class="row"><button class="btn pri">Save</button>' + (c.category === "paying" ? '<button type="button" class="btn" data-a="signup">' + (c.stripe_subscription_id ? "Subscription is set up" : "Get their sign-up link") + "</button>" : "") + '<button type="button" class="btn" data-a="pushplan">Apply plan to their site</button><span class="msg" data-m></span></div></form>';
    },
    switches: function (c) {
      return '<div class="panel stack" data-f="switches"><p class="dim small">Loading their current switches…</p></div>';
    },
    msgs: function (c) {
      var m = D.msgs.filter(function (x) { return x.customer_id === c.id; });
      return '<div class="panel stack"><div class="thread">' + (m.length ? m.map(function (x) { return '<div class="bubble' + (x.from_customer ? "" : " me") + '">' + esc(x.body) + "<small>" + (x.from_customer ? esc(c.business_name) : "You") + " · " + new Date(x.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + (x.kind === "edit" ? " · website change" + (x.done_at ? " · done ✓" : ' · <button type="button" class="linkbtn" data-editdone="' + x.id + '">Mark done</button>') : x.kind !== "message" ? " · " + x.kind.replace("_", " ") : "") + "</small></div>"; }).join("") : '<p class="dim small">No messages yet.</p>') +
        '</div><form class="stack" data-f="msg"><textarea class="inp" name="body" placeholder="Write a reply… they\'ll see it in their account" required></textarea><div class="row"><button class="btn pri">Send</button><span class="msg" data-m></span></div></form></div>';
    },
    login: function (c) {
      return '<form class="panel stack" data-f="login"><p class="small mute">' + (c.user_id ? "They already have a login. Set a new temporary password for them:" : "Create a login so they can see their plan, bills, quotes and messages.") + '</p><div class="form2"><label class="field"><span>Their email</span><input class="inp" name="email" type="email" value="' + esc(c.email) + '" required></label><label class="field"><span>Temporary password (8+ characters)</span><input class="inp" name="password" minlength="8" required value="' + Math.random().toString(36).slice(2, 8) + Math.floor(Math.random() * 90 + 10) + '"></label></div><div class="row"><button class="btn pri">' + (c.user_id ? "Reset password" : "Create login") + '</button><span class="msg" data-m></span></div><p class="dim small">Send them the password yourself, and tell them to log in at je-design.co.uk/login.html.</p></form>';
    }
  };
  function autoMonthly(f) {
    var p = plan(f.plan_id.value); if (!p || f.custom_plan.checked) return;
    var extra = p.id === "pro" ? Math.max(1, (+f.max_staff.value || 5) - (p.max_staff || 4)) : 0; // Team+: £9 per person over 4
    var base = p.monthly_pence + extra * (D.set && D.set.staff_addon_pence != null ? D.set.staff_addon_pence : 900);
    var disc = +f.discount_pct.value || 0;
    f.monthly.value = pounds(Math.round(base * (100 - disc) / 100 * termFactor(f.term.value)));
    termHint(f);
  }
  // 12-month contract: x% off each month. 12 months upfront: N months free.
  function termFactor(t) { var s = D.set || {}; return t === "contract12" ? (100 - (s.contract_discount_pct == null ? 10 : s.contract_discount_pct)) / 100 : t === "prepaid" ? (12 - (s.prepaid_months_free == null ? 2 : s.prepaid_months_free)) / 12 : 1; }
  function yearly(monthlyPence) { return Math.round(monthlyPence * 12 / 100) * 100; }
  function termHint(f) { var h = $("[data-termhint]", f); if (!h) return; h.textContent = f.term.value === "prepaid" ? "They pay " + money(yearly(pence(f.monthly.value)), true) + " once a year (shown here as the monthly equivalent)." : f.term.value === "contract12" ? "Paid monthly for 12 months." : ""; }
  async function custAction(c, a, item) {
    var pane = $("[data-pane]", item);
    if (PANES[a]) { pane.innerHTML = pane.dataset.open === a ? "" : PANES[a](c); pane.dataset.open = pane.innerHTML ? a : ""; bindPane(c, a, pane, item); if (a === "msgs") markRead(c); return; }
    if (a === "stats") { var b = $('[data-a="stats"]', item); b.disabled = true; b.textContent = "Checking…"; var r = await J.call("hq-control", { customer_id: c.id, action: "stats" }); b.disabled = false; if (r.error) { J.toast(r.error.message); b.textContent = "Refresh numbers"; return; } await reload("customers/" + c.id); return; }
    if (a === "del") { if (!confirm("Delete " + c.business_name + " from your customers? This doesn't touch their website or database.")) return; await q(sb.from("hq_customers").delete().eq("id", c.id)); J.toast("Deleted"); reload("customers"); }
  }
  function markRead(c) { var ids = D.msgs.filter(function (m) { return m.customer_id === c.id && m.from_customer && !m.read_at; }); if (ids.length) sb.from("hq_messages").update({ read_at: new Date().toISOString() }).eq("customer_id", c.id).eq("from_customer", true).then(function () { ids.forEach(function (m) { m.read_at = 1; }); }); }
  function bindPane(c, a, pane, item) {
    var f = $("form", pane), m = $("[data-m]", pane);
    function say(t, bad) { if (m) { m.className = "msg " + (bad ? "err" : "ok"); m.textContent = t; } }
    if (a === "billing" && f) {
      ["plan_id", "discount_pct", "texts_addon", "reports_addon", "nobadge_addon", "custom_plan", "term", "max_staff"].forEach(function (k) { f[k].addEventListener("change", function () { autoMonthly(f); termHint(f); }); }); termHint(f);
      $('[data-a="signup"]', f) && ($('[data-a="signup"]', f).onclick = async function () { if (c.stripe_subscription_id) return; var r = await J.call("hq-billing", { action: "signup_link", customer_id: c.id }); if (r.error) return say(r.error.message, 1); try { await navigator.clipboard.writeText(r.data.url); say("Sign-up link copied. Send it to them."); } catch (e) { prompt("Copy this sign-up link:", r.data.url); } });
      $('[data-a="pushplan"]', f).onclick = async function () { var p = plan(f.plan_id.value); if (!p) return say("Pick a plan first.", 1); var feats = Object.assign({}, p.features, { texts: f.texts_addon.checked || (p.features || {}).texts === true, reports: !!(f.reports_addon && f.reports_addon.checked) || (p.features || {}).reports === true, no_badge: !!(f.nobadge_addon && f.nobadge_addon.checked) }); var r = await J.call("hq-control", { customer_id: c.id, action: "set_plan", plan: p.id, plan_name: p.name, max_staff: (+f.max_staff.value || p.max_staff || null), features: feats }); if (r.error) return say(r.error.message, 1); if (feats.texts) await J.call("hq-control", { customer_id: c.id, action: "set_config", config: { sms_cap: smsCap(p.id, f.texts_addon.checked) } }); say("Their site is now on " + p.name + "."); };
      f.onsubmit = async function (e) {
        e.preventDefault();
        var row = { max_staff: +f.max_staff.value || null, category: f.category.value, plan_id: f.plan_id.value || null, term: f.term.value, discount_pct: +f.discount_pct.value || 0, texts_addon: f.texts_addon.checked, reports_addon: !!(f.reports_addon && f.reports_addon.checked), nobadge_addon: !!(f.nobadge_addon && f.nobadge_addon.checked), custom_plan: f.custom_plan.checked, custom_name: f.custom_name.value.trim(), monthly_pence: pence(f.monthly.value), setup_fee_pence: pence(f.setup.value), start_date: f.start_date.value || null, contract_end: f.contract_end.value || null, next_payment_date: f.next_payment_date.value || null, balance_due_pence: pence(f.balance.value), payment_status: f.payment_status.value, next_payment_pence: pence(f.monthly.value) };
        if (row.category === "free") { row.monthly_pence = 0; row.payment_status = "none"; row.next_payment_pence = 0; }
        try { await q(sb.from("hq_customers").update(row).eq("id", c.id)); } catch (x) { return say(x.message, 1); }
        var cap = row.max_staff || (plan(row.plan_id) || {}).max_staff || null;
        if (c.site_url && cap !== effCap(c)) { var rc = await J.call("hq-control", { customer_id: c.id, action: "set_config", config: { max_staff: cap } }); if (rc.error) J.toast("Saved, but their staff limit wasn't updated: " + rc.error.message); }
        if (c.stripe_subscription_id && (row.monthly_pence !== c.monthly_pence || row.term !== c.term)) { var r = await J.call("hq-billing", { action: "update_price", customer_id: c.id }); if (r.error) J.toast("Saved, but Stripe wasn't updated: " + r.error.message); }
        J.toast("Saved"); reload("customers/" + c.id);
      };
    }
    if (a === "edit" && f && $("[data-secret]", f)) $("[data-secret]", f).onclick = async function () {
      var r = await J.call("hq-control", { customer_id: c.id, action: "reveal_secret" }); var out = $("[data-sec]", f);
      if (r.error) return say(r.error.message, 1);
      out.hidden = false; out.innerHTML = "Their <b>CONTROL_SECRET</b> (paste into their Supabase → Edge Functions → Secrets):<br><code style=\"user-select:all;word-break:break-all;color:var(--ink)\">" + esc(r.data.secret) + "</code>";
    };
    if (a === "edit" && f) f.onsubmit = async function (e) {
      e.preventDefault();
      var row = { contact_name: f.contact_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), domain: f.domain.value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, ""), site_url: f.site_url.value.trim().replace(/\/+$/, ""), site_key: f.site_key.value.trim(), notes: f.notes.value };
      if (ME.role !== "support") { row.business_name = f.business_name.value.trim(); row.status = f.status.value; }
      moreRow(f, row);
      if (f.prod_booking) row.products = Object.keys(PROD).filter(function (k) { return f["prod_" + k].checked; });
      try { await q(sb.from("hq_customers").update(row).eq("id", c.id)); } catch (x) { return say(x.message, 1); }
      if (admin() && f.link_domain && f.link_domain.checked && row.domain) {
        var r = await J.call("hq-control", { customer_id: c.id, action: "link_domain", domain: row.domain });
        if (r.error) { J.toast("Saved, but the domain wasn't linked: " + r.error.message); }
      }
      J.toast("Saved"); reload("customers/" + c.id);
    };
    if (a === "msgs" && f) f.onsubmit = async function (e) { e.preventDefault(); try { await q(sb.from("hq_messages").insert({ customer_id: c.id, body: f.body.value.trim(), from_customer: false })); } catch (x) { return say(x.message, 1); } J.call("hq-public", { action: "notify_customer", customer_id: c.id }); J.toast("Sent"); await loadAll(); pane.innerHTML = PANES.msgs(c); bindPane(c, a, pane, item); };
    if (a === "login" && f) f.onsubmit = async function (e) { e.preventDefault(); var r = await J.call("hq-staff", { action: "customer_login", customer_id: c.id, email: f.email.value.trim(), password: f.password.value }); if (r.error) return say(r.error.message, 1); say("Done. Their login: " + f.email.value.trim()); };
    if (a === "switches") loadSwitches(c, pane);
    if (a === "setup") {
      $$("[data-step]", pane).forEach(function (cb) { cb.onchange = async function () { var k = Object.assign({}, c.checklist || {}); k[cb.dataset.step] = cb.checked; try { await q(sb.from("hq_customers").update({ checklist: k }).eq("id", c.id)); c.checklist = k; J.toast("Saved"); var hd = $(".row.between .dim", pane); if (hd) hd.textContent = checkDone(c) + " of " + STEPS.length + " done"; var bar = $(".progress i", pane); if (bar) bar.style.width = Math.round(checkDone(c) / STEPS.length * 100) + "%"; } catch (x) { cb.checked = !cb.checked; } }; });
      var cp = $("[data-copy]", pane); if (cp) cp.onclick = async function () { try { await navigator.clipboard.writeText(cp.dataset.copy); J.toast("Link copied"); } catch (x) { prompt("Copy this link:", cp.dataset.copy); } };
      var ss = $("[data-sendsetup]", pane); if (ss) ss.onclick = async function () { ss.disabled = true; var r = await J.call("hq-public", { action: "send_setup", customer_id: c.id }); ss.disabled = false; say(r.error ? r.error.message : "Sent to " + c.email, !!r.error); };
      setupView(c, $("[data-setupview]", pane));
    }
  }
  async function setupView(c, el) {
    if (!el) return;
    var r = await sb.from("hq_setups").select("*").eq("customer_id", c.id).single(); var st = r.data;
    if (!st) { el.innerHTML = '<p class="dim small">Nothing sent yet.</p>'; return; }
    var d = st.data || {}, LBL = { business_name: "Business name", tagline: "Tagline", phone: "Phone", email: "Email", address: "Address", instagram: "Instagram", facebook: "Facebook", services: "Treatments and prices", about: "About the business", about_me: "About them", domain: "Domain", domain_where: "Bought from", colours: "Colours", sites_like: "Sites they like", extra: "Anything else" };
    var hrs = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map(function (x) { return d["hours_" + x] ? x.charAt(0).toUpperCase() + x.slice(1, 3) + " " + d["hours_" + x] : ""; }).filter(Boolean).join(" · ");
    var urls = await Promise.all((st.files || []).map(function (f) { return sb.storage.sign("setup", f.path, 3600); }));
    el.innerHTML = '<p class="small"><b>' + (st.submitted_at ? "Sent " + when(st.submitted_at) : "Started, not sent yet") + "</b> · last saved " + when(st.updated_at) + "</p>" +
      '<div class="scroll"><table class="tbl">' + Object.keys(LBL).filter(function (k) { return d[k]; }).map(function (k) { return '<tr><th style="width:180px">' + LBL[k] + '</th><td style="white-space:pre-wrap">' + esc(d[k]) + "</td></tr>"; }).join("") + (hrs ? '<tr><th>Opening hours</th><td>' + esc(hrs) + "</td></tr>" : "") + "</table></div>" +
      ((st.files || []).length ? '<div class="row" style="flex-wrap:wrap;gap:10px">' + st.files.map(function (f, i) { return urls[i] ? '<a href="' + esc(urls[i]) + '" target="_blank" rel="noopener" class="setupfile" title="' + esc(f.name) + '">' + (/\.pdf$/i.test(f.path) ? '<span>PDF</span>' : '<img src="' + esc(urls[i]) + '" alt="' + esc(f.name) + '">') + "<small>" + esc(f.kind === "logo" ? "Logo" : f.kind === "prices" ? "Price list" : "Photo") + "</small></a>" : ""; }).join("") + "</div>" : "");
  }
  // What a plan (plus their paid add-ons) gives a customer
  // Texts included per month (older plans). Extra texts now come in packs the owner buys from their own diary.
  function smsCap(id, addon) { return (id === "pro" ? 250 : id === "plus" ? 100 : 30) + (addon ? 150 : 0); }
  function planFeats(c, p) { if (!p) return null; return Object.assign({}, p.features || {}, { texts: !!c.texts_addon || (p.features || {}).texts === true, reports: !!c.reports_addon || (p.features || {}).reports === true, no_badge: !!c.nobadge_addon }); }
  // Live-on-Google dot: green and pulsing when showing on Google, red when hidden
  // Site up / down dot, same style
  function udot(c, short) { return c.site_ok == null ? (short ? "" : "–") : '<span class="gdot ' + (c.site_ok ? "on" : "off") + '"><i></i>' + (c.site_ok ? (short ? "Up" : "Up and running") : (short ? "Down" : "Not responding")) + "</span>"; }
  function gdot(on, short) { return '<span class="gdot ' + (on ? "on" : "off") + '"><i></i>' + (on ? (short ? "On Google" : "Live on Google") : (short ? "Hidden" : "Hidden from Google")) + "</span>"; }
  function swRow(x, on, planOn, extra) {
    var diff = planOn !== null && on !== planOn;
    return '<label class="swr' + (diff ? " diff" : "") + '"><span class="swt"><b>' + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small>" + (diff ? '<em>' + (on ? "Extra: not in their plan" : "Off: their plan includes it") + "</em>" : "") + '</span><input type="checkbox" class="tg" name="' + x[0] + '"' + (on ? " checked" : "") + (extra || "") + '><span class="tgk" aria-hidden="true"></span></label>';
  }
  async function loadSwitches(c, pane) {
    var r = await J.call("hq-control", { customer_id: c.id, action: "get_config" });
    if (r.error) { pane.innerHTML = '<div class="panel"><p class="msg err">' + esc(r.error.message) + "</p></div>"; return; }
    var cfg = r.data.config || {}, fe = cfg.features || {}, p = plan(c.plan_id), pf = planFeats(c, p);
    if ("search_visible" in cfg && c.on_google !== !!cfg.search_visible) { c.on_google = !!cfg.search_visible; sb.from("hq_customers").update({ on_google: c.on_google }).eq("id", c.id).then(function () {}); }
    var cards = FGROUPS.map(function (g) {
      return '<section class="swg"><h3>' + esc(g[0]) + "</h3>" + g[1].map(function (x) { return swRow(x, featOn(fe, x), pf ? featOn(pf, x) : null); }).join("") + "</section>";
    }).join("");
    pane.innerHTML = '<form class="panel stack swf" data-f="sw">' +
      '<div class="swh"><div><h2 class="h3">What\'s switched on for ' + esc(c.business_name) + '</h2><p class="small dim">' + (p ? "On the <b>" + esc(p.name) + "</b> plan. Anything different from the plan is marked." : "Not on a plan yet: pick one in Plan &amp; billing.") + " Changes go live on their site as soon as you save.</p></div>" +
      (p ? '<button type="button" class="btn sm" data-swplan>Match the ' + esc(p.name) + " plan</button>" : "") + "</div>" +
      '<div class="swgrid">' + cards +
      '<section class="swg"><h3>Site settings</h3>' +
        '<label class="swr"><span class="swt"><b>Monthly text limit</b><small>0 means no limit</small></span><input class="inp swn" name="sms_cap" type="number" min="0" step="10" value="' + (+cfg.sms_cap || 0) + '"></label>' +
        '<div class="swr"><span class="swt"><b>Extra texts left</b><small>From packs they bought in their diary (Settings → Buy texts). Never expire.' + (function () { var L = (D.packs || []).filter(function (x) { return x.customer_id === c.id; }); return L.length ? " Bought " + L.length + " pack" + (L.length > 1 ? "s" : "") + " so far, " + money(L.reduce(function (t, x) { return t + (+x.pence || 0); }, 0)) + ", last on " + day(L[0].created_at) + "." : ""; })() + '</small></span><span class="row" style="gap:8px;justify-content:flex-end"><b data-bonus>' + (+cfg.sms_bonus || 0) + '</b>' + (admin() ? '<button type="button" class="btn sm" data-gift>Add texts</button>' : '') + '</span></div>' +
        swRow(["lock_name", "Lock their business name", "They can't change it in Settings"], !!cfg.lock_name, null) +
        ("search_visible" in cfg ? swRow(["search_visible", "Show their site on Google", admin() ? "Turn on once the site is finished" : "Only an owner or admin can change this"], !!cfg.search_visible, null, admin() ? "" : " disabled").replace("</b>", "</b>" + gdot(!!cfg.search_visible)) : "") +
      "</section></div>" +
      '<div class="swbar"><span class="msg" data-m>No changes yet</span><button class="btn pri" disabled>Save to their site</button></div></form>';
    var f = $("form", pane), btn = $(".swbar button", f), m = $("[data-m]", f);
    var gb = $("[data-gift]", f); if (gb) gb.onclick = async function () {
      var n = Math.floor(+prompt("How many texts to add for free? (they never expire)", "50") || 0); if (!n || n < 1) return;
      gb.disabled = true; var r = await J.call("hq-control", { customer_id: c.id, action: "gift_texts", texts: Math.min(5000, n) }); gb.disabled = false;
      if (r.error) return J.toast(r.error); var bb = $("[data-bonus]", f); if (bb) bb.textContent = (+bb.textContent || 0) + Math.min(5000, n); J.toast(n + " texts added to " + c.business_name);
    };
    if (f.search_visible) f.search_visible.addEventListener("change", function () { var d = $(".gdot", f); if (d) d.outerHTML = gdot(f.search_visible.checked); });
    var snap = function () { return JSON.stringify(Array.prototype.map.call(f.querySelectorAll("input"), function (i) { return i.type === "checkbox" ? i.checked : i.value; })); }, base = snap();
    var mark = function () { // refresh the "different from plan" notes and the save bar
      if (pf) FEATS.forEach(function (x) { var i = f[x[0]], row = i.closest(".swr"), want = featOn(pf, x), diff = i.checked !== want, em = $("em", row); row.classList.toggle("diff", diff); if (diff && !em) { em = document.createElement("em"); $(".swt", row).appendChild(em); } if (em) { if (diff) em.textContent = i.checked ? "Extra: not in their plan" : "Off: their plan includes it"; else em.remove(); } });
      var n = 0, now = JSON.parse(snap()), was = JSON.parse(base); now.forEach(function (v, i) { if (v !== was[i]) n++; });
      btn.disabled = !n; m.className = "msg"; m.textContent = n ? n + " change" + (n === 1 ? "" : "s") + " not saved yet" : "No changes yet";
    };
    f.addEventListener("change", mark); f.addEventListener("input", mark);
    var mp = $("[data-swplan]", f); if (mp) mp.onclick = function () { FEATS.forEach(function (x) { f[x[0]].checked = featOn(pf, x); }); mark(); };
    f.onsubmit = async function (e) {
      e.preventDefault(); btn.disabled = true; m.textContent = "Saving…";
      var feats = Object.assign({}, fe); FEATS.forEach(function (x) { feats[x[0]] = f[x[0]].checked; });
      var r2 = await J.call("hq-control", { customer_id: c.id, action: "set_config", config: Object.assign({ features: feats, sms_cap: +f.sms_cap.value || 0, lock_name: f.lock_name.checked }, f.search_visible && !f.search_visible.disabled ? { search_visible: f.search_visible.checked } : {}) });
      if (r2.error) { m.className = "msg err"; m.textContent = r2.error.message; btn.disabled = false; return; }
      fe = feats; base = snap(); mark(); m.className = "msg ok"; m.textContent = "Saved. It's live on their site.";
      if (f.search_visible && !f.search_visible.disabled) { c.on_google = f.search_visible.checked; sb.from("hq_customers").update({ on_google: c.on_google }).eq("id", c.id).then(function () {}); }
    };
  }
  function addCustomerForm() {
    return '<form class="panel stack" id="addC" style="margin-bottom:20px"><h2 class="h3">Add a customer</h2><div class="form2"><label class="field"><span>Business name</span><input class="inp" name="business_name" required></label><label class="field"><span>Contact name</span><input class="inp" name="contact_name"></label><label class="field"><span>Email</span><input class="inp" name="email" type="email"></label><label class="field"><span>Phone</span><input class="inp" name="phone"></label>' +
      (admin() ? '<label class="field"><span>Category</span><select class="inp" name="category">' + opts(CAT, "paying") + "</select></label>" : "") + '</div><div class="row"><button class="btn pri">Add</button><button type="button" class="btn" data-x>Cancel</button></div></form>';
  }

  function callCard(c, open) {
        var b = D.briefs.filter(function (x) { return x.id === c.brief_id; })[0];
        return '<details class="item" data-call="' + c.id + '"' + (open ? " open" : "") + '><summary><div><div class="ttl">' + esc(c.name) + (c.business ? " · " + esc(c.business) : "") + '</div><div class="sub">' + when(c.starts_at) + " · " + (c.method === "meet" ? "Google Meet" : c.method === "whatsapp" ? "WhatsApp video" : "Phone") + (c.status === "booked" ? (c.host_id ? " · " + esc(((D.staff || []).filter(function (x) { return x.user_id === c.host_id; })[0] || {}).name || "Assigned") : ' · <b style="color:var(--warn,#f5b84a)">Needs someone</b>') : "") + "</div></div>" + pill({ booked: "ac", done: "ok", cancelled: "", no_show: "bad" }[c.status], { booked: "Booked", done: "Done", cancelled: "Cancelled", no_show: "No-show" }[c.status]) + "</summary>" +
          '<div class="bd">' + kv([["Phone", '<a class="link" href="tel:' + esc(c.phone) + '">' + esc(c.phone) + "</a>"], ["Email", '<a class="link" href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>"], ["How", c.method === "meet" ? "Google Meet" + (D.set && D.set.meet_link ? ' · <a class="link" target="_blank" rel="noopener" href="' + esc(D.set.meet_link) + '">Join</a>' : "") : c.method === "whatsapp" ? '<a class="link" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(c.phone || "").replace(/\D/g, "").replace(/^0/, "44")) + '">WhatsApp video call them</a>' : "Ring them"], ["Brief", b ? '<a class="link" href="#briefs/' + b.id + '">Read their brief</a>' : "None yet"], ["Taking it", hostPick(c)]]) +
          (c.notes ? '<p class="mute" style="white-space:pre-wrap">' + esc(c.notes) + "</p>" : "") +
          (seller() ? '<div class="row"><button class="btn sm" data-cs="done">Mark done</button><button class="btn sm" data-cs="no_show">No-show</button><button class="btn sm danger" data-cs="cancelled">Cancel call</button><a class="btn sm" href="#quotes/new/call:' + c.id + '">Make a quote</a></div>' : "") + "</div></details>";
        }
  V.calls = function () {
    var now = new Date(), up = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.ends_at) > now; }), past = D.calls.filter(function (c) { return !(c.status === "booked" && new Date(c.ends_at) > now); }).reverse();
    var list = seg.calls === "upcoming" ? up : seg.calls === "past" ? past : [];
    if (seg.calls === "hours") seg.calls = "diary";
    var openReq = (D.creq || []).filter(function (r) { return r.status === "open"; }), need = up.filter(function (c) { return !c.host_id; }).length;
    return '<div class="row between" style="flex-wrap:wrap;gap:12px">' + segs("calls", [["diary", "Diary", need ? need + " to hand out" : ""], ["upcoming", "Coming up", up.length], ["past", "Past", past.length]].concat(D.creq ? [["requests", "Requests sent", openReq.length]] : [])) +
      (D.creq && seller() ? '<button class="btn pri sm" id="reqCallB">Request a call</button>' : "") + "</div>" +
      '<div id="reqCallBox"></div>' +
      (seg.calls === "diary" ? callDiary() : seg.calls === "requests" ? requestsView() : list.length ? '<div class="list">' + list.map(function (c) { return callCard(c, false); }).join("") + "</div>" : '<div class="empty">' + (seg.calls === "upcoming" ? "No calls booked yet. Share je-design.co.uk/call.html" : "No past calls.") + "</div>");
  };
  // Diary: one column per person who takes calls, plus "Needs someone" for calls nobody's been given yet
  function callDiary() {
    var dd = seg.cday || lonDate(new Date()), dow = isoDow(dd), team = callers();
    var dayCalls = D.calls.filter(function (c) { return c.status !== "cancelled" && lonDate(c.starts_at) === dd; });
    var hrs = (D.hours || []).filter(function (h) { return h.weekday === dow; });
    var lo = Math.min.apply(null, [9 * 60].concat(hrs.map(function (h) { return h.start_min; }), dayCalls.map(function (c) { return lonMins(c.starts_at); })));
    var hi = Math.max.apply(null, [17 * 60].concat(hrs.map(function (h) { return h.end_min; }), dayCalls.map(function (c) { return lonMins(c.ends_at); })));
    lo = Math.floor(lo / 60) * 60; hi = Math.ceil(hi / 60) * 60;
    var PX = 1.8, H = (hi - lo) * PX, d0 = new Date(dd + "T12:00:00Z");
    function y(m) { return ((m - lo) * PX).toFixed(1) + "px"; }
    function shift(n) { var x = new Date(d0); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
    var M = { phone: "Phone", meet: "Google Meet", whatsapp: "WhatsApp" };
    function block(c) {
      var a = lonMins(c.starts_at), b = lonMins(c.ends_at);
      return '<button type="button" class="cd-call ' + (c.status !== "booked" ? "st-" + c.status : !c.host_id ? "need" : "") + (seg.csel === c.id ? " sel" : "") + '" data-csel="' + c.id + '" style="top:' + y(a) + ";height:" + Math.max(26, (b - a) * PX - 3).toFixed(1) + 'px"><b>' + esc(c.name) + "</b><small>" + hm(a) + " · " + M[c.method] + (c.business ? " · " + esc(c.business) : "") + "</small></button>";
    }
    function col(id, title, sub, calls, shade) {
      return '<div class="cd-col' + (id === "need" ? " cd-need" : "") + '"><div class="cd-h"><b>' + title + "</b><small>" + sub + '</small></div><div class="cd-body" style="height:' + H + 'px">' + (shade || "") + calls.map(block).join("") + "</div></div>";
    }
    var lines = ""; for (var m = lo; m < hi; m += 30) lines += '<i class="' + (m % 60 ? "half" : "") + '" style="top:' + y(m) + '"></i>';
    var axis = ""; for (var m2 = lo; m2 < hi; m2 += 60) axis += '<span style="top:' + y(m2) + '">' + hm(m2) + "</span>";
    var nowM = lonDate(new Date()) === dd ? lonMins(new Date()) : -1;
    var unas = dayCalls.filter(function (c) { return !c.host_id && c.status === "booked"; });
    var cols = (unas.length ? col("need", "Needs someone", unas.length + " to hand out", unas) : "") + team.map(function (p) {
      var mine = dayCalls.filter(function (c) { return c.host_id === p.user_id; });
      var on = hrs.filter(function (h) { return h.user_id === p.user_id; });
      var dS = +new Date(dd + "T00:00:00"), dE = dS + 864e5;
      var off = (D.blocks || []).filter(function (k) { return (!k.user_id || k.user_id === p.user_id) && +new Date(k.starts_at) < dE && +new Date(k.ends_at) > dS; });
      var shade = on.map(function (h) { return '<span class="cd-on" style="top:' + y(h.start_min) + ";height:" + ((h.end_min - h.start_min) * PX).toFixed(1) + 'px"></span>'; }).join("") + (off.length ? '<span class="cd-off" style="top:0;height:100%"><em>Off' + (off[0].reason && admin() ? " · " + esc(off[0].reason) : "") + "</em></span>" : "");
      return col(p.user_id, esc(p.name || p.email), off.length ? "Off today" : on.length ? on.map(function (h) { return hm(h.start_min) + "–" + hm(h.end_min); }).join(", ") : "Not working", mine, shade);
    }).join("");
    var sel = seg.csel && D.calls.filter(function (c) { return c.id === seg.csel; })[0];
    return '<div class="cd-bar"><div class="row" style="gap:6px"><button type="button" class="btn sm" data-cday="' + shift(-1) + '" aria-label="Previous day">‹</button><button type="button" class="btn sm" data-cday="">Today</button><button type="button" class="btn sm" data-cday="' + shift(1) + '" aria-label="Next day">›</button></div><b class="cd-date">' + d0.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) + '</b><input type="date" class="inp" data-cdate value="' + dd + '" aria-label="Go to a date"></div>' +
      (team.length ? '<div class="cd-wrap"><div class="cd-axis" style="height:' + H + 'px">' + axis + '</div><div class="cd-cols" style="--n:' + (team.length + (unas.length ? 1 : 0)) + '">' + cols + '<div class="cd-lines" style="height:' + H + 'px">' + lines + (nowM > lo && nowM < hi ? '<b class="cd-now" style="top:' + y(nowM) + '"></b>' : "") + "</div></div></div>" : '<div class="empty">Nobody is set to take calls. Turn it on for someone in Staff.</div>') +
      (sel ? '<div class="list" style="margin-top:16px">' + callCard(sel, true) + "</div>" : dayCalls.length ? '<p class="dim small" style="margin-top:12px">Tap a call to see details' + (canAssign() ? " and hand it to someone" : "") + ".</p>" : '<p class="dim small" style="margin-top:12px">No calls this day.</p>');
  }
  function requestsView() {
    var L = D.creq || [];
    return L.length ? '<div class="list">' + L.map(function (r) {
      var c = r.customer_id ? cust(r.customer_id) : null, call = r.call_id ? D.calls.filter(function (x) { return x.id === r.call_id; })[0] : null;
      var link = location.origin + "/call.html?r=" + r.token;
      return '<div class="item"><div class="hd" style="cursor:default"><div><div class="ttl">' + esc(c ? c.business_name : r.business || r.name) + (r.name && c ? " · " + esc(r.name) : "") + '</div><div class="sub">Sent ' + day(r.created_at) + " by " + [r.sent_email ? "email" : "", r.sent_text ? "text" : "", c && c.user_id ? "their login" : ""].filter(Boolean).join(", ") + (r.note ? " · " + esc(r.note) : "") + (call ? " · booked for " + when(call.starts_at) : "") + "</div></div>" +
        '<div class="row">' + pill({ open: "warn", booked: "ok", cancelled: "" }[r.status], { open: "Waiting", booked: "Booked", cancelled: "Cancelled" }[r.status]) + (r.status === "open" ? '<button class="btn sm" data-reqcopy="' + esc(link) + '">Copy link</button><button class="btn sm danger" data-reqx="' + r.id + '">Cancel</button>' : "") + "</div></div></div>";
    }).join("") + "</div>" : '<div class="empty">No call requests yet. Use <b>Request a call</b> to ask someone to book a time with you.</div>';
  }
  function reqForm() {
    var withC = D.cust.filter(function (c) { return c.email || c.phone; });
    return '<form class="panel stack" id="reqF" style="margin:16px 0"><h2 class="h3">Request a call</h2><p class="dim small">They get a link to pick any of your free slots. Their details are filled in for them.</p><div class="form2">' +
      '<label class="field full"><span>Who</span><select class="inp" name="customer_id"><option value="">Someone new (type their details)</option>' + withC.map(function (c) { return '<option value="' + c.id + '">' + esc(c.business_name) + (c.contact_name ? " – " + esc(c.contact_name) : "") + "</option>"; }).join("") + "</select></label>" +
      '<label class="field" data-new><span>Name</span><input class="inp" name="name"></label><label class="field" data-new><span>Business</span><input class="inp" name="business"></label>' +
      '<label class="field" data-new><span>Email</span><input class="inp" name="email" type="email"></label><label class="field" data-new><span>Mobile</span><input class="inp" name="phone" type="tel"></label>' +
      '<label class="field full"><span>What it\'s about (they\'ll see this)</span><input class="inp" name="note" maxlength="300" placeholder="e.g. Quick chat about your renewal"></label></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:16px"><span class="small dim">Send by:</span><label class="row small"><input type="checkbox" name="by_email" checked> Email</label><label class="row small"><input type="checkbox" name="by_text"> Text</label><span class="small dim">Customers with a login also see it when they log in.</span></div>' +
      '<div class="row"><button class="btn pri">Send request</button><button type="button" class="btn" data-x>Cancel</button><span class="msg" data-m></span></div></form>';
  }
  var DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function mins(t) { var p = String(t).split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function hoursView() {
    var s = D.set || {}, who = admin() ? (seg.hwho || ME.user_id) : ME.user_id, me = (D.staff || []).filter(function (x) { return x.user_id === who; })[0] || {};
    var H = D.hours.filter(function (h) { return h.user_id === who; }), name = who === ME.user_id ? "Your" : esc(me.name || "Their") + "'s";
    var pick = admin() && (D.staff || []).length > 1 ? '<label class="field" style="max-width:320px;margin-bottom:16px"><span>Whose availability</span><select class="inp" data-hwho>' + D.staff.filter(function (x) { return x.active; }).map(function (x) { return '<option value="' + x.user_id + '"' + (x.user_id === who ? " selected" : "") + ">" + esc(x.name || x.email) + (x.user_id === ME.user_id ? " (you)" : "") + (x.takes_calls === false ? " · doesn't take calls" : "") + "</option>"; }).join("") + "</select></label>" : "";
    return pick + '<div class="grid" style="--min:380px;align-items:start"><div class="panel stack"><h2 class="h3">' + name + ' weekly hours</h2><p class="dim small">When ' + (who === ME.user_id ? "you're" : "they're") + ' free for calls. The booking page only offers a time when someone is free, and takes one booking per free person.</p>' +
      '<div class="stack" style="gap:8px">' + (H.length ? H.map(function (h) { return '<div class="row between" style="padding:10px 14px;border:1px solid var(--line);border-radius:12px"><span><b>' + DAYS[h.weekday] + "</b> " + hm(h.start_min) + "–" + hm(h.end_min) + '</span><button class="btn sm" data-delhour="' + h.id + '">Remove</button></div>'; }).join("") : '<p class="dim small">No hours yet, so no calls will be booked with ' + (who === ME.user_id ? "you" : "them") + '.</p>') + "</div>" +
      '<form class="row" id="addHour" data-u="' + who + '"><select class="inp" name="d" style="width:auto">' + DAYS.slice(1).map(function (d, i) { return '<option value="' + (i + 1) + '">' + d + "</option>"; }).join("") + '</select><input class="inp" type="time" name="a" value="18:00" style="width:auto"><input class="inp" type="time" name="b" value="20:00" style="width:auto"><button class="btn pri">Add</button></form></div>' +
      '<div class="panel stack"><h2 class="h3">Time off</h2><p class="dim small">Festival weeks, holidays. No calls can be booked in these.</p><div class="stack" style="gap:8px">' + (D.blocks.filter(function (b) { return new Date(b.ends_at) > new Date() && (b.user_id === who || !b.user_id); }).map(function (b) { return '<div class="row between" style="padding:10px 14px;border:1px solid var(--line);border-radius:12px"><span>' + day(b.starts_at) + " → " + day(b.ends_at) + (b.reason ? " · " + esc(b.reason) : "") + '</span><button class="btn sm danger" data-delblock="' + b.id + '">Remove</button></div>'; }).join("") || '<p class="dim small">Nothing booked off.</p>') + "</div>" +
      '<form class="form2" id="addBlock" data-u="' + who + '"><label class="field"><span>From</span><input class="inp" type="date" name="a" required></label><label class="field"><span>To (including)</span><input class="inp" type="date" name="b" required></label><label class="field full"><span>Reason (only you see this)</span><input class="inp" name="r" placeholder="e.g. Boomtown"></label>' + (admin() ? '<label class="row small full"><input type="checkbox" name="all"> Whole team (nobody takes calls)</label>' : "") + '<div><button class="btn pri">Book time off</button></div></form></div>' +
      (admin() ? '<form class="panel stack" id="callSet"><h2 class="h3">Call settings</h2><div class="form2"><label class="field"><span>Call length (minutes)</span><input class="inp" type="number" name="call_minutes" min="10" max="120" value="' + (s.call_minutes || 30) + '"></label><label class="field"><span>Minimum notice (hours)</span><input class="inp" type="number" name="min_notice_hours" min="0" value="' + (s.min_notice_hours || 24) + '"></label><label class="field"><span>Days ahead people can book</span><input class="inp" type="number" name="days_ahead" min="1" max="90" value="' + (s.days_ahead || 28) + '"></label><label class="field"><span>Your Google Meet link</span><input class="inp" name="meet_link" value="' + esc(s.meet_link || "") + '" placeholder="https://meet.google.com/…"></label></div><div><button class="btn pri">Save</button></div></form>' : '') + '</div>';
  }

  V.availability = function () { return hoursView(); };

  V.briefs = function (sub) {
    var L = D.briefs, list = L.filter(function (b) { return seg.briefs === "all" || b.status === seg.briefs; });
    var A = function (b, k) { var v = b.answers[k]; return Array.isArray(v) ? v.join(", ") : v || ""; };
    var LBL = [["need", "Needs"], ["type", "Type of business"], ["team", "Team size"], ["current_site", "Current website"], ["booking_now", "Books now via"], ["features", "Features"], ["features_other", "Also needs"], ["style", "Style"], ["colours", "Colours"], ["logo", "Logo"], ["examples", "Sites they like"], ["when", "When"], ["budget", "Budget"], ["extra", "Anything else"], ["contact_pref", "Contact by"]];
    var bn = function (k) { return L.filter(function (b) { return b.status === k; }).length; };
    return segs("briefs", [["new", "New", bn("new"), "ac"], ["contacted", "Contacted", bn("contacted"), "warn"], ["quoted", "Quoted", bn("quoted"), "pu"], ["won", "Won", bn("won"), "ok"], ["lost", "Lost", bn("lost"), "bad"], ["all", "All", L.length, "all"]]) +
      (list.length ? '<div class="list">' + list.map(function (b) {
        return '<details class="item" data-brief="' + b.id + '"' + (sub === b.id ? " open" : "") + "><summary><div><div class=\"ttl\">" + (bref(b) ? '<span class="ref">' + bref(b) + "</span> " : "") + esc(b.business || "No name") + " · " + esc(b.name) + '</div><div class="sub">' + esc(A(b, "need")) + " · " + day(b.created_at) + (A(b, "budget") ? " · " + esc(A(b, "budget")) : "") + "</div></div>" + pill(BTONE[b.status] || "", BLBL[b.status] || b.status) + "</summary>" +
          '<div class="bd">' + kv([["Email", '<a class="link" href="mailto:' + esc(b.email) + '">' + esc(b.email) + "</a>"], ["Phone", b.phone ? '<a class="link" href="tel:' + esc(b.phone) + '">' + esc(b.phone) + "</a>" : "–"]]) +
          '<div class="scroll"><table class="tbl">' + LBL.filter(function (l) { return A(b, l[0]); }).map(function (l) { return '<tr><th style="width:200px">' + l[1] + '</th><td style="white-space:pre-wrap">' + esc(A(b, l[0])) + "</td></tr>"; }).join("") + "</table></div>" +
          (seller() ? '<div class="row"><select class="inp" data-bstatus style="width:auto">' + opts({ new: "New", contacted: "Contacted", quoted: "Quoted", won: "Won", lost: "Lost" }, b.status) + '</select><a class="btn sm" href="#quotes/new/brief:' + b.id + '">Make a quote</a><button class="btn sm" data-bconvert>' + (b.customer_id ? "Customer added" : "Add as customer") + "</button>" + (b.status === "won" ? '<span class="dim small">Their tracker:</span><button class="btn sm' + (b.stage === "building" ? " pri" : "") + '" data-bstage="building">Building</button><button class="btn sm' + (b.stage === "live" ? " pri" : "") + '" data-bstage="live">Live</button>' : "") + "</div>" : "") + "</div></details>";
      }).join("") + "</div>" : '<div class="empty">No briefs here.</div>');
  };

  V.quotes = function (sub) {
    if (sub && sub.indexOf("new") === 0) return quoteEditor(null, sub.split("/")[1]);
    if (sub) { var qq = D.quotes.filter(function (x) { return x.id === sub; })[0]; if (qq) return quoteEditor(qq); }
    var L = D.quotes, list = L.filter(function (x) { return seg.quotes === "all" || (seg.quotes === "open" ? ["draft", "sent", "accepted"].indexOf(x.status) >= 0 : x.status === seg.quotes); });
    var qn = function (k) { return L.filter(function (x) { return x.status === k; }).length; };
    return segs("quotes", [["open", "Open", L.filter(function (x) { return ["draft", "sent", "accepted"].indexOf(x.status) >= 0; }).length, "ac"], ["paid", "Paid", qn("paid"), "ok"], ["declined", "Declined", qn("declined"), "bad"], ["all", "All", L.length, "all"]]) +
      (list.length ? '<div class="list">' + list.map(function (x) { var c = cust(x.customer_id); return '<a class="item" href="#quotes/' + x.id + '"><div class="hd"><div><div class="ttl">' + esc(x.title) + '</div><div class="sub">' + esc(c ? c.business_name : x.to_name || x.to_email) + " · " + day(x.created_at) + '</div></div><div class="row"><b>' + money(x.total_pence, true) + "</b>" + pill(QTONE[x.status] || "", QLBL[x.status] || x.status) + "</div></div></a>"; }).join("") + "</div>" : '<div class="empty">No quotes here.</div>');
  };
  function quoteEditor(x, from) {
    var vd = (D.set && D.set.quote_valid_days) || 30, setupFee = (D.set && D.set.setup_fee_pence) || 14900;
    x = x || { title: "", items: [{ desc: "Setup: branding, domain, loading your services and photos, moving your clients over, testing and a walkthrough", qty: 1, pence: setupFee }], deposit_pct: 50, monthly_pence: 0, notes: "What's included:\n• Your booking website on your own web address\n• Setup and moving your client list over\n• A 15-minute walkthrough when it goes live\n\nTimings: usually live within 2 weeks of the deposit.\nThe monthly plan starts when your site goes live.", status: "draft", to_name: "", to_email: "", customer_id: null, valid_until: new Date(Date.now() + vd * 864e5).toISOString().slice(0, 10) };
    if (!x.id && from) {
      if (from.indexOf("brief:") === 0) { var b = D.briefs.filter(function (y) { return y.id === from.slice(6); })[0]; if (b) { x.brief_id = b.id; x.to_name = b.name; x.to_email = b.email; x.customer_id = b.customer_id; x.title = (b.answers.need || ["Website"]).join(" + ") + " for " + (b.business || b.name) + (bref(b) ? " (" + bref(b) + ")" : "");
        var needs = [].concat(b.answers.need || []).join(" ").toLowerCase(), team = parseInt(b.answers.team, 10) || 1, pl = plan(team > 3 ? "pro" : team > 1 ? "plus" : "starter");
        if (/web/.test(needs) && !/book/.test(needs)) x.items = [{ desc: "Website design and build", qty: 1, pence: 0 }];
        if (/book/.test(needs) && pl) { x.monthly_pence = pl.monthly_pence; x.notes = x.notes.replace("The monthly plan", "The " + pl.name + " plan (" + money(pl.monthly_pence, true) + "/month)"); }
        if (/web/.test(needs) && /book/.test(needs)) x.items.push({ desc: "Extra website pages", qty: 1, pence: 0 }); } }
      else if (from.indexOf("call:") === 0) { var cl = D.calls.filter(function (y) { return y.id === from.slice(5); })[0]; if (cl) { x.to_name = cl.name; x.to_email = cl.email; x.title = "Quote for " + (cl.business || cl.name); x.brief_id = cl.brief_id; } }
      else { var cu = cust(from); if (cu) { x.customer_id = cu.id; x.to_name = cu.contact_name; x.to_email = cu.email; x.title = "Quote for " + cu.business_name; } }
    }
    var ro = !seller() || x.status === "paid";
    var link = x.token ? location.origin + location.pathname.replace(/hq(\.html)?$/, "") + "quote.html?t=" + x.token : "";
    return '<p style="margin-bottom:16px"><a href="#quotes" class="link">← All quotes</a></p>' + (x.signed_name ? '<div class="banner info" style="margin-bottom:16px">Accepted and signed by <b>' + esc(x.signed_name) + "</b>" + (x.signed_at ? " on " + when(x.signed_at) : "") + ".</div>" : "") + '<form class="panel stack" id="qEd"><div class="form2">' +
      '<label class="field full"><span>Title</span><input class="inp" name="title" value="' + esc(x.title) + '" required></label>' +
      '<label class="field"><span>Customer</span><select class="inp" name="customer_id"><option value="">Not a customer yet</option>' + D.cust.map(function (c) { return '<option value="' + c.id + '"' + (c.id === x.customer_id ? " selected" : "") + ">" + esc(c.business_name) + "</option>"; }).join("") + "</select></label>" +
      '<label class="field"><span>Their name</span><input class="inp" name="to_name" value="' + esc(x.to_name) + '"></label>' +
      '<label class="field"><span>Their email</span><input class="inp" name="to_email" type="email" value="' + esc(x.to_email) + '"></label>' +
      '<label class="field"><span>Valid until</span><input class="inp" type="date" name="valid_until" value="' + (x.valid_until || "") + '"></label></div>' +
      '<div class="scroll"><table class="tbl" id="qItems"><thead><tr><th>Item</th><th style="width:90px">Qty</th><th style="width:140px">Price £</th><th style="width:110px">Total</th><th style="width:60px"></th></tr></thead><tbody>' +
      x.items.map(itemRow).join("") + '</tbody></table></div><div class="row between"><button type="button" class="btn sm" id="qAdd">+ Add a line</button> <button type="button" class="btn sm" data-qdisc="contract">Setup (12-month)</button> <button type="button" class="btn sm" data-qdisc="annual">Setup (yearly)</button><label class="small" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="qPro"> Max plan</label> <button type="button" class="btn sm" data-qdisc="monthly">Setup (monthly)</button><b id="qTot" style="font-family:var(--h);font-size:24px"></b></div>' +
      '<div class="form2"><label class="field"><span>Deposit %</span><input class="inp" type="number" name="deposit_pct" min="0" max="100" value="' + x.deposit_pct + '"></label><label class="field"><span>Then monthly £ (optional)</span><input class="inp" name="monthly" inputmode="decimal" value="' + pounds(x.monthly_pence) + '"></label>' +
      '<label class="field full"><span>Notes they\'ll see (what\'s included, timings…)</span><textarea class="inp" name="notes">' + esc(x.notes) + "</textarea></label></div>" +
      (link ? '<div class="banner info row between">Their link: <a class="link" href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link) + '</a><a class="btn sm" href="' + esc(link) + '&print=1" target="_blank" rel="noopener">View / save as PDF</a></div>' : "") +
      (ro ? "" : '<div class="row"><button class="btn pri" name="save">Save draft</button><button type="button" class="btn" id="qSend">Save &amp; email to them</button>' + (x.id && admin() ? '<button type="button" class="btn danger" id="qDel">Delete</button>' : "") + '<span class="msg" id="qMsg"></span></div>') + "</form>";
  }
  function itemRow(i) { return '<tr><td><input class="inp" data-k="desc" value="' + esc(i.desc) + '" placeholder="e.g. 5-page website"></td><td><input class="inp" data-k="qty" type="number" min="1" value="' + (+i.qty || 1) + '"></td><td><input class="inp" data-k="pence" inputmode="decimal" value="' + pounds(i.pence) + '"></td><td data-t style="padding-top:24px"></td><td><button type="button" class="btn sm" data-rm aria-label="Remove line">×</button></td></tr>'; }
  function bindQuote(sub) {
    var f = $("#qEd"); if (!f) return;
    var existing = sub && sub.indexOf("new") !== 0 ? D.quotes.filter(function (x) { return x.id === sub; })[0] : null;
    var fromBrief = null; if (!existing && sub) { var fr = sub.split("/")[1] || ""; if (fr.indexOf("brief:") === 0) fromBrief = fr.slice(6); else if (fr.indexOf("call:") === 0) { var cl = D.calls.filter(function (y) { return y.id === fr.slice(5); })[0]; fromBrief = cl && cl.brief_id; } }
    function items() { return $$("#qItems tbody tr", f).map(function (tr) { return { desc: $('[data-k="desc"]', tr).value.trim(), qty: Math.max(1, +$('[data-k="qty"]', tr).value || 1), pence: pence($('[data-k="pence"]', tr).value) }; }).filter(function (i) { return i.desc || i.pence; }); }
    function tot() { var t = 0; $$("#qItems tbody tr", f).forEach(function (tr) { var v = (Math.max(1, +$('[data-k="qty"]', tr).value || 1)) * pence($('[data-k="pence"]', tr).value); t += v; $("[data-t]", tr).textContent = money(v, true); }); $("#qTot").textContent = "Total " + money(t, true); }
    f.addEventListener("input", tot); tot();
    $$("[data-qdisc]", f).forEach(function (bt) { bt.onclick = function () {
      var annual = bt.dataset.qdisc === "annual", term = annual ? "prepaid" : bt.dataset.qdisc === "monthly" ? "monthly" : "contract12", pro = $("#qPro") && $("#qPro").checked, st = D.set || {}, pct = J.setupPct(pro ? "pro" : "plus", term, st), full = st.setup_fee_pence || 14900;
      var tr = $$("#qItems tbody tr", f).filter(function (r) { return /^setup/i.test($('[data-k="desc"]', r).value); })[0];
      if (!tr) { $("#qItems tbody").insertAdjacentHTML("afterbegin", itemRow({ desc: "Setup", qty: 1, pence: full })); tr = $("#qItems tbody tr"); }
      $('[data-k="pence"]', tr).value = pounds(Math.round(full * (100 - pct) / 100));
      $('[data-k="desc"]', tr).value = "Setup: branding, domain, loading your services and photos, moving your clients over, testing and a walkthrough" + (pct ? " (" + (pct >= 100 ? "free" : pct + "% off") + " with " + (pro ? "Max" : "your plan") + (term === "prepaid" ? " paid yearly" : term === "contract12" ? " on a 12-month contract" : "") + ", usually " + money(full) + ")" : "");
      tot(); J.toast(pct ? (pct >= 100 ? "Setup free" : pct + "% setup discount applied") : "Full setup price"); }; });
    $("#qAdd") && ($("#qAdd").onclick = function () { $("#qItems tbody").insertAdjacentHTML("beforeend", itemRow({ desc: "", qty: 1, pence: 0 })); });
    f.addEventListener("click", function (e) { if (e.target.closest("[data-rm]")) { e.target.closest("tr").remove(); tot(); } });
    async function save(send) {
      var row = { title: f.title.value.trim() || "Quote", customer_id: f.customer_id.value || null, to_name: f.to_name.value.trim(), to_email: f.to_email.value.trim(), valid_until: f.valid_until.value || null, items: items(), deposit_pct: +f.deposit_pct.value || 0, monthly_pence: pence(f.monthly.value), notes: f.notes.value };
      if (!existing && fromBrief) row.brief_id = fromBrief;
      var saved;
      try { saved = existing ? (await q(sb.from("hq_quotes").update(row).eq("id", existing.id).select()))[0] : (await q(sb.from("hq_quotes").insert(row).select()))[0]; } catch (x) { $("#qMsg").className = "msg err"; $("#qMsg").textContent = x.message; return; }
      if (send) { var r = await J.call("hq-public", { action: "send_quote", quote_id: saved.id }); if (r.error) { J.toast("Saved, but not emailed: " + r.error.message); } else J.toast(r.data.emailed ? "Emailed to " + row.to_email : "Marked as sent. Copy the link and send it."); }
      else J.toast("Saved");
      if (row.brief_id) sb.from("hq_briefs").update({ status: "quoted" }).eq("id", row.brief_id).then(function () {});
      reload("quotes/" + saved.id);
    }
    f.onsubmit = function (e) { e.preventDefault(); save(false); };
    $("#qSend") && ($("#qSend").onclick = function () { if (!f.to_email.value.trim() && !f.customer_id.value) { $("#qMsg").className = "msg err"; $("#qMsg").textContent = "Add their email first."; return; } save(true); });
    $("#qDel") && ($("#qDel").onclick = async function () { if (!confirm("Delete this quote?")) return; await q(sb.from("hq_quotes").delete().eq("id", existing.id)); reload("quotes"); });
  }

  V.invoices = function () {
    var L = D.inv || [];
    return incomeChart(L) + (L.length ? '<div class="row" style="justify-content:flex-end;margin:0 0 12px"><button type="button" class="btn sm" id="invCsv">Download for your accountant (CSV)</button></div>' : "") + (L.length ? '<div class="scroll panel" style="padding:10px 20px"><table class="tbl"><thead><tr><th>Customer</th><th>Invoice</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>' + L.map(function (i) { var c = cust(i.customer_id); return "<tr><td>" + esc(c ? c.business_name : "–") + "</td><td>" + esc(i.number || i.description) + "</td><td>" + day(i.paid_at || i.due_date || i.created_at) + "</td><td>" + money(i.amount_pence, true) + "</td><td>" + pill({ paid: "ok", open: "warn", failed: "bad", void: "" }[i.status], { paid: "Paid", open: "Open", failed: "Failed", void: "Void" }[i.status] || i.status) + "</td><td>" + (i.url ? '<a class="link" target="_blank" rel="noopener" href="' + esc(i.url) + '">View</a>' : "") + "</td></tr>"; }).join("") + "</tbody></table></div>" : '<div class="empty">No invoices yet. They appear here automatically when Stripe bills your customers.</div>');
  };

  // Overview graphs: income, pipeline and where the money comes from
  function ovCharts() {
    var bars = function (rows, unit) { var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1])); return rows.map(function (r) { return '<div class="hbar"><span class="hl">' + esc(r[0]) + '</span><span class="ht"><i class="t-' + (r[2] || "ac") + '" style="width:' + Math.max(2, Math.round(r[1] / max * 100)) + '%"></i></span><b>' + (unit === "£" ? money(r[1], true) : r[1]) + "</b></div>"; }).join(""); };
    var bk = ["new", "contacted", "quoted", "won", "lost"].map(function (k) { return [BLBL[k], D.briefs.filter(function (b) { return b.status === k; }).length, BTONE[k]]; });
    var won = D.briefs.filter(function (b) { return b.status === "won"; }).length, closed = won + D.briefs.filter(function (b) { return b.status === "lost"; }).length;
    var byPlan = {}; D.cust.forEach(function (c) { if (c.category !== "paying") return; var n = c.custom_plan ? (c.custom_name || "Custom") : ((plan(c.plan_id) || {}).name || "Other"); byPlan[n] = (byPlan[n] || 0) + (+c.monthly_pence || 0); });
    var pr = Object.keys(byPlan).map(function (k) { return [k, byPlan[k], "ok"]; }).sort(function (a, b) { return b[1] - a[1]; });
    return (D.inv ? incomeChart(D.inv) : "") + '<div class="ovcharts"><div class="panel"><div class="row between"><b>Sales pipeline</b><span class="dim small">' + (closed ? Math.round(won / closed * 100) + "% of decided briefs won" : "No decisions yet") + "</span></div>" + bars(bk) + '</div><div class="panel"><div class="row between"><b>Monthly income by plan</b><span class="dim small">' + money(pr.reduce(function (a, r) { return a + r[1]; }, 0), true) + "/mo</span></div>" + (pr.length ? bars(pr, "£") : '<p class="dim small">No paying customers yet.</p>') + "</div></div>";
  }
  function incomeChart(L) {
    var now = new Date(), months = [];
    for (var i = 11; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ k: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), l: d.toLocaleDateString("en-GB", { month: "short" }), v: 0 }); }
    L.forEach(function (x) { if (x.status !== "paid") return; var k = String(x.paid_at || x.created_at).slice(0, 7), m = months.filter(function (y) { return y.k === k; })[0]; if (m) m.v += +x.amount_pence || 0; });
    var max = Math.max.apply(null, months.map(function (m) { return m.v; }).concat([1])), total = months.reduce(function (a, m) { return a + m.v; }, 0), W = 720, H = 200, bw = W / 12;
    return '<div class="panel" style="margin-bottom:20px"><div class="row between"><b>Income, last 12 months</b><span class="dim small">' + money(total) + " paid</span></div>" +
      '<svg viewBox="0 0 ' + W + " " + (H + 30) + '" style="width:100%;height:auto;margin-top:14px" role="img" aria-label="Monthly income chart">' + months.map(function (m, i) { var h = Math.round(m.v / max * H), x = i * bw + 8; return '<rect x="' + x + '" y="' + (H - h) + '" width="' + (bw - 16) + '" height="' + Math.max(h, m.v ? 2 : 0) + '" rx="6" fill="var(--ac)"><title>' + m.l + ": " + money(m.v) + "</title></rect>" + (m.v ? '<text x="' + (x + (bw - 16) / 2) + '" y="' + (H - h - 6) + '" text-anchor="middle" font-size="11" fill="#9aa3bd">£' + Math.round(m.v / 100) + "</text>" : "") + '<text x="' + (x + (bw - 16) / 2) + '" y="' + (H + 20) + '" text-anchor="middle" font-size="12" fill="#9aa3bd">' + m.l + "</text>"; }).join("") + "</svg></div>";
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest("#invCsv")) return;
    var qv = function (v) { var s = String(v == null ? "" : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var rows = [["Date", "Invoice", "Customer", "Description", "Amount (GBP)", "Status", "Paid on"]].concat((D.inv || []).map(function (x) { var c = cust(x.customer_id); return [String(x.created_at).slice(0, 10), x.number, c ? c.business_name : "", x.description, ((+x.amount_pence || 0) / 100).toFixed(2), x.status, x.paid_at ? String(x.paid_at).slice(0, 10) : ""]; }));
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(function (r) { return r.map(qv).join(","); }).join("\r\n")], { type: "text/csv" })); a.download = "je-design-invoices-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  });
  V.messages = function () {
    var by = {}; D.msgs.forEach(function (m) { (by[m.customer_id] = by[m.customer_id] || []).push(m); });
    var ids = Object.keys(by).sort(function (a, b) { var la = by[a][by[a].length - 1], lb = by[b][by[b].length - 1]; return new Date(lb.created_at) - new Date(la.created_at); });
    return ids.length ? '<div class="list">' + ids.map(function (id) { var c = cust(id) || { business_name: "Deleted customer" }, last = by[id][by[id].length - 1], unread = by[id].filter(function (m) { return m.from_customer && !m.read_at; }).length; return '<a class="item' + (unread ? " flag" : "") + '" href="#customers/' + id + '/msgs"><div class="hd"><div><div class="ttl">' + esc(c.business_name) + (unread ? ' <span class="pill ac">' + unread + " new</span>" : "") + '</div><div class="sub">' + (last.from_customer ? "" : "You: ") + esc(last.body.slice(0, 90)) + (last.kind !== "message" ? " · " + last.kind.replace("_", " ") : "") + '</div></div><span class="dim small">' + day(last.created_at, { day: "numeric", month: "short" }) + "</span></div></a>"; }).join("") + "</div>" : '<div class="empty">No messages yet.</div>';
  };

  V.staff = function () {
    return '<div class="list">' + D.staff.map(function (s) {
      var locked = s.role === "owner" && ME.role !== "owner";
      return '<div class="item"><div class="hd" style="cursor:default"><div><div class="ttl">' + esc(s.name || s.email) + (s.user_id === ME.user_id ? " (you)" : "") + '</div><div class="sub">' + esc(s.email) + (s.active ? "" : " · switched off") + '</div>' + (locked ? "" : '<input class="inp stitle" data-stitle="' + s.user_id + '" value="' + esc(s.title || "") + '" placeholder="Title clients see, e.g. Founder" aria-label="Title clients see" maxlength="60">') + (admin() ? '<div class="sflags"><label class="row small"><input type="checkbox" data-sflag="takes_calls" data-u="' + s.user_id + '"' + (s.takes_calls !== false ? " checked" : "") + '> Takes calls</label>' + (s.role === "owner" || s.role === "admin" ? '<span class="dim small">Can hand out calls</span>' : '<label class="row small"><input type="checkbox" data-sflag="lead" data-u="' + s.user_id + '"' + (s.lead ? " checked" : "") + "> Team leader (can hand out calls)</label>") + "</div>" : "") + '</div><div class="row">' +
        (locked || s.user_id === ME.user_id ? pill("ac", ROLE[s.role]) : '<select class="inp" data-srole="' + s.user_id + '" style="width:auto;min-height:40px">' + opts(ME.role === "owner" ? ROLE : { admin: "Admin", sales: "Sales", support: "Support" }, s.role) + "</select>" + '<button class="btn sm" data-sact="' + s.user_id + '">' + (s.active ? "Switch off" : "Switch on") + "</button>") + "</div></div></div>";
    }).join("") + "</div>" +
      '<div class="hmodal" id="addSM" hidden><form class="panel stack hmodal-c" id="addS" role="dialog" aria-modal="true" aria-label="Add a team member"><div class="row between"><h2 class="h3" style="margin:0">Add a team member</h2><button type="button" class="btn sm" data-closem aria-label="Close">×</button></div><div class="form2"><label class="field"><span>Name</span><input class="inp" name="name" required></label><label class="field"><span>Email</span><input class="inp" name="email" type="email" required></label><label class="field"><span>Role</span><select class="inp" name="role">' + opts(ME.role === "owner" ? ROLE : { admin: "Admin", sales: "Sales", support: "Support" }, "support") + '</select></label><label class="field"><span>Temporary password</span><input class="inp" name="password" minlength="8" required value="' + Math.random().toString(36).slice(2, 10) + '"></label></div>' +
      '<div class="panel" style="padding:16px"><p class="small mute"><b>Owner:</b> everything, and only an owner can manage owners. <b>Admin:</b> everything except owners. <b>Sales:</b> customers, briefs, calls and quotes, but can\'t change billing or delete. <b>Support:</b> sees customers and their sites, changes site switches, no money.</p></div>' +
      '<div class="row"><button class="btn pri">Add</button><span class="msg" id="sMsg"></span></div></form></div>';
  };

  V.settings = function () {
    var s = D.set;
    function sec(id, title, sub, body) { return '<details class="hsec" data-sec="' + id + '"' + (seg["s_" + id] ? " open" : "") + '><summary><span><b>' + title + '</b><span class="sub">' + sub + '</span></span></summary><div class="bd">' + body + "</div></details>"; }
    return '<form id="planF">' + sec("plans", "Plans", "Prices, staff included, and what shows on your website",
        '<p class="dim small" style="margin:0">Changing a price here doesn\'t change what existing customers pay.</p>' +
      D.plans.map(function (p) { return '<div class="form2 planrow" data-plan="' + p.id + '"><label class="field"><span>Name</span><input class="inp" data-k="name" value="' + esc(p.name) + '"></label><label class="field"><span>£ per month</span><input class="inp" data-k="price" value="' + pounds(p.monthly_pence) + '"></label><label class="field"><span>Website changes a month</span><input class="inp" data-k="edits_per_month" type="number" min="0" max="50" value="' + (p.edits_per_month == null ? "" : p.edits_per_month) + '"></label><label class="field"><span>Staff included</span><input class="inp" data-k="max_staff" type="number" min="1" max="500" value="' + (p.max_staff || "") + '" placeholder="No limit"></label><label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" data-k="is_public"' + (p.is_public ? " checked" : "") + "> Show on website</label><label class=\"field full\"><span>Description</span><input class=\"inp\" data-k=\"blurb\" value=\"" + esc(p.blurb) + '"></label></div>'; }).join("") +
        '<div class="row"><button class="btn pri">Save plans</button></div>') + "</form>" +
      // What's in each plan: one switch per feature per plan
      '<form id="featF">' + sec("feats", "What's in each plan", "Switch features on or off for Solo, Team and Team+",
        '<p class="dim small" style="margin:0">This is what a customer gets when you put them on a plan. Paid add-ons (texts, accountant reports, hiding the badge) are set on each customer.</p>' +
        '<div class="scroll"><table class="pm"><thead><tr><th></th>' + D.plans.map(function (p) { return "<th>" + esc(p.name) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        FGROUPS.filter(function (g) { return g[0] !== "Add-ons"; }).map(function (g) {
          return '<tr class="pm-g"><th colspan="' + (D.plans.length + 1) + '">' + esc(g[0]) + "</th></tr>" + g[1].map(function (x) {
            return '<tr><th><b>' + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></th>" + D.plans.map(function (p) { return '<td><label class="pm-c" aria-label="' + esc(x[1] + " on " + p.name) + '"><input type="checkbox" class="tg" data-pf="' + p.id + '" data-k="' + x[0] + '"' + (featOn(p.features || {}, x) ? " checked" : "") + '><span class="tgk" aria-hidden="true"></span></label></td>'; }).join("") + "</tr>";
          }).join("");
        }).join("") + "</tbody></table></div>" +
        (function () { var n = D.cust.filter(function (c) { return c.plan_id && c.site_url && c.category !== "prospect"; }).length; return n ? '<label class="row small"><input type="checkbox" name="push" checked> Also update the ' + n + " customer site" + (n === 1 ? "" : "s") + " on these plans (their add-ons stay as they are)</label>" : ""; })() +
        '<div class="row"><button class="btn pri">Save what\'s in each plan</button><span class="msg" id="featMsg"></span></div>') + "</form>" +
      '<form id="setF">' +
      sec("co", "Company &amp; legal", "JE Group Ltd, trading as JE Design. Shown in the footer, quotes and emails",
        '<div class="form2">' +
      '<label class="field"><span>Legal company name</span><input class="inp" name="business_name" value="' + esc(s.business_name) + '"></label>' +
      ("trading_name" in s ? '<label class="field"><span>Trading name</span><input class="inp" name="trading_name" value="' + esc(s.trading_name) + '"></label>' : "") +
      '<label class="field"><span>Company number</span><input class="inp" name="company_number" value="' + esc(s.company_number) + '"></label>' +
      ("registered_office" in s ? '<label class="field"><span>Registered office address</span><input class="inp" name="registered_office" value="' + esc(s.registered_office) + '" placeholder="As on Companies House"></label>' +
      '<label class="field"><span>Registered in</span><select class="inp" name="registered_in">' + ["England and Wales", "Wales", "Scotland", "Northern Ireland"].map(function (o) { return "<option" + (s.registered_in === o ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select></label>" : "") +
        "</div>") +
      sec("me", "Your contact details &amp; alerts", "Where call and brief alerts go",
        '<div class="form2">' +
      '<label class="field"><span>Your email (for alerts)</span><input class="inp" name="owner_email" type="email" value="' + esc(s.owner_email) + '"></label>' +
      '<label class="field"><span>Your mobile (for text alerts)</span><input class="inp" name="owner_phone" value="' + esc(s.owner_phone) + '"></label>' +
      ("contact_email" in s ? '<label class="field"><span>Public email <span class="dim">shown on your website</span></span><input class="inp" name="contact_email" type="email" value="' + esc(s.contact_email) + '" placeholder="hello@je-design.co.uk"></label><label class="field"><span>Public phone <span class="dim">optional, shown on your website</span></span><input class="inp" name="contact_phone" value="' + esc(s.contact_phone) + '"></label><label class="field"><span>WhatsApp Business link <span class="dim">best: your short link from WhatsApp Business → Business tools → Short link, so no number is shown. Adds a WhatsApp button</span></span><input class="inp" name="whatsapp" value="' + esc(s.whatsapp) + '" placeholder="https://wa.me/message/… or 07…"></label>' : "") +
      ("social" in s ? '<div class="field full"><span>Social media <span class="dim">paste your profile links. They show as icons in the website footer and on the contact page</span></span><div class="form2">' + SOCIAL.map(function (x) { return '<label class="field"><span>' + x[1] + '</span><input class="inp" name="soc_' + x[0] + '" type="url" value="' + esc((s.social || {})[x[0]] || "") + '" placeholder="' + x[2] + '"></label>'; }).join("") + "</div></div>" : "") +
        '</div><p class="small dim" style="margin:0">Alert me when someone books a call or sends a brief:</p>' + '<div class="row"><label class="row small"><input type="checkbox" name="notify_email"' + (s.notify_email ? " checked" : "") + '> Email me</label><label class="row small"><input type="checkbox" name="notify_text"' + (s.notify_text ? " checked" : "") + "> Text me</label></div>") +
      sec("look", "Website", "Accent colour and Google", '<div class="row"><input type="color" name="accent" value="' + esc(s.accent || "#7c8cff") + '" style="width:64px;height:48px;border:0;background:none;padding:0;cursor:pointer" aria-label="Accent colour">' + ["#7c8cff", "#3ee0b5", "#ff7a59", "#c792ff", "#ffb020"].map(function (c) { return '<button type="button" class="btn sm" data-col="' + c + '" style="background:' + c + ";border-color:" + c + ';width:40px;padding:0" aria-label="' + c + '"></button>'; }).join("") + '<span class="dim small">Changes the whole JE Design website straight away.</span></div>' + (("search_visible" in s ? '<label class="row small"><input type="checkbox" name="search_visible"' + (s.search_visible ? " checked" : "") + '> Show je-design.co.uk on Google</label><p class="dim small">Off = hidden from search engines. Turn on when you\'re ready to launch; Google usually picks it up within a few days to a couple of weeks.</p>' : ""))) +
      sec("price", "Pricing defaults", "Contract discount, upfront deal, setup fee, texts", '<div class="form2"><label class="field"><span>12-month contract discount %</span><input class="inp" type="number" name="contract_discount_pct" min="0" max="50" value="' + s.contract_discount_pct + '"></label><label class="field"><span>12 months upfront: months free</span><input class="inp" type="number" name="prepaid_months_free" min="0" max="6" value="' + (s.prepaid_months_free == null ? 2 : s.prepaid_months_free) + '"></label><label class="field"><span>Standard setup fee £</span><input class="inp" name="setup" value="' + pounds(s.setup_fee_pence) + '"></label><label class="field"><span>Texts add-on £/month</span><input class="inp" name="texts" value="' + pounds(s.texts_addon_pence) + '"></label><label class="field"><span>Remove badge £/month</span><input class="inp" name="nobadge" value="' + pounds(s.nobadge_addon_pence == null ? 200 : s.nobadge_addon_pence) + '"></label><label class="field"><span>Reports add-on £/month</span><input class="inp" name="reports" value="' + pounds(s.reports_addon_pence == null ? 500 : s.reports_addon_pence) + '"></label><label class="field"><span>Setup discount: 12-month %</span><input class="inp" type="number" name="setup_disc_contract_pct" min="0" max="100" value="' + (s.setup_disc_contract_pct == null ? 25 : s.setup_disc_contract_pct) + '"></label><label class="field"><span>Setup discount: Annual %</span><input class="inp" type="number" name="setup_disc_annual_pct" min="0" max="100" value="' + (s.setup_disc_annual_pct == null ? 50 : s.setup_disc_annual_pct) + '"></label><label class="field"><span>Quotes valid for (days)</span><input class="inp" type="number" name="quote_valid_days" min="1" max="365" value="' + (s.quote_valid_days || 30) + '"></label></div>') +
      '<div class="hsave"><button class="btn pri">Save settings</button></div></form>';
  };

  // ---------- routing ----------
  var TITLES = { overview: "Overview", customers: "Customers", calls: "Calls", availability: "My availability", briefs: "Briefs", quotes: "Quotes", invoices: "Invoices", messages: "Messages", staff: "Staff", settings: "Settings" };
  function route() {
    var parts = (location.hash || "#overview").slice(1).split("/"), v = parts[0], sub = parts.slice(1).join("/");
    if (!V[v] || ($('[data-v="' + v + '"]') || {}).hidden) v = "overview";
    $$(".side a.tab[data-v]").forEach(function (a) { if (a.dataset.v === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("#hTitle").textContent = TITLES[v];
    $("#hActs").innerHTML = v === "customers" && seller() ? '<button class="btn pri sm" id="addCB">+ Add customer</button>' : v === "quotes" && seller() && !sub ? '<a class="btn pri sm" href="#quotes/new">+ New quote</a>' : v === "staff" ? '<button class="btn pri sm" id="addSB">+ Add team member</button>' : "";
    view.innerHTML = V[v](v === "quotes" ? sub : parts[1]);
    if (v === "quotes") bindQuote(sub);
    if (v === "customers" && parts[1]) { var it = $('[data-c="' + parts[1] + '"]'); if (it) { it.scrollIntoView({ block: "start" }); if (parts[2]) custAction(cust(parts[1]), parts[2], it); } }
    if (v === "briefs" && parts[1]) { var bi = $('[data-brief="' + parts[1] + '"]'); if (bi) bi.scrollIntoView({ block: "start" }); }
    var asb = $("#addSB"); if (asb) asb.onclick = function () { var m = $("#addSM"); m.hidden = false; var n = $("#addS [name=name]"); if (n) n.focus(); };
    var ac = $("#addCB"); if (ac) ac.onclick = function () { if ($("#addC")) return; view.insertAdjacentHTML("afterbegin", addCustomerForm()); var f = $("#addC"); $("[data-x]", f).onclick = function () { f.remove(); }; f.onsubmit = async function (e) { e.preventDefault(); var row = { business_name: f.business_name.value.trim(), contact_name: f.contact_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() }; if (f.category) { row.category = f.category.value; row.status = row.category === "prospect" ? "lead" : "setup"; } else { row.category = "prospect"; row.status = "lead"; } var r = await q(sb.from("hq_customers").insert(row).select()); J.toast("Added"); reload("customers/" + r[0].id + "/edit"); }; };
  }
  async function reload(to) { await loadAll(); if (to && location.hash !== "#" + to) location.hash = to; else route(); }
  window.addEventListener("hashchange", route);
  document.addEventListener("toggle", function (e) { var g = e.target; if (g.matches && g.matches("details.grp")) seg["g_" + g.dataset.grp] = g.open; if (g.matches && g.matches("details.hsec")) seg["s_" + g.dataset.sec] = g.open; }, true);
  document.addEventListener("input", function (e) { if (e.target.id === "cSearch") { seg.cq = e.target.value; clearTimeout(window.__cs); window.__cs = setTimeout(function () { var pos = e.target.selectionStart; route(); var n = $("#cSearch"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, 250); } });

  // ---------- one click handler for everything ----------
  view.addEventListener("click", async function (e) {
    var t = e.target;
    var sg = t.closest(".seg button"); if (sg) { seg[sg.parentNode.dataset.seg] = sg.dataset.k; route(); return; }
    var ca = t.closest("[data-a]"); if (ca && ca.closest("[data-c]") && !ca.closest("form")) { e.preventDefault(); var item = ca.closest("[data-c]"); custAction(cust(item.dataset.c), ca.dataset.a, item); return; }
    var csl = t.closest("[data-csel]"); if (csl) { seg.csel = seg.csel === csl.dataset.csel ? null : csl.dataset.csel; route(); var cc = $("[data-call]"); if (cc && seg.csel) cc.scrollIntoView({ behavior: "smooth", block: "nearest" }); return; }
    var cdy = t.closest("[data-cday]"); if (cdy) { seg.cday = cdy.dataset.cday || null; seg.csel = null; route(); return; }
    var cs = t.closest("[data-cs]"); if (cs) { var id = cs.closest("[data-call]").dataset.call; if (cs.dataset.cs === "cancelled" && !confirm("Cancel this call? We'll email them to let them know.")) return; await q(sb.from("hq_calls").update({ status: cs.dataset.cs }).eq("id", id)); if (cs.dataset.cs === "cancelled") J.call("hq-public", { action: "call_cancelled", call_id: id }); reload(); return; }
    var bc = t.closest("[data-bconvert]"); if (bc) { var b = D.briefs.filter(function (x) { return x.id === bc.closest("[data-brief]").dataset.brief; })[0]; if (b.customer_id) { location.hash = "customers/" + b.customer_id; return; } var nc = await q(sb.from("hq_customers").insert({ business_name: b.business || b.name, contact_name: b.name, email: b.email, phone: b.phone, category: "prospect", status: "lead", notes: "From brief " + day(b.created_at) }).select()); await q(sb.from("hq_briefs").update({ customer_id: nc[0].id, status: b.status === "new" ? "contacted" : b.status }).eq("id", b.id)); J.toast("Added as a prospect"); reload("customers/" + nc[0].id); return; }
    if (t.closest("#reqCallB")) { var box = $("#reqCallBox"); if (!$("#reqF")) { box.innerHTML = reqForm(); var rf = $("#reqF"); var tog = function () { $$("[data-new]", rf).forEach(function (x) { x.hidden = !!rf.customer_id.value; }); }; rf.customer_id.onchange = tog; tog(); rf.name.focus(); } return; }
    if (t.closest("#reqF [data-x]")) { $("#reqCallBox").innerHTML = ""; return; }
    var rcp = t.closest("[data-reqcopy]"); if (rcp) { try { await navigator.clipboard.writeText(rcp.dataset.reqcopy); J.toast("Link copied"); } catch (x) { prompt("Copy this link:", rcp.dataset.reqcopy); } return; }
    var ed = t.closest("[data-editdone]"); if (ed) { var mm = D.msgs.filter(function (x) { return x.id === ed.dataset.editdone; })[0]; await q(sb.from("hq_messages").update({ done_at: new Date().toISOString(), read_at: new Date().toISOString() }).eq("id", ed.dataset.editdone)); await q(sb.from("hq_messages").insert({ customer_id: mm.customer_id, body: "Done: " + (mm.body.length > 120 ? mm.body.slice(0, 120) + "…" : mm.body), from_customer: false })); J.call("hq-public", { action: "notify_customer", customer_id: mm.customer_id }); J.toast("Marked done, and they've been told"); reload("customers/" + mm.customer_id); return; }
    var rqx = t.closest("[data-reqx]"); if (rqx) { if (!confirm("Cancel this call request? The link will stop working.")) return; await q(sb.from("hq_call_requests").update({ status: "cancelled" }).eq("id", rqx.dataset.reqx)); reload(); return; }
    var dh = t.closest("[data-delhour]"); if (dh) { await q(sb.from("hq_hours").delete().eq("id", dh.dataset.delhour)); reload(); return; }
    var db = t.closest("[data-delblock]"); if (db) { await q(sb.from("hq_blocks").delete().eq("id", db.dataset.delblock)); reload(); return; }
    var col = t.closest("[data-col]"); if (col) { var inp = $('#setF [name="accent"]'); inp.value = col.dataset.col; J.setAccent(col.dataset.col); return; }
    if (t.closest("[data-closem]") || t.classList.contains("hmodal")) { var hm = t.closest(".hmodal"); if (hm) hm.hidden = true; return; }
    var sa = t.closest("[data-sact]"); if (sa) { var st = D.staff.filter(function (x) { return x.user_id === sa.dataset.sact; })[0]; try { await q(sb.from("hq_staff").update({ active: !st.active }).eq("user_id", st.user_id)); } catch (x) { return; } reload(); return; }
  });
  view.addEventListener("change", async function (e) {
    var t = e.target;
    if (t.matches("[data-bstage]")) { var bb = t.closest("[data-brief]").dataset.brief, cur = (D.briefs.filter(function (x) { return x.id === bb; })[0] || {}).stage; await q(sb.from("hq_briefs").update({ stage: cur === t.dataset.bstage ? null : t.dataset.bstage }).eq("id", bb)); J.toast("Their tracker is updated"); await loadAll(); render(); return; }
    if (t.matches("[data-bstatus]")) { await q(sb.from("hq_briefs").update({ status: t.value }).eq("id", t.closest("[data-brief]").dataset.brief)); J.toast("Updated"); await loadAll(); return; }
    if (t.matches("[data-cdate]")) { if (t.value) { seg.cday = t.value; seg.csel = null; route(); } return; }
    if (t.matches("[data-hwho]")) { seg.hwho = t.value; route(); return; }
    if (t.matches("[data-sflag]")) { var fl = {}; fl[t.dataset.sflag] = t.checked; try { await q(sb.from("hq_staff").update(fl).eq("user_id", t.dataset.u)); J.toast("Saved"); } catch (x) { t.checked = !t.checked; return; } reload(); return; }
    if (t.matches("[data-stitle]")) { try { await q(sb.from("hq_staff").update({ title: t.value.trim() }).eq("user_id", t.dataset.stitle)); J.toast("Title saved"); } catch (x) {} return; }
    if (t.matches("[data-host]")) {
      var hid = t.value || null, cid = t.dataset.host;
      try { await q(sb.from("hq_calls").update({ host_id: hid }).eq("id", cid)); } catch (x) { return; }
      if (hid) { var r = await J.call("hq-public", { action: "call_assigned", call_id: cid }); J.toast(r.error ? "Assigned, but the email didn't send" : "Assigned. They've been emailed who it's with"); } else J.toast("Unassigned");
      reload(); return;
    }
    if (t.matches("[data-srole]")) { try { await q(sb.from("hq_staff").update({ role: t.value }).eq("user_id", t.dataset.srole)); J.toast("Role changed"); } catch (x) {} reload(); return; }
    if (t.matches('#setF [name="accent"]')) J.setAccent(t.value);
  });
  view.addEventListener("submit", async function (e) {
    var f = e.target;
    if (f.id === "reqF") {
      e.preventDefault(); var m = $("[data-m]", f);
      if (!f.by_email.checked && !f.by_text.checked && !f.customer_id.value) { m.className = "msg err"; m.textContent = "Pick email or text."; return; }
      m.className = "msg"; m.textContent = "Sending…";
      var r = await J.call("hq-public", { action: "call_request", customer_id: f.customer_id.value || null, name: f.name.value.trim(), business: f.business.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), note: f.note.value.trim(), by_email: f.by_email.checked, by_text: f.by_text.checked });
      if (r.error) { m.className = "msg err"; m.textContent = r.error.message; return; }
      J.toast(r.data.warn || "Request sent"); seg.calls = "requests"; reload("calls"); return;
    }
    if (f.id === "addHour") { e.preventDefault(); var a = mins(f.a.value), b = mins(f.b.value); if (b <= a) return J.toast("End time must be after start"); await q(sb.from("hq_hours").insert({ weekday: +f.d.value, start_min: a, end_min: b, user_id: f.dataset.u || ME.user_id })); reload(); }
    if (f.id === "addBlock") { e.preventDefault(); if (f.b.value < f.a.value) return J.toast("End date is before the start"); var s = new Date(f.a.value + "T00:00:00"), en = new Date(f.b.value + "T00:00:00"); en.setDate(en.getDate() + 1); await q(sb.from("hq_blocks").insert({ starts_at: s.toISOString(), ends_at: en.toISOString(), reason: f.r.value.trim(), user_id: f.all && f.all.checked ? null : (f.dataset.u || ME.user_id) })); J.toast("Time off booked"); reload(); }
    if (f.id === "callSet") { e.preventDefault(); await q(sb.from("hq_settings").update({ call_minutes: +f.call_minutes.value || 30, min_notice_hours: +f.min_notice_hours.value || 0, days_ahead: +f.days_ahead.value || 28, meet_link: f.meet_link.value.trim() }).eq("id", 1)); J.toast("Saved"); reload(); }
    if (f.id === "setF") { e.preventDefault(); await q(sb.from("hq_settings").update(Object.assign({ business_name: f.business_name.value.trim(), company_number: f.company_number.value.trim(), owner_email: f.owner_email.value.trim(), owner_phone: f.owner_phone.value.trim(), notify_email: f.notify_email.checked, notify_text: f.notify_text.checked, accent: f.accent.value, contract_discount_pct: +f.contract_discount_pct.value || 0, setup_fee_pence: pence(f.setup.value), texts_addon_pence: pence(f.texts.value), reports_addon_pence: f.reports ? pence(f.reports.value) : 500, nobadge_addon_pence: f.nobadge ? pence(f.nobadge.value) : 300, quote_valid_days: f.quote_valid_days ? (+f.quote_valid_days.value || 30) : 30, setup_disc_contract_pct: f.setup_disc_contract_pct ? Math.min(100, Math.max(0, +f.setup_disc_contract_pct.value || 0)) : 25, setup_disc_annual_pct: f.setup_disc_annual_pct ? Math.min(100, Math.max(0, +f.setup_disc_annual_pct.value || 0)) : 50, prepaid_months_free: Math.max(0, Math.min(6, +f.prepaid_months_free.value || 0)) }, f.contact_email ? { contact_email: f.contact_email.value.trim(), contact_phone: f.contact_phone.value.trim(), whatsapp: f.whatsapp.value.trim() } : {}, f.soc_instagram ? { social: SOCIAL.reduce(function (o, x) { var v = f["soc_" + x[0]].value.trim(); if (v) o[x[0]] = /^https?:\/\//.test(v) ? v : "https://" + v.replace(/^\/+/, ""); return o; }, {}) } : {}, f.search_visible ? { search_visible: f.search_visible.checked } : {}, f.trading_name ? { trading_name: f.trading_name.value.trim() || "JE Design", registered_office: f.registered_office.value.trim(), registered_in: f.registered_in.value } : {})).eq("id", 1)); try { localStorage.removeItem("je-style"); } catch (x) {} J.toast("Saved"); reload(); }
    if (f.id === "featF") {
      e.preventDefault(); var fm = $("#featMsg"), bt = $("button.pri", f); bt.disabled = true; fm.className = "msg"; fm.textContent = "Saving…";
      for (var pl of D.plans) { var nf = Object.assign({}, pl.features || {}); $$('[data-pf="' + pl.id + '"]', f).forEach(function (i) { nf[i.dataset.k] = i.checked; }); await q(sb.from("hq_plans").update({ features: nf }).eq("id", pl.id)); pl.features = nf; }
      var bad = 0, done = 0;
      if (f.push && f.push.checked) for (var cu of D.cust.filter(function (c) { return c.plan_id && c.site_url && c.category !== "prospect"; })) {
        var pp = plan(cu.plan_id); fm.textContent = "Updating " + cu.business_name + "…";
        var rr = await J.call("hq-control", { customer_id: cu.id, action: "set_plan", plan: pp.id, plan_name: pp.name, max_staff: effCap(cu), features: planFeats(cu, pp) }); if (!rr.error && planFeats(cu, pp).texts) await J.call("hq-control", { customer_id: cu.id, action: "set_config", config: { sms_cap: smsCap(pp.id, !!cu.texts_addon) } });
        if (rr.error) bad++; else done++;
      }
      bt.disabled = false; fm.className = "msg " + (bad ? "err" : "ok"); fm.textContent = "Saved." + (done ? " " + done + " site" + (done === 1 ? "" : "s") + " updated." : "") + (bad ? " " + bad + " couldn't be reached: try again later." : "");
      return;
    }
    if (f.id === "planF") { e.preventDefault(); for (var el of $$("[data-plan]", f)) { await q(sb.from("hq_plans").update({ name: $('[data-k="name"]', el).value.trim(), monthly_pence: pence($('[data-k="price"]', el).value), blurb: $('[data-k="blurb"]', el).value.trim(), is_public: $('[data-k="is_public"]', el).checked, max_staff: +$('[data-k="max_staff"]', el).value || null, edits_per_month: $('[data-k="edits_per_month"]', el).value === "" ? null : +$('[data-k="edits_per_month"]', el).value }).eq("id", el.dataset.plan)); } J.toast("Plans saved"); reload(); }
    if (f.id === "addS") { e.preventDefault(); var r = await J.call("hq-staff", { action: "add_staff", name: f.name.value.trim(), email: f.email.value.trim(), role: f.role.value, password: f.password.value }); if (r.error) { $("#sMsg").className = "msg err"; $("#sMsg").textContent = r.error.message; return; } J.toast("Added. Send them their password."); reload(); }
  });

  // ---------- start ----------
  $("#hOut").onclick = async function (e) { e.preventDefault(); await sb.auth.signOut(); location.href = "login.html"; };
  async function start() {
    if (!sb) { view.innerHTML = '<p class="dim">Not connected yet. Add your HQ database details to config.js.</p>'; return; }
    var s = await sb.auth.getSession(); if (!s.data.session) { location.replace("login.html"); return; }
    var me = await sb.rpc("hq_me"); if (!me.data) { location.replace("login.html"); return; }
    ME = me.data;
    $("#hWho").textContent = (ME.name || ME.email) + " · " + ROLE[ME.role];
    $$("[data-need]").forEach(function (el) { el.hidden = el.dataset.need === "admin" ? !admin() : !seller(); });
    await loadAll(); route();
  }
  start();
})();
