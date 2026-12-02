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
      (C.length ? '<h2 class="h3" style="margin:22px 0 12px">Your calls</h2><div class="panel">' + C.map(function (c) { return '<div class="row between qrow"><b>' + J.day(c.starts_at, { weekday: "long", day: "numeric", month: "long" }) + " · " + new Date(c.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + '</b><span class="dim small">' + (c.method === "meet" ? "Google Meet" : "Phone call") + "</span></div>"; }).join("") + "</div>" : "");
  }
  async function load() {
    var s = await J.sb.auth.getSession(); if (!s.data.session) { location.replace("login.html"); return; }
    var r = await J.sb.rpc("my_account"), pr = await J.sb.rpc("my_projects"), P = (pr && pr.data) || {};
    J.PROJ = P;
    if (!r.data) {
      // Not a customer yet: someone who's sent a brief, booked a call or had a quote
      J.$("#aWho").textContent = P.business || P.name || "Your account";
      J.$$(".side a.tab[data-v]").forEach(function (a) { a.hidden = true; }); J.$("#aTitle").textContent = "Hi" + (P.name ? " " + P.name.split(" ")[0] : "");
      var empty = !(P.briefs || []).length && !(P.quotes || []).length && !(P.calls || []).length;
      view.innerHTML = (empty ? '<div class="panel stack"><span class="pill ok" style="align-self:flex-start">Your account is ready</span><h2 class="h3">What would you like to do first?</h2><p class="mute">Tell us what you need and we\'ll send you ideas and a quote. Everything you send shows up here, with a reference number and a tracker so you can see where it\'s up to.</p></div>' : projects(P)) +
        '<div class="row" style="margin-top:22px;flex-wrap:wrap"><a class="btn pri" href="brief.html">' + (empty ? "Send us a brief" : "Send another brief") + '</a><a class="btn" href="call.html">Book a free call</a><a class="btn" href="index.html#demos">Try the demos</a></div>';
      return;
    }
    A = r.data; J.$("#aWho").textContent = A.business_name; render();
    J.sb.rpc("my_call_request").then(function (q) { var d = q && q.data; if (!d || !d.token || J.$("#aCallReq")) return; var v = J.$("#aView"); if (!v) return; v.insertAdjacentHTML("beforebegin", '<a class="banner info" id="aCallReq" href="call.html?r=' + J.esc(d.token) + '" style="display:block;margin-bottom:18px"><b>We\'d like a quick call with you' + (d.note ? ": " + J.esc(d.note) : "") + '</b> · Pick a time that suits you →</a>'); });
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
        '<div class="stat' + (unpaid ? " bad" : "") + '"><span>Balance due</span><b>' + J.money(A.balance_due_pence, true) + "</b></div></div>" +
        '<div class="panel">' + kv([
          ["Business", J.esc(A.business_name)], ["Website", A.domain ? '<a class="link" href="https://' + J.esc(A.domain) + '">' + J.esc(A.domain) + "</a>" : "–"],
          ["Plan", J.esc(A.plan_name || "–") + (A.texts_addon ? " + texts" : "")], ["Term", free() ? "Free" : TERM[A.term] || A.term],
          ["Started", J.day(A.start_date)], [A.term === "prepaid" ? "Paid up until" : "Contract ends", A.term !== "monthly" ? J.day(A.contract_end) : "Rolling monthly"],
          ["Next payment", free() ? "–" : (A.next_payment_date ? J.day(A.next_payment_date) + " · " + J.money(A.next_payment_pence, true) : "–")],
          ["Balance due on next payment", free() ? "–" : J.money(A.balance_due_pence + (A.next_payment_pence || 0), true)]
        ]) + "</div>";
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
      return '<div class="panel stack" id="edBox" style="margin-bottom:20px"><p class="dim">Loading…</p></div><div class="panel stack"><div class="thread" id="thr">' + (m.length ? m.map(function (x) { return '<div class="bubble' + (x.from_customer ? " me" : "") + '">' + J.esc(x.body) + "<small>" + (x.from_customer ? "You" : "JE Design") + " · " + new Date(x.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + (x.kind !== "message" ? " · " + x.kind.replace("_", " ") : "") + "</small></div>"; }).join("") : '<p class="dim small">Send us a message about anything: a change to your site, a problem, an idea.</p>') +
        '</div><form id="mForm" class="stack"><label class="field"><span>Message</span><textarea class="inp" name="body" required></textarea></label><div class="row between"><span class="msg" id="mMsg"></span><button class="btn pri">Send</button></div></form></div>';
    },
    plan: function () {
      if (free()) return '<div class="panel"><p>You\'re on a free plan with everything switched on. Need anything changed? <a href="#messages" class="link">Send us a message</a>.</p></div>';
      var canSwitch = !A.custom_plan && A.has_card;
      var plans = (A.plans || []).map(function (p) {
        var price = A.term === "contract12" ? Math.round(p.monthly_pence * (100 - (J.style().contract_discount_pct == null ? 10 : J.style().contract_discount_pct)) / 100) : A.term === "prepaid" ? Math.round(p.monthly_pence * (12 - (J.style().prepaid_months_free == null ? 2 : J.style().prepaid_months_free)) / 12) : p.monthly_pence, cur = p.id === A.plan_id && !A.custom_plan;
        return '<div class="card price' + (cur ? " hot" : "") + '"><strong class="h3 row between">' + J.esc(p.name) + (cur ? ' <span class="chip-solid">Your plan</span>' : "") + '</strong><span class="amt">' + J.money(price) + "<small>/month</small></span><p>" + J.esc(p.blurb) + "</p>" +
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
    J.$("#aTitle").textContent = { overview: "Hi" + (A.contact_name ? " " + A.contact_name.split(" ")[0] : ""), billing: "Billing", quotes: "Quotes", messages: "Messages", plan: "Your plan" }[v];
    J.$("#aPill").innerHTML = free() ? '<span class="pill ac">Free plan</span>' : PS[A.payment_status] || "";
    view.innerHTML = V[v]() + (v === "overview" && J.PROJ ? '<div style="margin-top:26px">' + projects(J.PROJ) + "</div>" : "") + (v === "plan" ? '<div id="addons"></div>' : "");
    bind(v);
    if (v === "plan") addons();
    var th = J.$("#thr"); if (th) th.scrollTop = th.scrollHeight;
    if (v === "messages") edits();
  }
  // Add-ons they can switch on themselves
  async function addons() {
    var box = J.$("#addons"); if (!box || free()) return;
    var r = await J.sb.rpc("my_addons"), a = (r && r.data) || {}, price = J.money(a.price_pence == null ? 500 : a.price_pence);
    var want = /add=reports/.test(location.search);
    box.innerHTML = '<div class="panel addon' + (want && !a.reports ? " hl" : "") + '" style="margin-top:20px"><div class="row between" style="flex-wrap:wrap;gap:12px"><div><b>Accountant reports</b> <span class="pill ' + (a.reports ? "ok" : "ac") + '">' + (a.reports ? "On" : price + "/month") + '</span><p class="dim small" style="margin:6px 0 0">Month, quarter and tax-year totals, online vs in-salon payments, vouchers and packages, ready to send to your accountant.</p></div>' +
      (a.reports ? "" : a.can_add ? '<button class="btn pri" id="addRep">Add to my plan</button>' : '<a class="btn" href="#messages">Ask us to add it</a>') + '</div><span class="msg" id="addMsg"></span></div>';

    if (a.plan === "starter") box.insertAdjacentHTML("beforeend", '<div class="panel addon' + (/add=nobadge/.test(location.search) && !a.nobadge ? " hl" : "") + '" style="margin-top:14px"><div class="row between" style="flex-wrap:wrap;gap:12px"><div><b>Remove “Powered by JE Design”</b> <span class="pill ' + (a.nobadge ? "ok" : "ac") + '">' + (a.nobadge ? "Removed" : J.money(a.nobadge_pence == null ? 300 : a.nobadge_pence) + "/month") + '</span><p class="dim small" style="margin:6px 0 0">Hides the small badge in the corner of your website.</p></div>' + (a.nobadge ? "" : a.can_add ? '<button class="btn pri" data-addon="nobadge">Remove the badge</button>' : '<a class="btn" href="#messages">Ask us to remove it</a>') + "</div></div>");
    J.$$("[data-addon], #addRep", box).forEach(function (b) {
      b.onclick = async function () {
        var kind = b.id === "addRep" ? "reports" : b.dataset.addon, nm = kind === "reports" ? "accountant reports" : "removing the badge", pr = kind === "reports" ? price : J.money(a.nobadge_pence == null ? 300 : a.nobadge_pence);
        if (!confirm("Add " + nm + " for " + pr + " a month? It's added to your monthly bill and switches on straight away. We'll email you a confirmation.")) return;
        var t = b.textContent; b.disabled = true; b.textContent = "Adding…";
        var x = await J.call("hq-billing", { action: "add_addon", addon: kind });
        if (x.error) { b.disabled = false; b.textContent = t; J.$("#addMsg").textContent = x.error.message; return; }
        J.toast(kind === "reports" ? "Reports added. Open the Reports tab in your diary." : "Done. The badge is gone from your website."); addons();
      };
    });
  }
  function bind(v) {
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
