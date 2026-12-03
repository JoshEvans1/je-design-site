(function () {
  var J = window.JE, qs = new URLSearchParams(location.search);
  var days = J.$("#cDays"), slots = J.$("#cSlots"), form = J.$("#cForm"), msg = J.$("#cMsg");
  var info = { minutes: 30, days_ahead: 28 }, pickDay = null, pickSlot = null;
  var PICON = {"phone": "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2\"/></svg>", "whatsapp": "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3.5 20.5l1.3-4.2A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4.3-1.2z\"/><path d=\"M9 8.6c0 3.3 3 6.4 6.4 6.4l1-1.6-2-1-1 .9a5 5 0 01-2.7-2.7l.9-1-1-2z\"/></svg>", "meet": "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2.5\"/><path d=\"M16 10.5l6-3.5v10l-6-3.5\"/></svg>"};
  var WAYS = { phone: "Phone call", meet: "Google Meet video", whatsapp: "WhatsApp video" };
  ["name", "email", "phone", "business"].forEach(function (k) { if (qs.get(k)) form.elements[k].value = qs.get(k); });
  if (qs.get("ref")) form.elements.brief_ref.value = qs.get("ref");
  // Signed in: fill in their details and their latest brief reference
  if (J.sb) J.sb.auth.getSession().then(function (s) { if (!s.data.session) return; J.sb.rpc("my_projects").then(function (r) { var p = r.data || {}, em = s.data.session.user && s.data.session.user.email;
    [["name", p.name], ["email", em], ["phone", p.phone], ["business", p.business], ["brief_ref", p.briefs && p.briefs[0] && p.briefs[0].ref]].forEach(function (x) { var el = form.elements[x[0]]; if (el && !el.value && x[1]) el.value = x[1]; }); }); });
  if (qs.get("plan")) form.elements.notes.value = "Interested in the " + qs.get("plan") + " plan.";
  if (qs.get("brief")) J.$("#cBrief").hidden = true;
  // Opened from a call request we sent: fill in their details and show what it's about
  var reqT = /^[0-9a-f-]{36}$/i.test(qs.get("r") || "") ? qs.get("r") : null;
  if (reqT && J.sb) J.sb.rpc("call_request_info", { t: reqT }).then(function (r) {
    var d = r.data; if (!d) return;
    var b = J.$("#cReq");
    if (d.status !== "open") { b.hidden = false; b.textContent = d.status === "booked" ? "You've already booked this call. Check your email for the details." : "This link has expired. You can still book a call below."; reqT = null; return; }
    J.$("#cTitle").textContent = "Pick a time for our call.";
    if (d.note) { b.hidden = false; b.textContent = "What it's about: " + d.note; }
    ["name", "email", "phone", "business"].forEach(function (k) { if (d[k] && !form.elements[k].value) form.elements[k].value = d[k]; });
  });
  function method() { return (J.$('input[name="method"]:checked') || {}).value || "phone"; }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  // Visitors outside the UK see times in their own time zone, with UK time beside it
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })();
  function lt(t) { return new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
  var AWAY = !!TZ && TZ !== "Europe/London" && lt(Date.now()) !== J.time(Date.now());
  function place() { return TZ.split("/").pop().replace(/_/g, " "); }
  function dshift(t) { var a = new Date(t).toLocaleDateString("en-CA"), b = new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/London" }); return a > b ? " (next day)" : a < b ? " (day before)" : ""; }
  function both(t) { return AWAY ? lt(t) + " your time" + dshift(t) + " · " + J.time(t) + " UK time" : J.time(t); }
  function hourOf(t) { return +new Date(t).toLocaleString("en-GB", AWAY ? { hour: "2-digit", hour12: false } : { hour: "2-digit", hour12: false, timeZone: "Europe/London" }); }
  // Progress, summary card and the phone bar all follow what's been picked
  var moved = false; // step 1 until they pick how to talk or tap a day
  function sync() {
    var st = pickSlot ? 3 : moved ? 2 : 1;
    J.$$(".cl-prog li").forEach(function (li) { var n = +li.dataset.s; li.className = n < st ? "done" : n === st ? "on" : ""; });
    var m = method(); J.$("#sHow").textContent = WAYS[m];
    var pi = J.$("#pHow"); if (pi && pi.dataset.m !== m) { pi.dataset.m = m; pi.innerHTML = PICON[m] || PICON.phone; }
    J.$("#cPhL").textContent = m === "whatsapp" ? "WhatsApp mobile" : m === "phone" ? "Phone we'll ring" : "Phone";
    var sd = J.$("#sDay"), stt = J.$("#sTime");
    sd.textContent = pickDay ? J.day(pickDay, { weekday: "long", day: "numeric", month: "long" }) : "Not picked yet"; sd.className = pickDay ? "" : "dim";
    stt.textContent = pickSlot ? both(pickSlot) : "Not picked yet"; stt.className = pickSlot ? "" : "dim";
    var bar = J.$("#cBar"); bar.hidden = !pickSlot || formSeen || !J.$("#cDone").hidden;
    document.body.classList.toggle("cl-barOn", !bar.hidden);
    if (pickSlot) { J.$("#bWhen").textContent = J.day(pickDay, { weekday: "short", day: "numeric", month: "short" }) + " · " + (AWAY ? lt(pickSlot) + " (" + J.time(pickSlot) + " UK)" : J.time(pickSlot)); J.$("#bHow").textContent = WAYS[m] + " · " + info.minutes + " min"; }
  }
  var formSeen = false;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { formSeen = es[0].isIntersecting; sync(); }, { threshold: 0.2 }).observe(form);
  J.$("#bGo").onclick = function () { form.scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(function () { var f = form.elements.name.value ? form.elements.email : form.elements.name; f.focus({ preventScroll: true }); }, 500); };
  // Month calendar: days with free times are bright, full days greyed out
  var today = new Date(), view = new Date(today.getFullYear(), today.getMonth(), 1), free = {};
  function lastDay() { return new Date(today.getFullYear(), today.getMonth(), today.getDate() + info.days_ahead); }
  async function drawDays() {
    var y = view.getFullYear(), m = view.getMonth(), first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, end = lastDay();
    J.$("#cMonth").textContent = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    J.$("#cPrev").disabled = y === today.getFullYear() && m === today.getMonth();
    J.$("#cNextM").disabled = new Date(y, m + 1, 1) > end;
    var from = new Date(Math.max(+first, +new Date(today.getFullYear(), today.getMonth(), today.getDate()))), to = new Date(Math.min(+new Date(y, m, n), +end));
    var need = from <= to && !(iso(from) in free);
    function paint() {
      var h = ""; for (var i = 0; i < lead; i++) h += "<span></span>";
      for (var d = 1; d <= n; d++) {
        var v = iso(new Date(y, m, d)), c = free[v], open = c > 0;
        h += '<button type="button" data-d="' + v + '"' + (open ? "" : " disabled") + ' aria-pressed="' + (v === pickDay) + '" class="' + (v === iso(today) ? "today " : "") + (c === 0 ? "full" : c == null ? "na" : "") + '" aria-label="' + J.day(v, { weekday: "long", day: "numeric", month: "long" }) + (open ? ", " + c + " free times" : ", no times") + '">' + d + "</button>";
      }
      days.innerHTML = h;
    }
    paint();
    if (need && J.sb) {
      days.classList.add("busy");
      var r = await J.sb.rpc("call_days", { d1: iso(from), d2: iso(to) });
      days.classList.remove("busy");
      (r.data || []).forEach(function (x) { free[x.d] = x.n; });
      if (view.getFullYear() === y && view.getMonth() === m) paint();
    }
  }
  J.$("#cPrev").onclick = function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawDays(); };
  J.$("#cNextM").onclick = function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawDays(); };
  // Open on the first day that has a free time
  async function firstFree() {
    for (var k = 0; k < 3; k++) {
      await drawDays();
      var d = Object.keys(free).sort().filter(function (x) { return free[x] > 0; })[0];
      if (d) { loadSlots(d); return; }
      if (J.$("#cNextM").disabled) break;
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
    }
    slots.innerHTML = '<p class="dim small">Nothing free in the next few weeks. Message us and we\'ll fit you in.</p>';
  }
  function drawSlots(list) {
    var g = [["Morning", []], ["Afternoon", []], ["Evening", []]];
    list.forEach(function (t) { var hr = hourOf(t); g[hr < 12 ? 0 : hr < 17 ? 1 : 2][1].push(t); });
    slots.innerHTML = (AWAY ? '<p class="dim small tzn">Times are in your time (' + place().replace(/[<>&"]/g, "") + '). UK time underneath.</p>' : "") + g.filter(function (x) { return x[1].length; }).map(function (x) {
      return '<div class="cl-tg"><div class="lbl">' + x[0] + '</div><div class="slots">' + x[1].map(function (t) { return '<button type="button" data-t="' + t + '" aria-pressed="' + (t === pickSlot) + '">' + (AWAY ? "<b>" + lt(t) + "</b><small>" + J.time(t) + " UK" + (dshift(t) ? " · " + dshift(t).slice(2, -1) : "") + "</small>" : J.time(t)) + "</button>"; }).join("") + "</div></div>";
    }).join("");
  }
  async function getSlots(d) { var r = await J.sb.rpc("call_slots", { d: d }); return r.error ? null : (r.data || []); }
  function setDay(d) {
    pickDay = d; pickSlot = null; form.hidden = true;
    J.$$("button", days).forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.d === d)); });
    J.$("#cSlotLbl").innerHTML = "<b>" + J.day(d, { weekday: "long" }) + "</b> " + J.day(d, { day: "numeric", month: "long" }); sync();
  }
  async function loadSlots(d) {
    setDay(d); slots.innerHTML = '<p class="dim small">Checking…</p>';
    if (!J.sb) { slots.innerHTML = '<p class="dim small">Booking isn\'t connected yet.</p>'; return; }
    var list = await getSlots(d);
    if (d !== pickDay) return;
    if (!list) { slots.innerHTML = '<p class="msg err">Couldn\'t load times. Try again.</p>'; return; }
    if (!list.length) { slots.innerHTML = '<p class="dim small">No times left on this day. Try another.</p>'; return; }
    drawSlots(list);
  }
  days.onclick = function (e) { var b = e.target.closest("button[data-d]"); if (b && !b.disabled) { moved = true; loadSlots(b.dataset.d); } };
  function pick(t) {
    pickSlot = t; J.$$("button", slots).forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.t === t)); });
    var first = form.hidden; form.hidden = false; sync();
    if (first && window.innerWidth > 900) form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  slots.onclick = function (e) { var b = e.target.closest("button[data-t]"); if (b) pick(b.dataset.t); };
  document.addEventListener("change", function (e) { if (e.target.name === "method") { moved = true; sync(); } });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".cl-way") && !moved) { moved = true; sync(); } });
  function calTimes() { var s = new Date(pickSlot), e = new Date(+s + info.minutes * 60000); function f(x) { return x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); } return [f(s), f(e)]; }
  form.onsubmit = async function (e) {
    e.preventDefault(); msg.textContent = "";
    var v = {}; ["name", "email", "phone", "business", "notes"].forEach(function (k) { v[k] = form.elements[k].value.trim(); });
    if (!pickSlot) { msg.textContent = "Pick a time first."; return; }
    if (!v.name) { msg.textContent = "Add your name."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { msg.textContent = "Check your email address."; return; }
    if (v.phone.replace(/\D/g, "").length < 10) { msg.textContent = "Add a phone number we can reach you on."; return; }
    var m = method(), go = J.$("#cGo"); go.disabled = true; go.textContent = "Booking…";
    var r = await J.call("hq-public", { action: "call", starts_at: pickSlot, method: m, brief_id: qs.get("brief") || null, brief_ref: (form.elements.brief_ref.value || "").trim(), request: reqT, name: v.name, email: v.email, phone: v.phone, business: v.business, notes: v.notes });
    go.disabled = false; go.textContent = "Book my call";
    if (r.error) { msg.textContent = r.error.message; if (/taken|gone/i.test(r.error.message)) loadSlots(pickDay); return; }
    J.$("#cBox").hidden = true; J.$("#cDone").hidden = false; sync();
    J.$("#cWhen").textContent = new Date(pickSlot).toLocaleString("en-GB", AWAY ? { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" } : { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }) + (AWAY ? " your time (" + J.time(pickSlot) + " UK time)" : "");
    var how = m === "meet" ? "Google Meet video call. The link is in your confirmation email." : m === "whatsapp" ? "We'll video call you on WhatsApp at " + v.phone + "." : "We'll ring you on " + v.phone + ".";
    J.$("#cHow").textContent = how;
    // Add to calendar: Google link, and an .ics file for Apple / Outlook
    var t = calTimes(), title = "Call with JE Design (" + WAYS[m] + ")";
    J.$("#cGcal").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: title, dates: t[0] + "/" + t[1], details: how + "\nNeed to change it? Reply to your confirmation email.", location: m === "meet" ? "Google Meet (link in your email)" : "" });
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JE Design//Call//EN", "BEGIN:VEVENT", "UID:" + t[0] + "-" + Math.random().toString(36).slice(2) + "@je-design.co.uk", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""), "DTSTART:" + t[0], "DTEND:" + t[1], "SUMMARY:" + title, "DESCRIPTION:" + how.replace(/[,;]/g, "\\$&"), "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:" + title, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    J.$("#cIcs").href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    var q = new URLSearchParams({ name: v.name, email: v.email, phone: v.phone, business: v.business }); J.$("#cBrief").href = "brief.html?" + q;
    J.$("#cDone").scrollIntoView({ behavior: "smooth", block: "center" });
  };
  sync();
  if (J.sb) J.sb.rpc("call_info").then(function (r) { if (r.data) { info = Object.assign(info, r.data); J.$("#cMins").textContent = info.minutes; J.$("#sMins").textContent = info.minutes; } firstFree(); });
  else drawDays();
})();
// WhatsApp: a quick note when it's picked, plus "message us now" if JE Design's WhatsApp number is set
(function () {
  var J = window.JE, note = document.getElementById("cWa"); if (!note || !J) return;
  document.addEventListener("change", function (e) {
    if (e.target.name !== "method") return;
    var wa = ((J.style && J.style()) || {}).whatsapp, link = window.JE_waLink ? window.JE_waLink(wa) : "";
    note.hidden = e.target.value !== "whatsapp";
    note.innerHTML = "We'll video call you on WhatsApp at the mobile you give in step 3." + (link ? ' Rather message first? <a class="link" target="_blank" rel="noopener" href="' + link + '">Chat to us on WhatsApp</a>.' : "");
  });
})();
