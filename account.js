(function () {
  var J = window.JE, A = null, view = J.$("#aView");
  var TERM = { monthly: "Monthly", contract12: "12-month contract (10% off)", prepaid: "Prepaid" };
  var PS = { paid: '<span class="pill ok">Paid up</span>', due: '<span class="pill warn">Payment due</span>', overdue: '<span class="pill bad">Overdue</span>', failed: '<span class="pill bad">Payment failed</span>', none: "" };
  async function load() {
    var s = await J.sb.auth.getSession(); if (!s.data.session) { location.replace("login.html"); return; }
    var r = await J.sb.rpc("my_account");
    if (!r.data) { location.replace("login.html"); return; }
    A = r.data; J.$("#aWho").textContent = A.business_name; render();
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
          ["Started", J.day(A.start_date)], ["Contract ends", A.term === "contract12" ? J.day(A.contract_end) : "Rolling monthly"],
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
      return '<div class="panel stack"><div class="thread" id="thr">' + (m.length ? m.map(function (x) { return '<div class="bubble' + (x.from_customer ? " me" : "") + '">' + J.esc(x.body) + "<small>" + (x.from_customer ? "You" : "JE Design") + " · " + new Date(x.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + (x.kind !== "message" ? " · " + x.kind.replace("_", " ") : "") + "</small></div>"; }).join("") : '<p class="dim small">Send us a message about anything: a change to your site, a problem, an idea.</p>') +
        '</div><form id="mForm" class="stack"><label class="field"><span>Message</span><textarea class="inp" name="body" required></textarea></label><div class="row between"><span class="msg" id="mMsg"></span><button class="btn pri">Send</button></div></form></div>';
    },
    plan: function () {
      if (free()) return '<div class="panel"><p>You\'re on a free plan with everything switched on. Need anything changed? <a href="#messages" class="link">Send us a message</a>.</p></div>';
      var canSwitch = !A.custom_plan && A.has_card;
      var plans = (A.plans || []).map(function (p) {
        var price = A.term === "contract12" ? Math.round(p.monthly_pence * 0.9) : p.monthly_pence, cur = p.id === A.plan_id && !A.custom_plan;
        return '<div class="card price' + (cur ? " hot" : "") + '"><strong class="h3 row between">' + J.esc(p.name) + (cur ? ' <span class="chip-solid">Your plan</span>' : "") + '</strong><span class="amt">' + J.money(price) + "<small>/month</small></span><p>" + J.esc(p.blurb) + "</p>" +
          (canSwitch && !cur ? '<button class="btn" data-switch="' + p.id + '">Switch to ' + J.esc(p.name) + "</button>" : "") + "</div>";
      }).join("");
      return (A.custom_plan ? '<div class="banner info" style="margin-bottom:20px">You\'re on a custom plan (' + J.esc(A.plan_name) + "). To change it, send us a request below and we'll sort it.</div>" : !A.has_card ? '<div class="banner info" style="margin-bottom:20px">Want to change plan? Send us a request below.</div>' : "") +
        '<div class="grid" style="--min:260px">' + plans + "</div>" +
        '<p class="msg err" id="pMsg" style="margin-top:12px"></p>' +
        (A.custom_plan || !A.has_card ? '<form id="prForm" class="panel stack" style="margin-top:24px"><h2 class="h3">Request a change</h2><textarea class="inp" name="body" placeholder="What would you like to change?" required></textarea><div class="row between"><span class="msg" id="prMsg"></span><button class="btn pri">Send request</button></div></form>' : "") +
        '<div class="panel stack" style="margin-top:30px"><h2 class="h3">Cancel your plan</h2>' +
        (A.cancel_effective ? "<p>Your plan ends on <b>" + J.day(A.cancel_effective) + "</b>. Your website stays live until then.</p>" :
          "<p class=\"mute\">We need 30 days' notice. Your website stays live until the end of the notice period." + (A.term === "contract12" && A.contract_end ? " You're on a 12-month contract until " + J.day(A.contract_end) + ", so the plan will end on whichever date is later." : "") + '</p><div><button class="btn danger" data-act="cancel">Give 30 days\' notice</button></div>') + '<p class="msg" id="cMsg"></p></div>';
    }
  };
  function render() {
    var v = (location.hash || "#overview").slice(1); if (!V[v]) v = "overview";
    J.$$(".side a.tab[data-v]").forEach(function (a) { if (a.dataset.v === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    J.$("#aTitle").textContent = { overview: "Hi" + (A.contact_name ? " " + A.contact_name.split(" ")[0] : ""), billing: "Billing", quotes: "Quotes", messages: "Messages", plan: "Your plan" }[v];
    J.$("#aPill").innerHTML = free() ? '<span class="pill ac">Free plan</span>' : PS[A.payment_status] || "";
    view.innerHTML = V[v]();
    bind(v);
    var th = J.$("#thr"); if (th) th.scrollTop = th.scrollHeight;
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
