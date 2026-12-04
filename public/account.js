(function () {
  var J = window.JE, A = null, view = J.$("#aView");
  var TERM = { monthly: "Monthly", contract12: "12-month contract", prepaid: "12 months paid upfront" };
  var PS = { paid: '<span class="pill ok">Paid up</span>', due: '<span class="pill warn">Payment due</span>', overdue: '<span class="pill bad">Overdue</span>', failed: '<span class="pill bad">Payment failed</span>', none: "" };
  // Arriving from an emailed sign-in link: #access_token=…
  var hh = new URLSearchParams(location.hash.slice(1));
  if (hh.get("access_token")) { try { localStorage.setItem("je-session", JSON.stringify({ access_token: hh.get("access_token"), refresh_token: hh.get("refresh_token"), expires_at: Math.floor(Date.now() / 1000) + (+hh.get("expires_in") || 3600) })); } catch (e) {} history.replaceState(null, "", location.pathname + location.search); location.reload(); return; }
  var STAGES = ["Received", "Quoted", "Accepted", "Building", "Live"];
  function stageOf(b) { if (b.stage === "live") return 4; if (b.stage === "building") return 3; if (b.status === "won" || b.quote_status === "accepted" || b.quote_status === "paid") return 2; if (b.status === "quoted" || b.quote_status === "sent") return 1; return 0; }
  function projects(P) {
    var B = P.briefs || [], Q = P.quotes || [], C = P.calls || [];
    if (!B.length && !Q.length && !C.length) return "";
    return (B.length ? '<h2 class="h3" style="margin:6px 0 12px">Your briefs</h2>' + B.map(function (b) { var st = stageOf(b);
        return '<div class="panel brief-t"><div class="row between"><div><span class="ref">' + J.esc(b.ref) + "</span> <b>" + J.esc(b.business || "Your project") + '</b><div class="dim small">' + J.esc([].concat(b.need || []).join(", ")) + " · sent " + J.day(b.created_at) + "</div></div>" + (b.status === "lost" ? '<span class="pill">Closed</span>' : "") + "</div>" +
          (b.status === "lost" ? "" : '<ol class="track">' + STAGES.map(function (n, i) { return '<li class="' + (i < st ? "done" : i === st ? "now" : "") + '"><span></span>' + n + "</li>"; }).join("") + "</ol>") + "</div>"; }).join("") : "") +
      (Q.length ? '<h2 class="h3" style="margin:22px 0 12px">Your quotes</h2><div class="panel">' + Q.map(function (q) { return '<a class="row between qrow" href="quote.html?t=' + J.esc(q.token) + '"><span><b>' + J.esc(q.title) + '</b><span class="dim small"> · ' + J.day(q.created_at) + "</span></span><span>" + J.money(q.total_pence, true) + ' <span class="pill ' + ({ sent: "ac", accepted: "warn", paid: "ok", declined: "bad" }[q.status] || "") + '">' + J.esc({ sent: "Waiting for you", accepted: "Accepted", paid: "Paid", declined: "Declined" }[q.status] || q.status) + "</span></span></a>"; }).join("") + "</div>" : "") +
      callsHtml(C);
  }
  // Calls: who it's with, plus move or cancel (up to the notice period before)
  var M = { meet: "Google Meet", whatsapp: "WhatsApp video", phone: "Phone call" };
  function callsHtml(C) {
    if (!C.length) return "";
    return '<h2 class="h3" style="margin:22px 0 12px">Your calls</h2><div class="panel">' + C.map(function (c) {
      return '<div class="qrow callrow" data-ct="' + J.esc(c.token || "") + '"><div class="row between" style="width:100%"><b>' + J.day(c.starts_at, { weekday: "long", day: "numeric", month: "long" }) + " · " + new Date(c.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }) + '</b><span class="dim small">' + (M[c.method] || "Call") + "</span></div>" +
        '<span class="callwho">' + (c.host ? '<i class="cw-av">' + J.esc(c.host.charAt(0).toUpperCase()) + '</i><span><small class="dim">You\'re talking to</small><b>' + J.esc(c.host) + "</b>" + (c.host_title ? '<small class="dim">' + J.esc(c.host_title) + " · JE Design</small>" : "") + "</span>" : '<i class="cw-av q">?</i><span><small class="dim">You\'re talking to</small><b>Someone from our team</b><small class="dim">We\'ll email you who, once it\'s sorted</small></span>') + "</span>" +
        (c.token ? (c.can_change ? '<div class="callact"><div class="cmenu"><button type="button" class="btn sm" data-cm aria-haspopup="true" aria-expanded="false">Manage call <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="cmenu-l" role="menu" hidden><button type="button" role="menuitem" data-mv><b>Change the time</b><small>Pick another day or time</small></button><a role="menuitem" target="_blank" rel="noopener" href="' + gcal(c) + '"><b>Add to Google Calendar</b><small>Opens Google Calendar</small></a><a role="menuitem" download="je-design-call.ics" href="' + ics(c) + '"><b>Add to Apple / Outlook</b><small>Downloads a calendar file</small></a><button type="button" role="menuitem" class="cm-x" data-cx><b>Cancel the call</b><small>You can book again any time</small></button></div></div></div>' : '<p class="dim small" style="margin:10px 0 0">Need to change it? It\'s less than a day away, so just reply to your confirmation email.</p>') : "") +
        '<div class="mvbox" hidden></div></div>';
    }).join("") + "</div>";
  }
  function calT(c) { var s0 = new Date(c.starts_at), e0 = new Date(c.ends_at || +s0 + 1800e3); function f(x) { return x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); } return [f(s0), f(e0)]; }
  function gcal(c) { var t = calT(c); return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: "Call with JE Design" + (c.host ? " (" + c.host + ")" : ""), dates: t[0] + "/" + t[1], details: (M[c.method] || "Call") + ". Manage it at je-design.co.uk/account.html" }); }
  function ics(c) { var t = calT(c); return "data:text/calendar;charset=utf-8," + encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JE Design//Call//EN", "BEGIN:VEVENT", "UID:" + (c.token || t[0]) + "@je-design.co.uk", "DTSTAMP:" + t[0], "DTSTART:" + t[0], "DTEND:" + t[1], "SUMMARY:Call with JE Design", "DESCRIPTION:" + (M[c.method] || "Call"), "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Call with JE Design", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n")); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  async function mvOpen(row) {
    var box = J.$(".mvbox", row); box.hidden = false; box.innerHTML = '<p class="dim small">Finding free times…</p>';
    var t = new Date(), r = await J.sb.rpc("call_days", { d1: iso(t), d2: iso(new Date(+t + 27 * 864e5)) });
    var days = (r.data || []).filter(function (x) { return x.n > 0; });
    if (!days.length) { box.innerHTML = '<p class="dim small">No free times in the next few weeks. Reply to your confirmation email and we\'ll sort one.</p>'; return; }
    box.innerHTML = '<b class="mv-h">Change the time</b><div class="form2 mvsel"><label class="field"><span>New day</span><select class="inp" data-mday><option value="">Choose a day…</option>' + days.map(function (x) { return '<option value="' + x.d + '">' + J.day(x.d, { weekday: "long", day: "numeric", month: "long" }) + " · " + x.n + (x.n === 1 ? " time" : " times") + "</option>"; }).join("") + '</select></label><label class="field"><span>New time</span><select class="inp" data-mtime disabled><option value="">Choose a day first</option></select></label></div>' +
      '<div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap"><button type="button" class="btn pri sm" data-mgo disabled>Move my call</button><button type="button" class="btn sm" data-mx>Keep my time</button><span class="msg err small" data-mm></span></div>';
  }
  document.addEventListener("change", async function (e) {
    var row = e.target.closest && e.target.closest(".callrow"); if (!row) return;
    var box = J.$(".mvbox", row), go = J.$("[data-mgo]", box), ts = J.$("[data-mtime]", box);
    if (e.target.matches("[data-mday]")) {
      row.dataset.pick = ""; go.disabled = true; go.textContent = "Move my call";
      if (!e.target.value) { ts.disabled = true; ts.innerHTML = '<option value="">Choose a day first</option>'; return; }
      ts.disabled = true; ts.innerHTML = "<option>Checking…</option>";
      var r = await J.sb.rpc("call_slots", { d: e.target.value }), L = r.data || [];
      ts.innerHTML = '<option value="">Choose a time…</option>' + L.map(function (t) { var h = +new Date(t).toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/London" }); return '<option value="' + t + '">' + J.time(t) + (h < 12 ? " · morning" : h < 17 ? " · afternoon" : " · evening") + "</option>"; }).join("");
      ts.disabled = !L.length; if (!L.length) ts.innerHTML = "<option>No times left that day</option>"; return;
    }
    if (e.target.matches("[data-mtime]")) {
      row.dataset.pick = e.target.value; go.disabled = !e.target.value;
      go.textContent = e.target.value ? "Move to " + J.day(e.target.value, { weekday: "short", day: "numeric", month: "short" }) + ", " + J.time(e.target.value) : "Move my call";
    }
  });
  document.addEventListener("click", async function (e) {
    var row = e.target.closest(".callrow");
    if (!e.target.closest(".cmenu")) J.$$(".cmenu-l").forEach(function (x) { x.hidden = true; });
    if (!row) return;
    var tok = row.dataset.ct, box = J.$(".mvbox", row), b;
    var cm = e.target.closest("[data-cm]");
    if (cm) { var ml = cm.nextElementSibling, open = ml.hidden; J.$$(".cmenu-l").forEach(function (x) { x.hidden = true; }); J.$$("[data-cm]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); }); ml.hidden = !open; cm.setAttribute("aria-expanded", String(open)); return; }
    var inMenu = e.target.closest(".cmenu-l"); if (inMenu) setTimeout(function () { inMenu.hidden = true; var bb = inMenu.previousElementSibling; if (bb) bb.setAttribute("aria-expanded", "false"); }, 0);
    if (e.target.closest("[data-mv]")) { mvOpen(row); return; }
    if (e.target.closest("[data-mx]")) { box.hidden = true; box.innerHTML = ""; return; }
    if ((b = e.target.closest("[data-mgo]"))) {
      b.disabled = true; b.textContent = "Moving…";
      var x = await J.call("hq-public", { action: "my_call_move", token: tok, starts_at: row.dataset.pick });
      if (x.error) { J.$("[data-mm]", box).textContent = x.error.message; b.disabled = false; b.textContent = "Try again"; return; }
      J.toast("Moved. We've emailed you the new time"); load(); return;
    }
    if (e.target.closest("[data-cx]")) {
      if (!confirm("Cancel this call? You can book a new one any time.")) return;
      var y = await J.call("hq-public", { action: "my_call_cancel", token: tok });
      if (y.error) { J.toast(y.error.message); return; }
      J.toast("Cancelled. We've emailed you to confirm"); load(); return;
    }
  });
  async function load() {
    var s = await J.sb.auth.getSession(); if (!s.data.session) { location.replace("login.html"); return; }
    var r = await J.sb.rpc("my_account"), pr = await J.sb.rpc("my_projects"), P = (pr && pr.data) || {};
    J.PROJ = P;
    if (!r.data) {
      // Not a customer yet: someone who's sent a brief, booked a call or had a quote
      J.$("#aWho").textContent = P.business || P.name || "Your account"; document.title = "My Account – JE Design";
      J.$$(".side a.tab[data-v]").forEach(function (a) { a.hidden = true; }); J.$("#aTitle").textContent = "Hi" + (P.name ? " " + P.name.split(" ")[0] : "");
      var empty = !(P.briefs || []).length && !(P.quotes || []).length && !(P.calls || []).length;
      view.innerHTML = (empty ? '<div class="panel stack"><span class="pill ok" style="align-self:flex-start">Your account is ready</span><h2 class="h3">What would you like to do first?</h2><p class="mute">Tell us what you need and we\'ll send you ideas and a quote. Everything you send shows up here, with a reference number and a tracker so you can see where it\'s up to.</p></div>' : projects(P)) +
        '<div class="row" style="margin-top:22px;flex-wrap:wrap"><a class="btn pri" href="brief.html">' + (empty ? "Send us a brief" : "Send another brief") + '</a><a class="btn" href="call.html">Book a free call</a><a class="btn" href="index.html#demos">Try the demos</a></div>';
      return;
    }
    document.title = "My Account – JE Design"; A = r.data; var mo = await J.sb.rpc("my_more"); A.more = (mo && mo.data) || {}; J.$("#aWho").textContent = A.business_name; render(); brand();
    J.sb.rpc("my_call_request").then(function (q) { var d = q && q.data; if (!d || !d.token || J.$("#aCallReq")) return; var v = J.$("#aView"); if (!v) return; v.insertAdjacentHTML("beforebegin", '<a class="banner info" id="aCallReq" href="call.html?r=' + J.esc(d.token) + '" style="display:block;margin-bottom:18px"><b>We\'d like a quick call with you' + (d.note ? ": " + J.esc(d.note) : "") + '</b> · Pick a time that suits you →</a>'); });
  }
  // Setup tracker for new sites: the same steps we tick off in HQ
  var STEPS = [["call", "Chat about what you need"], ["signed", "Signed up"], ["details", "Your setup form"], ["domain", "Your web address connected"], ["brand", "Logo and colours on the site"], ["services", "Treatments, prices and hours"], ["photos", "Photos and your story"], ["payments", "Card payments set up", "payments"], ["texts", "Text reminders set up", "texts"], ["login", "Your login and a walkthrough"], ["live", "Live and on Google"]];
  function setupTrack() {
    var m = A.more || {}, k = m.checklist || {};
    if (!m.checklist || k.live || A.status === "live" || A.status === "cancelled") return "";
    var st = STEPS.filter(function (x) { return !x[2] || k[x[0]] !== undefined; }), done = st.filter(function (x) { return k[x[0]]; }).length, next = st.filter(function (x) { return !k[x[0]]; })[0];
    return '<div class="panel stp"><div class="row between" style="align-items:flex-start;gap:12px"><div><span class="eyebrow">Your new site</span><h2 class="h3" style="margin:6px 0 2px">' + (done === st.length ? "Nearly there" : "Here's where we're up to") + '</h2><p class="dim small" style="margin:0">' + done + " of " + st.length + " done" + (next ? " · next: " + J.esc(next[1].toLowerCase()) : "") + "</p></div>" + (k.details ? "" : '<a class="btn pri sm" href="setup.html">Fill in your setup form</a>') + "</div>" +
      '<div class="stp-bar"><i style="width:' + Math.round(done / st.length * 100) + '%"></i></div><ol class="stp-l">' + st.map(function (x) { var on = !!k[x[0]], now = next && next[0] === x[0]; return '<li class="' + (on ? "ok" : now ? "now" : "") + '"><span aria-hidden="true">' + (on ? "✓" : "") + "</span>" + J.esc(x[1]) + (now ? ' <em>In progress</em>' : "") + "</li>"; }).join("") + "</ol></div>";
  }
  // Their site this month: bookings, team and texts against their plan, and whether it's up
  function siteMonth() {
    var m = A.more || {}, t = m.stats || {};
    if (!m.stats_at || A.status !== "live") return "";
    function bar(n, cap) { return cap ? '<div class="sm-bar"><i style="width:' + Math.min(100, Math.round(n / cap * 100)) + '%"' + (n >= cap ? ' class="full"' : "") + "></i></div>" : ""; }
    var cells = [['<span>Bookings this month</span><b>' + (t.bookings_month || 0) + "</b>", ""],
      t.new_clients_month != null ? ['<span>New clients</span><b>' + t.new_clients_month + "</b>", ""] : null,
      ['<span>Team</span><b>' + (t.staff || 1) + (m.max_staff ? '<small> of ' + m.max_staff + "</small>" : "") + "</b>", bar(t.staff || 1, m.max_staff)],
      t.sms_cap ? ['<span>Texts sent</span><b>' + (t.texts_month || 0) + '<small> of ' + t.sms_cap + "</small></b>", bar(t.texts_month || 0, t.sms_cap)] : null].filter(Boolean);
    var up = m.site_ok !== false;
    return '<div class="panel sm"><div class="row between" style="flex-wrap:wrap;gap:10px"><h2 class="h3" style="margin:0">Your site this month</h2><span class="sm-pills"><span class="sm-up ' + (up ? "ok" : "bad") + '"><i></i>' + (up ? "Your site is up" : "We're fixing a problem with your site") + "</span>" + (m.on_google == null ? "" : '<span class="sm-up ' + (m.on_google ? "ok" : "bad") + '"><i></i>' + (m.on_google ? "Live on Google" : "Not on Google yet") + "</span>") + "</span></div>" +
      '<div class="sm-g">' + cells.map(function (c) { return '<div class="sm-c">' + c[0] + c[1] + "</div>"; }).join("") + '</div><p class="dim small" style="margin:10px 0 0">Updated ' + new Date(m.stats_at).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" }) + (A.domain ? ' · <a class="link" target="_blank" rel="noopener" href="https://' + J.esc(A.domain) + '/admin.html">Open your diary</a>' : "") + "</p></div>";
  }
  // Their own logo, a little touch: from their booking site's settings, or their initials until they have one
  async function brand() {
    var m = A.more || {}, logo = "", ac = "";
    if (m.site_url && m.site_key) {
      try {
        var r = await fetch(m.site_url.replace(/\/+$/, "") + "/rest/v1/site_config?select=logo_url,logo_dark_url,theme&id=eq.1", { headers: { apikey: m.site_key, Authorization: "Bearer " + m.site_key } });
        var x = r.ok ? (await r.json())[0] || {} : {}; logo = x.logo_url || x.logo_dark_url || ""; ac = (x.theme && (x.theme.accent || x.theme.accent_strong)) || "";
      } catch (e) {}
    }
    var nm = A.business_name || "", ini = nm.split(/\s+/).filter(function (w) { return /^[A-Za-z0-9]/.test(w); }).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join("") || "•";
    var mark = function (big) { return '<span class="blogo' + (big ? " big" : "") + (logo ? " img" : "") + '"' + (!logo && /^#[0-9a-f]{3,8}$/i.test(ac) ? ' style="--bl:' + ac + '"' : "") + ">" + (logo ? '<img src="' + J.esc(logo) + '" alt="' + J.esc(nm) + ' logo" onerror="this.parentNode.classList.remove(\'img\');this.parentNode.textContent=\'' + ini + '\'">' : ini) + "</span>"; };
    var who = J.$("#aWho"); if (who) who.innerHTML = '<span class="bwho">' + mark(false) + "<span>" + J.esc(nm) + "</span></span>";
    J.BRAND = mark; var t = J.$("#aTop"); if (t) t.remove();
    var top = J.$(".main .top"); if (top && !J.$(".blogo.big", top)) top.insertAdjacentHTML("afterbegin", mark(true));
  }
  function kv(pairs) { return '<div class="kv">' + pairs.map(function (p) { return "<div><span>" + p[0] + "</span><b>" + p[1] + "</b></div>"; }).join("") + "</div>"; }
  function free() { return A.category === "free"; }
  var V = {
    overview: function () {
      var unpaid = A.balance_due_pence > 0;
      return (unpaid ? '<div class="banner" style="margin-bottom:20px">You have ' + J.money(A.balance_due_pence, true) + ' to pay. <a href="#billing" class="link">Pay now →</a></div>' : "") +
        (A.cancel_effective ? '<div class="banner info" style="margin-bottom:20px">Your plan is set to end on ' + J.day(A.cancel_effective) + ". Changed your mind? Send us a message.</div>" : "") +
        '<div class="stats">' +
        '<div class="stat"><span>Plan</span><b>' + J.esc(A.plan_name || "–") + "</b></div>" +
        '<div class="stat"><span>Monthly</span><b>' + (free() ? "Free" : J.money(A.monthly_pence, true)) + "</b></div>" +
        '<div class="stat"><span>Next payment</span><b>' + (free() || !A.next_payment_date ? "–" : J.day(A.next_payment_date, { day: "numeric", month: "short" })) + "</b></div>" +
        '<div class="stat' + (unpaid ? " bad" : "") + '"><span>Balance due</span><b>' + J.money(A.balance_due_pence, true) + "</b></div></div>" + setupTrack() + siteMonth() +
        '<div class="panel">' + kv([
          ["Business", J.esc(A.business_name)], ["Website", A.domain ? '<a class="link" href="https://' + J.esc(A.domain) + '">' + J.esc(A.domain) + "</a>" : "–"],
          ["Plan", J.esc(A.plan_name || "–") + (A.texts_addon ? " + texts" : "")], ["Term", free() ? "Free" : TERM[A.term] || A.term],
          ["Started", J.day(A.start_date)], [A.term === "prepaid" ? "Paid up until" : "Contract ends", A.term !== "monthly" ? J.day(A.contract_end) : "Rolling monthly"],
          ["Next payment", free() ? "–" : (A.next_payment_date ? J.day(A.next_payment_date) + " · " + J.money(A.next_payment_pence, true) : "–")],
          ["Balance due on next payment", free() ? "–" : J.money(A.balance_due_pence + (A.next_payment_pence || 0), true)]
        ]) + "</div>";
    },
    details: function () {
      var m = A.more || {}, d = m.details || {};
      function f(k, label, extra) { return '<label class="field"><span>' + label + '</span><input class="inp" name="' + k + '" value="' + J.esc(d[k] || "") + '"' + (extra || "") + "></label>"; }
      var BT = { "": "Choose…", sole_trader: "Sole trader", ltd: "Limited company", partnership: "Partnership", other: "Other" };
      return '<form class="panel stack" id="detF"><h2 class="h3">Your business</h2><div class="form2">' + f("business_name", "Business name") + f("contact_name", "Your name") + f("phone", "Phone", ' type="tel"') + f("accounts_email", 'Accounts email <span class="dim">for invoices, if different</span>', ' type="email"') + "</div>" +
        '<h2 class="h3" style="margin-top:8px">For invoices</h2><div class="form2"><label class="field"><span>Business type</span><select class="inp" name="biz_type">' + Object.keys(BT).map(function (k) { return '<option value="' + k + '"' + (k === (d.biz_type || "") ? " selected" : "") + ">" + BT[k] + "</option>"; }).join("") + "</select></label>" + f("company_number", 'Company number <span class="dim">if limited</span>') + f("vat_number", 'VAT number <span class="dim">if registered</span>') +
        '<label class="field full"><span>Billing address</span><textarea class="inp" name="billing_address" rows="3">' + J.esc(d.billing_address || "") + "</textarea></label></div>" +
        '<h2 class="h3" style="margin-top:8px">Online</h2><div class="form2">' + f("google_business", "Google Business link", ' type="url" placeholder="https://g.page/…"') + f("instagram", "Instagram", ' placeholder="@yourbusiness"') + f("facebook", "Facebook", ' type="url"') + "</div>" +
        '<div class="row"><button class="btn pri">Save my details</button><span class="msg" id="detM"></span></div></form>' +
        '<div class="panel" style="margin-top:18px"><h2 class="h3" style="margin-bottom:12px">Your web address</h2>' + kv([["Address", A.domain ? '<a class="link" target="_blank" rel="noopener" href="https://' + J.esc(A.domain) + '">' + J.esc(A.domain) + "</a>" : "Not set up yet"], ["Looked after by", m.domain_owner === "client" ? "You (we just point it at your site)" : "JE Design, included in your plan"], ["Renews", m.domain_renews ? J.day(m.domain_renews) + (m.domain_owner === "client" ? "" : " · we renew it for you") : "–"]]) + (m.domain_owner === "client" ? "" : '<p class="dim small" style="margin:12px 0 0">If you ever leave, we\'ll move the address over to you for a one-off £25.</p>') + "</div>";
    },
    billing: function () {
      var inv = A.invoices || [];
      return '<div class="row" style="margin-bottom:20px">' + (A.balance_due_pence > 0 ? '<button class="btn pri" data-act="pay">Pay ' + J.money(A.balance_due_pence, true) + "</button>" : "") +
        (A.has_card ? '<button class="btn" data-act="card">Update card and see receipts</button>' : "") + '</div><p class="msg err" id="bMsg"></p>' +
        (inv.length ? '<div class="scroll panel" style="padding:10px 20px"><table class="tbl"><thead><tr><th>Invoice</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>' +
          inv.map(function (i) { return "<tr><td>" + J.esc(i.number || i.description || "Invoice") + "<br><span class=\"dim small\">" + J.esc(i.description) + "</span></td><td>" + J.day(i.paid_at || i.due_date) + "</td><td>" + J.money(i.amount_pence, true) + "</td><td>" + ({ paid: '<span class="pill ok">Paid</span>', open: '<span class="pill warn">Due</span>', failed: '<span class="pill bad">Failed</span>' }[i.status] || i.status) + "</td><td>" + (i.url ? '<a class="link" href="' + J.esc(i.url) + '" target="_blank" rel="noopener">View</a>' : "") + "</td></tr>"; }).join("") +
          "</tbody></table></div>" : '<div class="empty">No invoices yet.</div>');
    },
    quotes: function () {
      var q = A.quotes || [];
      return q.length ? '<div class="list">' + q.map(function (x) { return '<a class="item" href="quote.html?t=' + x.token + '"><div class="hd"><div><div class="ttl">' + J.esc(x.title) + '</div><div class="sub">' + J.day(x.created_at) + "</div></div><div class=\"row\"><b>" + J.money(x.total_pence, true) + "</b>" + ({ sent: '<span class="pill ac">Open</span>', accepted: '<span class="pill warn">Accepted</span>', paid: '<span class="pill ok">Paid</span>', declined: '<span class="pill">Declined</span>' }[x.status] || "") + "</div></div></a>"; }).join("") + "</div>" : '<div class="empty">No quotes yet.</div>';
    },
    messages: function () {
      var m = A.messages || [];
      return '<div class="panel stack" id="edBox" style="margin-bottom:20px"><p class="dim">Loading…</p></div><div class="panel stack"><div class="thread" id="thr">' + (m.length ? m.map(function (x) { return '<div class="bubble' + (x.from_customer ? " me" : "") + '">' + J.esc(x.body) + "<small>" + (x.from_customer ? "You" : "JE Design") + " · " + new Date(x.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + (x.kind && x.kind !== "message" ? " · " + String(x.kind).replace("_", " ") : "") + "</small></div>"; }).join("") : '<p class="dim small">Send us a message about anything: a change to your site, a problem, an idea.</p>') +
        '</div><form id="mForm" class="stack"><label class="field"><span>Message</span><textarea class="inp" name="body" required></textarea></label><div class="row between"><span class="msg" id="mMsg"></span><button class="btn pri">Send</button></div></form></div>';
    },
    plan: function () {
      if (free()) return '<div class="panel"><p>You\'re on a free plan with everything switched on. Need anything changed? <a href="#messages" class="link">Send us a message</a>.</p></div>';
      var canSwitch = !A.custom_plan && A.has_card;
      var plans = (A.plans || []).filter(function (p) { return p.id !== "pro" || A.plan_id === "pro"; }).map(function (p) { // Team Plus is reached by adding people, not picked
        var price = A.term === "contract12" ? Math.round(p.monthly_pence * (100 - (J.style().contract_discount_pct == null ? 10 : J.style().contract_discount_pct)) / 100) : A.term === "prepaid" ? Math.round(p.monthly_pence * (12 - (J.style().prepaid_months_free == null ? 2 : J.style().prepaid_months_free)) / 12) : p.monthly_pence, cur = p.id === A.plan_id && !A.custom_plan;
        return '<div class="card price' + (cur ? " hot" : "") + '"><strong class="h3 row between">' + J.esc(p.name) + (cur ? ' <span class="chip-solid">Your plan</span>' : "") + '</strong><span class="amt">' + J.money(p.id === "pro" && cur && A.monthly_pence ? A.monthly_pence : price) + "<small>/month</small></span><p>" + J.esc(p.blurb) + "</p>" +
          (canSwitch && !cur ? '<button class="btn" data-switch="' + p.id + '">Switch to ' + J.esc(p.name) + "</button>" : "") + "</div>";
      }).join("");
      return (A.custom_plan ? '<div class="banner info" style="margin-bottom:20px">You\'re on a custom plan (' + J.esc(A.plan_name) + "). To change it, send us a request below and we'll sort it.</div>" : !A.has_card ? '<div class="banner info" style="margin-bottom:20px">Want to change plan? Send us a request below.</div>' : "") +
        '<div class="grid" style="--min:260px">' + plans + "</div>" +
        '<p class="msg err" id="pMsg" style="margin-top:12px"></p>' +
        (A.custom_plan || !A.has_card ? '<form id="prForm" class="panel stack" style="margin-top:24px"><h2 class="h3">Request a change</h2><textarea class="inp" name="body" placeholder="What would you like to change?" required></textarea><div class="row between"><span class="msg" id="prMsg"></span><button class="btn pri">Send request</button></div></form>' : "") +
        '<div class="panel stack" style="margin-top:30px"><h2 class="h3">Cancel your plan</h2>' +
        (A.cancel_effective ? "<p>Your plan ends on <b>" + J.day(A.cancel_effective) + "</b>. Your website stays live until then.</p>" :
          "<p class=\"mute\">We need 30 days' notice. Your website stays live until the end of the notice period." + (A.term === "contract12" && A.contract_end ? " You're on a 12-month contract until " + J.day(A.contract_end) + ", so the plan will end on whichever date is later." : A.term === "prepaid" && A.contract_end ? " You've paid upfront until " + J.day(A.contract_end) + ", so your website stays live until then. Upfront payments aren't refunded." : "") + '</p><div><button class="btn danger" data-act="cancel">Give 30 days\' notice</button></div>') + '<p class="msg" id="cMsg"></p></div>';
    }
  };
  // One quiet mention of the next plan, only once they've run out, and hidden for the month if they say "Not now"
  function nudge(e) {
    var n = e.next, k = "je-nudge-" + new Date().toISOString().slice(0, 7);
    if (!n || !A.has_card || A.custom_plan) return "";
    try { if (localStorage.getItem(k)) return ""; } catch (x) {}
    return '<div class="row between small" id="edNudge" style="gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:12px"><span>Need changes often? ' + J.esc(n.name) + " includes " + n.edits + " a month" + (n.extra_pence > 0 ? ", for " + J.money(n.extra_pence) + " more a month" : "") + '.</span><span class="row" style="gap:8px"><a class="btn" href="#plan">See plans</a><button type="button" class="btn ghost" id="edNo">Not now</button></span></div>';
  }
  // Website changes included in their plan each month
  async function edits() {
    var box = J.$("#edBox"); if (!box) return;
    var r = await J.sb.rpc("my_edits"), e = r.data;
    if (r.error || !e) { box.remove(); return; }
    var left = Math.max(0, e.allowed - e.used), unl = e.allowed >= 99;
    box.innerHTML = '<div class="row between"><h2 class="h3">Website changes</h2><span class="pill ' + (left ? "ok" : "warn") + '">' + (unl ? "Unlimited" : left + " of " + e.allowed + " left this month") + "</span></div>" +
      '<p class="dim small">Small changes we make for you: new prices, photos, wording, opening hours. Your allowance resets on the 1st of each month. Extra small changes are £15 each, and bigger jobs we\'ll quote for first.</p>' +
      (left || unl ? '<form id="edForm" class="stack"><label class="field"><span>What would you like changed?</span><textarea class="inp" name="body" required placeholder="e.g. Change the lash lift price to £48, and add this photo to the gallery (we\'ll reply if we need anything)"></textarea></label><div class="row between"><span class="msg" id="edMsg"></span><button class="btn pri">Request change</button></div></form>' : '<p>You\'ve used this month\'s changes. Extra small changes are £15 each: send us a message below, or it resets on the 1st.</p>' + nudge(e)) +
      ((e.list || []).length ? '<div class="stack" style="gap:6px">' + e.list.map(function (x) { return '<div class="row between small" style="padding:8px 0;border-top:1px solid var(--line)"><span>' + J.esc(x.body.length > 90 ? x.body.slice(0, 90) + "…" : x.body) + '</span><span class="pill ' + (x.done_at ? "ok" : "ac") + '">' + (x.done_at ? "Done" : "With us") + "</span></div>"; }).join("") + "</div>" : "");
    var no = J.$("#edNo"); if (no) no.onclick = function () { try { localStorage.setItem("je-nudge-" + new Date().toISOString().slice(0, 7), "1"); } catch (x) {} var d = J.$("#edNudge"); if (d) d.remove(); };
    var f = J.$("#edForm"); if (f) f.onsubmit = async function (ev) { ev.preventDefault(); var m = J.$("#edMsg"); m.className = "msg"; m.textContent = "Sending…";
      var r2 = await J.sb.rpc("my_edit_request", { body: f.body.value.trim() });
      if (r2.error) { m.className = "msg err"; m.textContent = (r2.error.message || "Couldn't send").replace(/^.*?: /, ""); return; }
      J.call("hq-public", { action: "notify_owner_edit" }); J.toast("Sent. We'll let you know when it's done."); edits(); };
  }
  function render() {
    var v = (location.hash || "#overview").slice(1); if (!V[v]) v = "overview";
    J.$$(".side a.tab[data-v]").forEach(function (a) { if (a.dataset.v === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    J.$("#aTitle").textContent = { overview: "Hi" + (A.contact_name ? " " + A.contact_name.split(" ")[0] : ""), billing: "Billing", quotes: "Quotes", messages: "Messages", plan: "Your plan", details: "My details" }[v];
    J.$("#aPill").innerHTML = free() ? '<span class="pill ac">Free plan</span>' : PS[A.payment_status] || "";
    view.innerHTML = V[v]() + (v === "overview" && J.PROJ ? '<div style="margin-top:26px">' + projects(J.PROJ) + "</div>" : "") + (v === "plan" ? '<div id="addons"></div>' : "");
    bind(v);
    if (v === "plan") addons();
    var th = J.$("#thr"); if (th) th.scrollTop = th.scrollHeight;
    if (v === "messages") edits();
  }
  // Everything is included now. What they can do themselves: buy text packs, switch the badge off (free), add people (£9 each over 4)
  async function addons() {
    var box = J.$("#addons"); if (!box || free()) return;
    var r = await J.sb.rpc("my_addons"), a = (r && r.data) || {};
    var packs = a.packs || [{ texts: 100, pence: 600 }, { texts: 250, pence: 1200 }], per = a.texts_per_person || 50;
    var people = a.plan === "pro" ? Math.max(5, a.max_staff || 5) : a.plan === "plus" ? 4 : 1;
    var paidMsg = /texts=ok/.test(location.search) ? '<p class="msg ok" style="margin:8px 0 0">Thanks! Your texts are being added now.</p>' : "";
    var textsBox = '<div class="panel addon' + (/add=texts/.test(location.search) ? " hl" : "") + '" style="margin-top:12px"><div class="row between" style="flex-wrap:wrap;gap:12px"><div><b>Extra texts</b> <span class="pill ok">' + (per * people) + ' a month included</span>' +
      '<p class="dim small" style="margin:6px 0 0">Your plan includes ' + per + ' texts a month per person. Running low? Pack texts never expire, and if you do run out, reminders go by email instead.</p>' + paidMsg + '</div>' +
      (a.can_add ? '<span class="row" style="gap:8px">' + packs.map(function (pk, i) { return '<button class="btn' + (i ? " pri" : "") + '" data-pack="' + i + '">' + pk.texts + " for " + J.money(pk.pence) + "</button>"; }).join("") + "</span>" : '<a class="btn" href="#messages">Ask us</a>') +
      '</div><span class="msg" data-xm="texts"></span></div>';
    var badgeBox = '<div class="panel addon" style="margin-top:12px"><div class="row between" style="flex-wrap:wrap;gap:12px"><div><b>“Powered by JE Design” badge</b> <span class="pill ' + (a.nobadge ? "ok\">Hidden" : "ac\">Showing") + '</span><p class="dim small" style="margin:6px 0 0">The small badge in the corner of your website. Free to switch off.</p></div>' +
      (a.can_add ? '<button class="btn" data-badge="' + (a.nobadge ? "show" : "hide") + '">' + (a.nobadge ? "Show it" : "Hide it") + "</button>" : '<a class="btn" href="#messages">Ask us</a>') + '</div><span class="msg" data-xm="badge"></span></div>';
    box.innerHTML = '<h2 class="h3" style="margin:24px 0 4px">Texts, team and extras</h2><p class="dim small" style="margin:0 0 12px">Every feature is included in your plan.</p>' + textsBox + staffBox(a, people) + badgeBox + gbpBox(a);
  }

  // Team covers 4 people; each extra person is £9 a month (Team Plus). Solo is for one person.
  function staffBox(a, people) {
    var pp = a.staff_pence == null ? 900 : a.staff_pence;
    if (!a.plan) return "";
    var body = a.plan === "starter" ? '<p class="dim small" style="margin:6px 0 0">Solo is for one person. Taking someone on? Switch to Team for up to 4 people.</p>' :
      '<p class="dim small" style="margin:6px 0 0">Your plan has room for ' + people + ' people. Team covers 4, and each extra person is ' + J.money(pp) + ' a month.</p>';
    var act = a.plan === "starter" ? '<a class="btn" href="#plan">See plans</a>' : !a.can_add ? '<a class="btn" href="#messages">Ask us</a>' :
      '<span class="row" style="gap:8px">' + (people > 4 ? '<button class="btn" data-staff="-1">Remove one</button>' : "") + '<button class="btn pri" data-staff="1">Add a person</button></span>';
    return '<div class="panel addon" style="margin-top:12px"><div class="row between" style="flex-wrap:wrap;gap:12px"><div><b>Team size</b> <span class="pill ac">' + J.money(pp) + '/month per extra person</span>' + body + "</div>" + act + '</div><span class="msg" data-xm="staff"></span></div>';
  }
  function gbpBox(a) {
    var pp = a.gbp_pence == null ? 4900 : a.gbp_pence;
    return '<div class="panel addon" style="margin-top:12px"><div class="row between" style="flex-wrap:wrap;gap:12px"><div><b>Google profile setup</b> <span class="pill ac">' + J.money(pp) + ' one-off</span><p class="dim small" style="margin:6px 0 0">We get you on Google Maps with your photos, hours and a Book button that goes straight to your website.</p></div><button class="btn" data-gbp>Ask for it</button></div><span class="msg" data-xm="gbp"></span></div>';
  }
  document.addEventListener("click", async function (e) {
    var st = e.target.closest && e.target.closest("[data-staff]"), g = e.target.closest && e.target.closest("[data-gbp]");
    var pk = e.target.closest && e.target.closest("[data-pack]"), bd = e.target.closest && e.target.closest("[data-badge]");
    if (pk) {
      pk.disabled = true; var pr = await J.call("hq-billing", { action: "buy_texts", pack: +pk.dataset.pack });
      if (pr.error || !pr.url) { pk.disabled = false; J.$('[data-xm="texts"]').textContent = (pr.error && pr.error.message) || "Couldn't start the payment. Please try again."; return; }
      location.href = pr.url; return;
    }
    if (bd) {
      bd.disabled = true; var br = await J.call("hq-billing", { action: bd.dataset.badge === "hide" ? "add_addon" : "remove_addon", addon: "nobadge" });
      if (br.error) { bd.disabled = false; J.$('[data-xm="badge"]').textContent = br.error.message; return; }
      J.toast(bd.dataset.badge === "hide" ? "Badge hidden." : "Badge showing again."); addons(); return;
    }
    if (st) {
      var up = st.dataset.staff === "1";
      if (!confirm(up ? "Add room for one more person for £9 a month? It's added to your monthly bill and works straight away." : "Remove room for one person? It comes off your monthly bill.")) return;
      st.disabled = true; var r = await J.call("hq-billing", { action: up ? "add_staff" : "remove_staff" });
      if (r.error) { st.disabled = false; J.$('[data-xm="staff"]').textContent = r.error.message; return; }
      J.toast(up ? "Done. You can add them in your diary now." : "Removed."); addons(); return;
    }
    if (g) {
      g.disabled = true; var m = await J.sb.rpc("my_message", { body: "I'd like the Google profile setup (£49 one-off), please." });
      J.$('[data-xm="gbp"]').textContent = m.error ? "Couldn't send. Please message us instead." : "Sent. We'll be in touch to get it set up.";
    }
  });
  function bind(v) {
    var df = J.$("#detF"); if (df) df.onsubmit = async function (e) {
      e.preventDefault(); var o = {}; J.$$("[name]", df).forEach(function (el) { o[el.name] = el.value.trim(); });
      var r = await J.sb.rpc("my_details_save", { d: o }), mm = J.$("#detM");
      if (r.error || !r.data) { mm.className = "msg err"; mm.textContent = "Couldn't save. Please try again."; return; }
      A.more.details = Object.assign(A.more.details || {}, o); if (o.business_name) { A.business_name = o.business_name; J.$("#aWho").textContent = o.business_name; } if (o.contact_name) A.contact_name = o.contact_name;
      mm.className = "msg ok"; mm.textContent = "Saved";
    };
    J.$$("[data-act]", view).forEach(function (b) {
      b.onclick = async function () {
        var act = b.dataset.act, out = J.$("#bMsg") || J.$("#cMsg");
        if (act === "cancel" && !confirm("Give 30 days' notice to cancel your plan?")) return;
        b.disabled = true;
        var r = await J.call("hq-billing", { action: act === "pay" ? "pay_balance" : act === "card" ? "card_portal" : "cancel" });
        b.disabled = false;
        if (r.error) { if (out) { out.className = "msg err"; out.textContent = r.error.message; } return; }
        if (r.data.url) { location.href = r.data.url; return; }
        J.toast("Done"); load();
      };
    });
    J.$$("[data-switch]", view).forEach(function (b) {
      b.onclick = async function () {
        var p = (A.plans || []).filter(function (x) { return x.id === b.dataset.switch; })[0];
        if (!confirm("Switch to " + p.name + "? Your next bill will be adjusted for the part-month.")) return;
        b.disabled = true; var r = await J.call("hq-billing", { action: "switch_plan", plan_id: p.id }); b.disabled = false;
        if (r.error) { J.$("#pMsg").textContent = r.error.message; return; }
        J.toast("Plan changed to " + p.name); load();
      };
    });
    var mf = J.$("#mForm"); if (mf) mf.onsubmit = async function (e) { e.preventDefault(); var r = await J.sb.rpc("my_message", { body: mf.body.value }); if (r.error) { J.$("#mMsg").textContent = "Couldn't send. Try again."; return; } mf.body.value = ""; J.toast("Message sent"); load(); };
    var pf = J.$("#prForm"); if (pf) pf.onsubmit = async function (e) { e.preventDefault(); var r = await J.sb.rpc("my_plan_request", { body: pf.body.value }); if (r.error) { J.$("#prMsg").textContent = "Couldn't send. Try again."; return; } pf.body.value = ""; J.toast("Request sent"); };
  }
  window.addEventListener("hashchange", function () { if (A) render(); });
  J.$("#aOut").onclick = async function (e) { e.preventDefault(); await J.sb.auth.signOut(); location.href = "login.html"; };
  if (!J.sb) { view.innerHTML = '<p class="dim">Not connected yet.</p>'; return; }
  load();
})();
