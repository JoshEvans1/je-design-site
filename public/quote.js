(function () {
  var J = window.JE, box = J.$("#qBox"), t = new URLSearchParams(location.search).get("t") || "";
  var paid = new URLSearchParams(location.search).get("paid");
  async function load() {
    if (!J.sb || !/^[0-9a-f-]{36}$/i.test(t)) { box.innerHTML = '<p class="mute">We couldn\'t find that quote. Check the link in your email.</p>'; return; }
    var r = await J.sb.rpc("quote_by_token", { t: t }); var q = r.data;
    if (!q) { box.innerHTML = '<p class="mute">We couldn\'t find that quote. Check the link in your email.</p>'; return; }
    var dep = Math.round(q.total_pence * q.deposit_pct / 100);
    var expired = q.valid_until && new Date(q.valid_until + "T23:59:59") < new Date() && q.status === "sent";
    var st = { sent: '<span class="pill ac">Waiting for you</span>', accepted: '<span class="pill warn">Accepted · deposit due</span>', paid: '<span class="pill ok">Deposit paid</span>', declined: '<span class="pill">Declined</span>' }[q.status] || "";
    box.innerHTML =
      '<div class="row between"><a href="index.html" class="logo"><svg class="mk" viewBox="0 0 2946 1490" aria-hidden="true"><path fill="currentColor" d="M586 1510C931 1510 1124 1335 1124 1022V0H726V1030C726 1142 676 1196 586 1196C495 1196 444 1142 444 1032V931H40V1024C40 1336 236 1510 586 1510ZM1234 1490H2304V1164H1638V896H2252V578H1638V326H2308V0H1234Z"/><rect x="2536" y="1080" width="410" height="410" fill="var(--ac)"/></svg><span class="lw">Design</span>' + "</a>" + st + "</div>" +
      '<div class="row between noprint" style="margin-top:18px;justify-content:flex-end"><button type="button" class="btn sm" id="qPdf">Download PDF</button></div>' +
      '<h1 class="h2" style="margin:14px 0 6px">' + J.esc(q.title) + "</h1>" +
      '<p class="mute">For ' + J.esc(q.to_name || "you") + " · " + J.day(q.created_at) + (q.valid_until ? " · valid until " + J.day(q.valid_until) : "") + "</p>" +
      (paid ? '<div class="banner info" style="margin-top:20px">Thanks, your payment went through. We\'ll be in touch to get started.</div>' : "") +
      '<div class="scroll" style="margin-top:26px"><table class="tbl"><thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead><tbody>' +
      (q.items || []).map(function (i) { var qty = +i.qty || 1; return "<tr><td>" + J.esc(i.desc) + '</td><td style="text-align:right">' + qty + '</td><td style="text-align:right">' + J.money(i.pence, true) + '</td><td style="text-align:right">' + J.money(qty * i.pence, true) + "</td></tr>"; }).join("") +
      '</tbody><tfoot><tr><td colspan="3" style="text-align:right;padding-top:16px"><b>Total</b></td><td style="text-align:right;padding-top:16px"><b style="font-family:var(--h);font-size:22px">' + J.money(q.total_pence, true) + "</b></td></tr>" +
      (q.monthly_pence ? '<tr><td colspan="3" style="text-align:right">Then monthly</td><td style="text-align:right">' + J.money(q.monthly_pence, true) + "/month</td></tr>" : "") +
      "</tfoot></table></div>" +
      (q.notes ? '<div style="margin-top:22px;white-space:pre-wrap" class="mute">' + J.esc(q.notes) + "</div>" : "") +
      (q.status === "sent" || q.status === "accepted" ? (expired ? '<p class="banner" style="margin-top:26px">This quote has expired. Get in touch and we\'ll update it.</p>' :
        (q.status === "sent" ? '<div class="panel stack" style="margin-top:30px;padding:22px"><b>Accept this quote</b><label class="field"><span>Type your full name to sign</span><input class="inp" id="qSign" autocomplete="name" maxlength="120"></label><label class="row small"><input type="checkbox" id="qAgree"> I accept this quote and <a class="link" href="terms.html" target="_blank" rel="noopener">JE Design\'s terms</a></label></div>' : (q.signed_name ? '<p class="dim small" style="margin-top:24px">Accepted and signed by ' + J.esc(q.signed_name) + (q.signed_at ? " on " + J.day(q.signed_at) : "") + ".</p>" : "")) +
        '<div class="row between" style="margin-top:30px;padding-top:24px;border-top:1px solid var(--line)"><div><b>' + (dep ? "Deposit to start: " + J.money(dep, true) + " (" + q.deposit_pct + "%)" : "No deposit needed") + '</b><p class="dim small">Paid securely by card through Stripe.</p></div><div class="row">' +
        (q.status === "sent" ? '<button class="btn" id="qNo">Decline</button>' : "") + '<button class="btn pri big" id="qYes">' + (dep ? "Accept and pay deposit" : "Accept quote") + "</button></div></div><p class=\"msg err\" id=\"qMsg\"></p>") : "") +
      ('<p class="tiny dim" style="margin-top:30px">' + J.esc(J.legal()) + "</p>");
    J.$("#qPdf").onclick = function () { window.print(); };
    if (/[?&]print=1/.test(location.search) && !window.__printed) { window.__printed = true; setTimeout(function () { window.print(); }, 600); }
    var y = J.$("#qYes"), n = J.$("#qNo");
    if (y) y.onclick = async function () { var sg = J.$("#qSign"), ag = J.$("#qAgree"); if (sg && (sg.value.trim().length < 3 || !ag.checked)) { J.$("#qMsg").textContent = "Type your full name and tick the box to accept."; (sg.value.trim().length < 3 ? sg : ag).focus(); return; } y.disabled = true; y.textContent = "Opening payment…"; var r = await J.call("hq-billing", { action: "quote_accept", token: t, signed_name: sg ? sg.value.trim() : "", agree: ag ? ag.checked : false }); if (r.error) { y.disabled = false; y.textContent = "Try again"; J.$("#qMsg").textContent = r.error.message; return; } if (r.data.url) location.href = r.data.url; else load(); };
    if (n) n.onclick = async function () { if (!confirm("Decline this quote?")) return; await J.call("hq-public", { action: "quote_decline", token: t }); load(); };
  }
  load();
})();
