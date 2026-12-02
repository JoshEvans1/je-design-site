(function () {
  var J = window.JE, qs = new URLSearchParams(location.search);
  var days = J.$("#cDays"), slots = J.$("#cSlots"), form = J.$("#cForm"), msg = J.$("#cMsg");
  var info = { minutes: 30, days_ahead: 28 }, pickDay = null, pickSlot = null;
  ["name", "email", "phone", "business"].forEach(function (k) { if (qs.get(k)) form.elements[k].value = qs.get(k); });
  if (qs.get("ref")) form.elements.brief_ref.value = qs.get("ref");
  // Signed in: fill in their details and their latest brief reference
  J.sb.auth.getSession().then(function (s) { if (!s.data.session) return; J.sb.rpc("my_projects").then(function (r) { var p = r.data || {}, em = s.data.session.user && s.data.session.user.email;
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
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function drawDays() {
    var h = "", d = new Date();
    for (var n = 0; n <= info.days_ahead; n++) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
      h += '<button type="button" data-d="' + iso(x) + '" aria-pressed="false"><small>' + x.toLocaleDateString("en-GB", { weekday: "short" }) + "</small><b>" + x.getDate() + "</b><small>" + x.toLocaleDateString("en-GB", { month: "short" }) + "</small></button>";
    }
    days.innerHTML = h;
  }
  async function loadSlots(d) {
    slots.innerHTML = '<p class="dim small">Checking…</p>'; form.hidden = true; pickSlot = null;
    if (!J.sb) { slots.innerHTML = '<p class="dim small">Booking isn\'t connected yet.</p>'; return; }
    var r = await J.sb.rpc("call_slots", { d: d });
    if (r.error) { slots.innerHTML = '<p class="msg err">Couldn\'t load times. Try again.</p>'; return; }
    var list = r.data || [];
    if (!list.length) { slots.innerHTML = '<p class="dim small">No times left on this day. Try another.</p>'; return; }
    slots.innerHTML = list.map(function (t) { return '<button type="button" data-t="' + t + '" aria-pressed="false">' + J.time(t) + "</button>"; }).join("");
  }
  days.onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    J.$$("button", days).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    pickDay = b.dataset.d; J.$("#cSlotLbl").textContent = "Pick a time on " + J.day(pickDay, { weekday: "long", day: "numeric", month: "long" });
    loadSlots(pickDay);
  };
  slots.onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    J.$$("button", slots).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    pickSlot = b.dataset.t; form.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  form.onsubmit = async function (e) {
    e.preventDefault(); msg.textContent = "";
    var v = {}; ["name", "email", "phone", "business", "notes"].forEach(function (k) { v[k] = form.elements[k].value.trim(); });
    if (!v.name) { msg.textContent = "Add your name."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { msg.textContent = "Check your email address."; return; }
    if (v.phone.replace(/\D/g, "").length < 10) { msg.textContent = "Add a phone number we can reach you on."; return; }
    var method = (J.$('input[name="method"]:checked') || {}).value || "phone";
    var go = J.$("#cGo"); go.disabled = true; go.textContent = "Booking…";
    var r = await J.call("hq-public", { action: "call", starts_at: pickSlot, method: method, brief_id: qs.get("brief") || null, brief_ref: (form.elements.brief_ref.value || "").trim(), request: reqT, name: v.name, email: v.email, phone: v.phone, business: v.business, notes: v.notes });
    go.disabled = false; go.textContent = "Book my call";
    if (r.error) { msg.textContent = r.error.message; if (/taken|gone/i.test(r.error.message)) loadSlots(pickDay); return; }
    J.$("#cBox").hidden = true; J.$("#cDone").hidden = false;
    J.$("#cWhen").textContent = new Date(pickSlot).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
    J.$("#cHow").textContent = method === "meet" ? "Google Meet video call. The link is in your confirmation email." : "We'll ring you on " + v.phone + ".";
    var q = new URLSearchParams({ name: v.name, email: v.email, phone: v.phone, business: v.business }); J.$("#cBrief").href = "brief.html?" + q;
  };
  drawDays();
  if (J.sb) J.sb.rpc("call_info").then(function (r) { if (r.data) { info = r.data; J.$("#cMins").textContent = info.minutes; drawDays(); } });
})();
