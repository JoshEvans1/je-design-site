// JE Design HQ dashboard
(function () {
  var J = window.JE, sb = J.sb, $ = J.$, $$ = J.$$, esc = J.esc, money = J.money, day = J.day;
  var ME = null, view = $("#hView"), D = {}, seg = { customers: "all", calls: "upcoming", briefs: "new", quotes: "open" };
  var ROLE = { owner: "Owner", admin: "Admin", sales: "Sales", support: "Support" };
  var CAT = { paying: "Paying", free: "Free", prospect: "Prospect" };
  var STATUS = { lead: "Lead", setup: "Setting up", live: "Live", paused: "Paused", cancelled: "Cancelled" };
  var TERM = { monthly: "Monthly", contract12: "12-month contract", prepaid: "Prepaid" };
  var PAY = { paid: ["ok", "Paid"], due: ["warn", "Due"], overdue: ["bad", "Overdue"], failed: ["bad", "Failed"], none: ["", "No billing"] };
  var FEATS = [["page_gallery", "Gallery page"], ["page_about", "About page"], ["page_services", "Services page"], ["home_reviews", "Reviews on home page"], ["tab_clients", "Clients tab"], ["tab_reviews", "Reviews tab"], ["tab_services", "Services tab"], ["payments", "Deposits & payments"], ["staff_accounts", "Staff accounts"], ["phone_calendar", "Phone calendar"], ["app", "Home-screen app"], ["texts", "Texts"]];

  function admin() { return ME && (ME.role === "owner" || ME.role === "admin"); }
  function seller() { return admin() || (ME && ME.role === "sales"); }
  function pill(cls, t) { return '<span class="pill ' + (cls || "") + '">' + esc(t) + "</span>"; }
  function payPill(c) { if (c.category === "free") return pill("ac", "Free"); if (c.category === "prospect") return pill("", "Prospect"); var p = PAY[c.payment_status] || PAY.none; return pill(p[0], p[1]); }
  function unpaid(c) { return c.category === "paying" && ["due", "overdue", "failed"].indexOf(c.payment_status) >= 0; }
  function pounds(p) { return ((+p || 0) / 100).toFixed(2); }
  function pence(v) { return Math.round(parseFloat(String(v).replace(/[^0-9.]/g, "")) * 100) || 0; }
  function when(t) { return new Date(t).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }); }
  function kv(pairs) { return '<div class="kv">' + pairs.map(function (p) { return "<div><span>" + p[0] + "</span><b>" + p[1] + "</b></div>"; }).join("") + "</div>"; }
  function opts(map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + esc(map[k]) + "</option>"; }).join(""); }
  function segs(name, list) { return '<div class="seg" data-seg="' + name + '">' + list.map(function (x) { return '<button type="button" data-k="' + x[0] + '" aria-pressed="' + (seg[name] === x[0]) + '">' + esc(x[1]) + (x[2] != null ? " · " + x[2] : "") + "</button>"; }).join("") + "</div>"; }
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
    ]);
    D.ov = rs[0].data || {}; D.cust = rs[1].data || []; D.plans = rs[2].data || []; D.calls = rs[3].data || []; D.briefs = rs[4].data || []; D.quotes = rs[5].data || []; D.msgs = rs[6].data || []; D.hosts = rs[7].data || [];
    if (seller()) { var iv = await sb.from("hq_invoices").select("*").order("created_at.desc"); D.inv = iv.data || []; }
    if (admin()) { var st = await Promise.all([sb.from("hq_staff").select("*").order("created_at"), sb.from("hq_settings").select("*").eq("id", 1).single(), sb.from("hq_hours").select("*").order("weekday"), sb.from("hq_blocks").select("*").order("starts_at")]); D.staff = st[0].data || []; D.set = st[1].data || {}; D.hours = st[2].data || []; D.blocks = st[3].data || []; }
    var nb = D.briefs.filter(function (b) { return b.status === "new"; }).length, nc = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.starts_at) > new Date(); }).length, nm = D.msgs.filter(function (m) { return m.from_customer && !m.read_at; }).length;
    [["#nBriefs", nb], ["#nCalls", nc], ["#nMsgs", nm]].forEach(function (x) { var el = $(x[0]); el.hidden = !x[1]; el.textContent = x[1]; });
  }
  function cust(id) { return D.cust.filter(function (c) { return c.id === id; })[0]; }
  function plan(id) { return D.plans.filter(function (p) { return p.id === id; })[0]; }

  // ---------- views ----------
  var V = {};
  V.overview = function () {
    var o = D.ov, bad = D.cust.filter(unpaid), up = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.starts_at) > new Date(); }).slice(0, 5), nb = D.briefs.filter(function (b) { return b.status === "new"; }).slice(0, 5);
    return '<div class="stats">' +
      '<div class="stat"><span>Monthly income</span><b>' + money(o.mrr_pence) + "</b></div>" +
      '<div class="stat"><span>Paying customers</span><b>' + (o.paying || 0) + "</b></div>" +
      '<div class="stat"><span>Free</span><b>' + (o.free || 0) + "</b></div>" +
      '<div class="stat' + (o.unpaid ? " bad" : "") + '"><span>Unpaid</span><b>' + (o.unpaid || 0) + (o.owed_pence ? ' <small class="small" style="font-size:14px">' + money(o.owed_pence, true) + "</small>" : "") + "</b></div>" +
      '<div class="stat"><span>New briefs</span><b>' + (o.new_briefs || 0) + "</b></div>" +
      '<div class="stat"><span>Calls coming up</span><b>' + (o.calls_upcoming || 0) + "</b></div></div>" +
      (bad.length ? '<h2 class="h3" style="margin:10px 0 14px">Needs chasing</h2><div class="list" style="margin-bottom:30px">' + bad.map(function (c) { return '<a class="item flag" href="#customers/' + c.id + '"><div class="hd"><div><div class="ttl">' + esc(c.business_name) + '</div><div class="sub">' + money(c.balance_due_pence, true) + " owed" + (c.next_payment_date ? " · next payment " + day(c.next_payment_date) : "") + "</div></div>" + payPill(c) + "</div></a>"; }).join("") + "</div>" : "") +
      '<div class="grid" style="--min:340px"><div><h2 class="h3" style="margin-bottom:14px">Next calls</h2>' + (up.length ? '<div class="list">' + up.map(function (c) { return '<a class="item" href="#calls"><div class="hd"><div><div class="ttl">' + esc(c.name) + (c.business ? " · " + esc(c.business) : "") + '</div><div class="sub">' + when(c.starts_at) + " · " + (c.method === "meet" ? "Google Meet" : "Phone " + esc(c.phone)) + "</div></div></div></a>"; }).join("") + "</div>" : '<div class="empty">No calls booked.</div>') + "</div>" +
      '<div><h2 class="h3" style="margin-bottom:14px">New briefs</h2>' + (nb.length ? '<div class="list">' + nb.map(function (b) { return '<a class="item" href="#briefs"><div class="hd"><div><div class="ttl">' + esc(b.business || b.name) + '</div><div class="sub">' + esc((b.answers.need || []).join(", ")) + " · " + day(b.created_at) + "</div></div></div></a>"; }).join("") + "</div>" : '<div class="empty">Nothing new.</div>') + "</div></div>";
  };

  V.customers = function (sub) {
    var L = D.cust, n = function (f) { return L.filter(f).length; };
    var f = { all: function (c) { return c.category !== "prospect"; }, paying: function (c) { return c.category === "paying"; }, free: function (c) { return c.category === "free"; }, prospect: function (c) { return c.category === "prospect"; }, unpaid: unpaid }[seg.customers];
    var list = L.filter(f);
    return segs("customers", [["all", "All", n(f === null ? null : function (c) { return c.category !== "prospect"; })], ["paying", "Paying", n(function (c) { return c.category === "paying"; })], ["free", "Free", n(function (c) { return c.category === "free"; })], ["unpaid", "Unpaid", n(unpaid)], ["prospect", "Prospects", n(function (c) { return c.category === "prospect"; })]]) +
      (list.length ? '<div class="list">' + list.map(function (c) { return custItem(c, sub === c.id); }).join("") + "</div>" : '<div class="empty">No customers here yet.</div>');
  };
  function custItem(c, open) {
    var p = plan(c.plan_id), s = c.stats || {}, hosts = D.hosts.filter(function (h) { return h.customer_id === c.id; });
    var msgs = D.msgs.filter(function (m) { return m.customer_id === c.id; }), unread = msgs.filter(function (m) { return m.from_customer && !m.read_at; }).length;
    var planName = c.custom_plan ? (c.custom_name || "Custom") : p ? p.name : "No plan";
    return '<details class="item' + (unpaid(c) ? " flag" : "") + '" data-c="' + c.id + '"' + (open ? " open" : "") + "><summary><div><div class=\"ttl\">" + esc(c.business_name) + (unread ? ' <span class="pill ac">' + unread + " new</span>" : "") + '</div><div class="sub">' + esc(planName) + (c.category === "paying" ? " · " + money(c.monthly_pence, true) + "/mo" : "") + " · " + (STATUS[c.status] || c.status) + (c.domain ? " · " + esc(c.domain) : "") + "</div></div>" + payPill(c) + "</summary>" +
      '<div class="bd">' +
      kv([["Contact", esc(c.contact_name || "–") + (c.email ? '<br><a class="link small" href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>" : "") + (c.phone ? '<br><a class="link small" href="tel:' + esc(c.phone) + '">' + esc(c.phone) + "</a>" : "")],
        ["Plan", esc(planName) + (c.texts_addon ? " + texts" : "")], ["Term", TERM[c.term] || c.term], ["Monthly", c.category === "free" ? "Free" : money(c.monthly_pence, true)],
        ["Start date", day(c.start_date)], ["End date", c.term === "contract12" ? day(c.contract_end) : c.cancel_effective ? "Ends " + day(c.cancel_effective) : "Rolling"],
        ["Next payment", c.next_payment_date ? day(c.next_payment_date) + " · " + money(c.next_payment_pence, true) : "–"], ["Balance due", '<span' + (c.balance_due_pence > 0 ? ' style="color:var(--bad)"' : "") + ">" + money(c.balance_due_pence, true) + "</span>"]]) +
      '<div class="panel" style="padding:18px"><div class="row between" style="margin-bottom:12px"><b>Their site</b><div class="row">' + (c.domain ? '<a class="btn sm" target="_blank" rel="noopener" href="https://' + esc(c.domain) + '">Open site</a><a class="btn sm" target="_blank" rel="noopener" href="https://' + esc(c.domain) + '/admin.html">Open admin</a>' : "") + (c.site_url ? '<button class="btn sm" data-a="stats">Refresh numbers</button>' : "") + "</div></div>" +
      (c.site_url ? kv([["Site", c.site_ok === false ? '<span style="color:var(--bad)">Not responding</span>' : c.site_ok ? '<span style="color:var(--ok)">Up</span>' : "–"], ["Bookings this month", s.bookings_month != null ? s.bookings_month : "–"], ["Upcoming bookings", s.upcoming != null ? s.upcoming : "–"], ["Texts this month", s.texts_month != null ? s.texts_month + (s.sms_cap ? " / " + s.sms_cap : "") : "–"], ["Their plan switches", esc(s.plan || "–")], ["Checked", c.stats_at ? new Date(c.stats_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Never"]]) : '<p class="dim small">No booking site linked yet. Add their database details under Edit.</p>') +
      (hosts.length ? '<p class="dim small" style="margin-top:10px">Domains: ' + hosts.map(function (h) { return esc(h.host); }).join(", ") + "</p>" : "") + "</div>" +
      (c.notes ? '<p class="mute small" style="white-space:pre-wrap">' + esc(c.notes) + "</p>" : "") +
      '<div class="row">' +
      '<button class="btn sm" data-a="edit">Edit</button>' +
      (admin() ? '<button class="btn sm" data-a="billing">Plan &amp; billing</button>' : "") +
      (c.site_url && ME.role !== "sales" ? '<button class="btn sm" data-a="switches">Site switches</button>' : "") +
      '<button class="btn sm" data-a="msgs">Messages' + (msgs.length ? " (" + msgs.length + ")" : "") + "</button>" +
      (seller() ? '<a class="btn sm" href="#quotes/new/' + c.id + '">New quote</a>' : "") +
      (admin() ? '<button class="btn sm" data-a="login">' + (c.user_id ? "Reset their login" : "Give them a login") + "</button>" : "") +
      (admin() ? '<button class="btn sm danger" data-a="del">Delete</button>' : "") +
      '</div><div data-pane></div></div></details>';
  }
  var PANES = {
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
        '<label class="field full"><span>Notes</span><textarea class="inp" name="notes">' + esc(c.notes) + "</textarea></label></div>" +
        (admin() ? '<label class="row small"><input type="checkbox" name="link_domain" checked> Point this domain (and www.) at their database on the shared booking site</label>' : "") +
        '<div class="row"><button class="btn pri">Save</button>' + (ME.role === "owner" && c.site_url ? '<button type="button" class="btn" data-secret>Show control key</button>' : "") + '<span class="msg" data-m></span></div><p class="dim small" data-sec hidden></p></form>';
    },
    billing: function (c) {
      return '<form class="panel stack" data-f="billing"><div class="form2">' +
        '<label class="field"><span>Category</span><select class="inp" name="category">' + opts(CAT, c.category) + "</select></label>" +
        '<label class="field"><span>Plan</span><select class="inp" name="plan_id"><option value="">None</option>' + D.plans.map(function (p) { return '<option value="' + p.id + '"' + (p.id === c.plan_id ? " selected" : "") + ">" + esc(p.name) + " (" + money(p.monthly_pence) + ")</option>"; }).join("") + "</select></label>" +
        '<label class="field"><span>Term</span><select class="inp" name="term">' + opts(TERM, c.term) + "</select></label>" +
        '<label class="field"><span>Discount %</span><input class="inp" name="discount_pct" type="number" min="0" max="100" value="' + c.discount_pct + '"></label>' +
        '<label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" name="texts_addon"' + (c.texts_addon ? " checked" : "") + "> Texts add-on</label>" +
        '<label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" name="custom_plan"' + (c.custom_plan ? " checked" : "") + "> Custom plan</label>" +
        '<label class="field"><span>Custom plan name</span><input class="inp" name="custom_name" value="' + esc(c.custom_name) + '"></label>' +
        '<label class="field"><span>Monthly price £ (worked out for you, or type your own)</span><input class="inp" name="monthly" inputmode="decimal" value="' + pounds(c.monthly_pence) + '"></label>' +
        '<label class="field"><span>Setup fee £</span><input class="inp" name="setup" inputmode="decimal" value="' + pounds(c.setup_fee_pence) + '"></label>' +
        '<label class="field"><span>Start date</span><input class="inp" type="date" name="start_date" value="' + (c.start_date || "") + '"></label>' +
        '<label class="field"><span>Contract end</span><input class="inp" type="date" name="contract_end" value="' + (c.contract_end || "") + '"></label>' +
        '<label class="field"><span>Next payment date</span><input class="inp" type="date" name="next_payment_date" value="' + (c.next_payment_date || "") + '"></label>' +
        '<label class="field"><span>Balance due £</span><input class="inp" name="balance" inputmode="decimal" value="' + pounds(c.balance_due_pence) + '"></label>' +
        '<label class="field"><span>Payment status</span><select class="inp" name="payment_status">' + opts({ none: "No billing", paid: "Paid", due: "Due", overdue: "Overdue", failed: "Failed" }, c.payment_status) + "</select></label></div>" +
        '<p class="dim small">Once they\'re signed up through Stripe, payments, dates and balances update by themselves. You can still change them by hand here.</p>' +
        '<div class="row"><button class="btn pri">Save</button>' + (c.category === "paying" ? '<button type="button" class="btn" data-a="signup">' + (c.stripe_subscription_id ? "Subscription is set up" : "Get their sign-up link") + "</button>" : "") + '<button type="button" class="btn" data-a="pushplan">Apply plan to their site</button><span class="msg" data-m></span></div></form>';
    },
    switches: function (c) {
      return '<div class="panel stack" data-f="switches"><p class="dim small">Loading their current switches…</p></div>';
    },
    msgs: function (c) {
      var m = D.msgs.filter(function (x) { return x.customer_id === c.id; });
      return '<div class="panel stack"><div class="thread">' + (m.length ? m.map(function (x) { return '<div class="bubble' + (x.from_customer ? "" : " me") + '">' + esc(x.body) + "<small>" + (x.from_customer ? esc(c.business_name) : "You") + " · " + new Date(x.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + (x.kind !== "message" ? " · " + x.kind.replace("_", " ") : "") + "</small></div>"; }).join("") : '<p class="dim small">No messages yet.</p>') +
        '</div><form class="stack" data-f="msg"><textarea class="inp" name="body" placeholder="Write a reply… they\'ll see it in their account" required></textarea><div class="row"><button class="btn pri">Send</button><span class="msg" data-m></span></div></form></div>';
    },
    login: function (c) {
      return '<form class="panel stack" data-f="login"><p class="small mute">' + (c.user_id ? "They already have a login. Set a new temporary password for them:" : "Create a login so they can see their plan, bills, quotes and messages.") + '</p><div class="form2"><label class="field"><span>Their email</span><input class="inp" name="email" type="email" value="' + esc(c.email) + '" required></label><label class="field"><span>Temporary password (8+ characters)</span><input class="inp" name="password" minlength="8" required value="' + Math.random().toString(36).slice(2, 8) + Math.floor(Math.random() * 90 + 10) + '"></label></div><div class="row"><button class="btn pri">' + (c.user_id ? "Reset password" : "Create login") + '</button><span class="msg" data-m></span></div><p class="dim small">Send them the password yourself, and tell them to log in at je-design.co.uk/login.html.</p></form>';
    }
  };
  function autoMonthly(f) {
    var p = plan(f.plan_id.value); if (!p || f.custom_plan.checked) return;
    var base = p.monthly_pence + (f.texts_addon.checked ? (D.set && D.set.texts_addon_pence || 1000) : 0);
    var disc = +f.discount_pct.value || 0;
    f.monthly.value = pounds(Math.round(base * (100 - disc) / 100));
  }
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
      ["plan_id", "discount_pct", "texts_addon", "custom_plan", "term"].forEach(function (k) { f[k].addEventListener("change", function () { if (k === "term" && f.term.value === "contract12" && !+f.discount_pct.value) f.discount_pct.value = (D.set && D.set.contract_discount_pct) || 10; if (k === "term" && f.term.value === "contract12" && !f.contract_end.value) { var s = f.start_date.value ? new Date(f.start_date.value) : new Date(); s.setFullYear(s.getFullYear() + 1); f.contract_end.value = s.toISOString().slice(0, 10); } autoMonthly(f); }); });
      $('[data-a="signup"]', f) && ($('[data-a="signup"]', f).onclick = async function () { if (c.stripe_subscription_id) return; var r = await J.call("hq-billing", { action: "signup_link", customer_id: c.id }); if (r.error) return say(r.error.message, 1); try { await navigator.clipboard.writeText(r.data.url); say("Sign-up link copied. Send it to them."); } catch (e) { prompt("Copy this sign-up link:", r.data.url); } });
      $('[data-a="pushplan"]', f).onclick = async function () { var p = plan(f.plan_id.value); if (!p) return say("Pick a plan first.", 1); var feats = Object.assign({}, p.features, { texts: f.texts_addon.checked }); var r = await J.call("hq-control", { customer_id: c.id, action: "set_plan", plan: p.id, plan_name: p.name, features: feats }); if (r.error) return say(r.error.message, 1); say("Their site is now on " + p.name + "."); };
      f.onsubmit = async function (e) {
        e.preventDefault();
        var row = { category: f.category.value, plan_id: f.plan_id.value || null, term: f.term.value, discount_pct: +f.discount_pct.value || 0, texts_addon: f.texts_addon.checked, custom_plan: f.custom_plan.checked, custom_name: f.custom_name.value.trim(), monthly_pence: pence(f.monthly.value), setup_fee_pence: pence(f.setup.value), start_date: f.start_date.value || null, contract_end: f.contract_end.value || null, next_payment_date: f.next_payment_date.value || null, balance_due_pence: pence(f.balance.value), payment_status: f.payment_status.value, next_payment_pence: pence(f.monthly.value) };
        if (row.category === "free") { row.monthly_pence = 0; row.payment_status = "none"; row.next_payment_pence = 0; }
        try { await q(sb.from("hq_customers").update(row).eq("id", c.id)); } catch (x) { return say(x.message, 1); }
        if (c.stripe_subscription_id && (row.monthly_pence !== c.monthly_pence)) { var r = await J.call("hq-billing", { action: "update_price", customer_id: c.id }); if (r.error) J.toast("Saved, but Stripe wasn't updated: " + r.error.message); }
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
  }
  async function loadSwitches(c, pane) {
    var r = await J.call("hq-control", { customer_id: c.id, action: "get_config" });
    if (r.error) { pane.innerHTML = '<div class="panel"><p class="msg err">' + esc(r.error.message) + "</p></div>"; return; }
    var cfg = r.data.config || {}, fe = cfg.features || {};
    pane.innerHTML = '<form class="panel stack" data-f="sw"><p class="small mute">These are the Developer-tab switches on their site. Changes go live straight away.</p><div class="form2">' +
      FEATS.map(function (x) { return '<label class="row small"><input type="checkbox" name="' + x[0] + '"' + (fe[x[0]] !== false ? " checked" : "") + "> " + esc(x[1]) + "</label>"; }).join("") +
      '<label class="field"><span>Monthly text limit (0 = none)</span><input class="inp" name="sms_cap" type="number" min="0" value="' + (+cfg.sms_cap || 0) + '"></label>' +
      '<label class="row small"><input type="checkbox" name="lock_name"' + (cfg.lock_name ? " checked" : "") + "> Lock their business name</label>" +
      ("search_visible" in cfg ? '<label class="row small"><input type="checkbox" name="search_visible"' + (cfg.search_visible ? " checked" : "") + (admin() ? "" : " disabled") + "> Show their site on Google</label>" : "") + "</div>" +
      '<div class="row"><button class="btn pri">Save to their site</button><span class="msg" data-m></span></div></form>';
    var f = $("form", pane);
    f.onsubmit = async function (e) { e.preventDefault(); var feats = Object.assign({}, fe); FEATS.forEach(function (x) { feats[x[0]] = f[x[0]].checked; }); var r2 = await J.call("hq-control", { customer_id: c.id, action: "set_config", config: Object.assign({ features: feats, sms_cap: +f.sms_cap.value || 0, lock_name: f.lock_name.checked }, f.search_visible && !f.search_visible.disabled ? { search_visible: f.search_visible.checked } : {}) }); var m = $("[data-m]", f); m.className = "msg " + (r2.error ? "err" : "ok"); m.textContent = r2.error ? r2.error.message : "Saved to their site."; };
  }
  function addCustomerForm() {
    return '<form class="panel stack" id="addC" style="margin-bottom:20px"><h2 class="h3">Add a customer</h2><div class="form2"><label class="field"><span>Business name</span><input class="inp" name="business_name" required></label><label class="field"><span>Contact name</span><input class="inp" name="contact_name"></label><label class="field"><span>Email</span><input class="inp" name="email" type="email"></label><label class="field"><span>Phone</span><input class="inp" name="phone"></label>' +
      (admin() ? '<label class="field"><span>Category</span><select class="inp" name="category">' + opts(CAT, "paying") + "</select></label>" : "") + '</div><div class="row"><button class="btn pri">Add</button><button type="button" class="btn" data-x>Cancel</button></div></form>';
  }

  V.calls = function () {
    var now = new Date(), up = D.calls.filter(function (c) { return c.status === "booked" && new Date(c.ends_at) > now; }), past = D.calls.filter(function (c) { return !(c.status === "booked" && new Date(c.ends_at) > now); }).reverse();
    var list = seg.calls === "upcoming" ? up : seg.calls === "past" ? past : [];
    return segs("calls", [["upcoming", "Coming up", up.length], ["past", "Past", past.length]].concat(admin() ? [["hours", "My availability"]] : [])) +
      (seg.calls === "hours" ? hoursView() : list.length ? '<div class="list">' + list.map(function (c) {
        var b = D.briefs.filter(function (x) { return x.id === c.brief_id; })[0];
        return '<details class="item" data-call="' + c.id + '"><summary><div><div class="ttl">' + esc(c.name) + (c.business ? " · " + esc(c.business) : "") + '</div><div class="sub">' + when(c.starts_at) + " · " + (c.method === "meet" ? "Google Meet" : "Phone") + "</div></div>" + pill({ booked: "ac", done: "ok", cancelled: "", no_show: "bad" }[c.status], { booked: "Booked", done: "Done", cancelled: "Cancelled", no_show: "No-show" }[c.status]) + "</summary>" +
          '<div class="bd">' + kv([["Phone", '<a class="link" href="tel:' + esc(c.phone) + '">' + esc(c.phone) + "</a>"], ["Email", '<a class="link" href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>"], ["How", c.method === "meet" ? "Google Meet" + (D.set && D.set.meet_link ? ' · <a class="link" target="_blank" rel="noopener" href="' + esc(D.set.meet_link) + '">Join</a>' : "") : "Ring them"], ["Brief", b ? '<a class="link" href="#briefs/' + b.id + '">Read their brief</a>' : "None yet"]]) +
          (c.notes ? '<p class="mute" style="white-space:pre-wrap">' + esc(c.notes) + "</p>" : "") +
          (seller() ? '<div class="row"><button class="btn sm" data-cs="done">Mark done</button><button class="btn sm" data-cs="no_show">No-show</button><button class="btn sm danger" data-cs="cancelled">Cancel call</button><a class="btn sm" href="#quotes/new/call:' + c.id + '">Make a quote</a></div>' : "") + "</div></details>";
      }).join("") + "</div>" : '<div class="empty">' + (seg.calls === "upcoming" ? "No calls booked yet. Share je-design.co.uk/call.html" : "No past calls.") + "</div>");
  };
  var DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function mins(t) { var p = String(t).split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function hoursView() {
    var s = D.set || {};
    return '<div class="grid" style="--min:380px;align-items:start"><div class="panel stack"><h2 class="h3">Weekly hours</h2><p class="dim small">When people can book calls. Add more than one slot per day if you like.</p>' +
      '<div class="stack" style="gap:8px">' + (D.hours.length ? D.hours.map(function (h) { return '<div class="row between" style="padding:10px 14px;border:1px solid var(--line);border-radius:12px"><span><b>' + DAYS[h.weekday] + "</b> " + hm(h.start_min) + "–" + hm(h.end_min) + '</span><button class="btn sm" data-delhour="' + h.id + '">Remove</button></div>'; }).join("") : '<p class="dim small">No hours set, so nobody can book.</p>') + "</div>" +
      '<form class="row" id="addHour"><select class="inp" name="d" style="width:auto">' + DAYS.slice(1).map(function (d, i) { return '<option value="' + (i + 1) + '">' + d + "</option>"; }).join("") + '</select><input class="inp" type="time" name="a" value="18:00" style="width:auto"><input class="inp" type="time" name="b" value="20:00" style="width:auto"><button class="btn">Add</button></form></div>' +
      '<div class="panel stack"><h2 class="h3">Time off</h2><p class="dim small">Festival weeks, holidays. No calls can be booked in these.</p><div class="stack" style="gap:8px">' + (D.blocks.filter(function (b) { return new Date(b.ends_at) > new Date(); }).map(function (b) { return '<div class="row between" style="padding:10px 14px;border:1px solid var(--line);border-radius:12px"><span>' + day(b.starts_at) + " → " + day(b.ends_at) + (b.reason ? " · " + esc(b.reason) : "") + '</span><button class="btn sm" data-delblock="' + b.id + '">Remove</button></div>'; }).join("") || '<p class="dim small">Nothing booked off.</p>') + "</div>" +
      '<form class="form2" id="addBlock"><label class="field"><span>From</span><input class="inp" type="date" name="a" required></label><label class="field"><span>To (including)</span><input class="inp" type="date" name="b" required></label><label class="field full"><span>Reason (only you see this)</span><input class="inp" name="r" placeholder="e.g. Boomtown"></label><div><button class="btn">Book time off</button></div></form></div>' +
      '<form class="panel stack" id="callSet"><h2 class="h3">Call settings</h2><div class="form2"><label class="field"><span>Call length (minutes)</span><input class="inp" type="number" name="call_minutes" min="10" max="120" value="' + (s.call_minutes || 30) + '"></label><label class="field"><span>Minimum notice (hours)</span><input class="inp" type="number" name="min_notice_hours" min="0" value="' + (s.min_notice_hours || 24) + '"></label><label class="field"><span>Days ahead people can book</span><input class="inp" type="number" name="days_ahead" min="1" max="90" value="' + (s.days_ahead || 28) + '"></label><label class="field"><span>Your Google Meet link</span><input class="inp" name="meet_link" value="' + esc(s.meet_link || "") + '" placeholder="https://meet.google.com/…"></label></div><div><button class="btn pri">Save</button></div></form></div>';
  }

  V.briefs = function (sub) {
    var L = D.briefs, list = L.filter(function (b) { return seg.briefs === "all" || b.status === seg.briefs; });
    var A = function (b, k) { var v = b.answers[k]; return Array.isArray(v) ? v.join(", ") : v || ""; };
    var LBL = [["need", "Needs"], ["type", "Type of business"], ["team", "Team size"], ["current_site", "Current website"], ["booking_now", "Books now via"], ["features", "Features"], ["features_other", "Also needs"], ["style", "Style"], ["colours", "Colours"], ["logo", "Logo"], ["examples", "Sites they like"], ["when", "When"], ["budget", "Budget"], ["extra", "Anything else"], ["contact_pref", "Contact by"]];
    return segs("briefs", [["new", "New", L.filter(function (b) { return b.status === "new"; }).length], ["contacted", "Contacted"], ["quoted", "Quoted"], ["won", "Won"], ["lost", "Lost"], ["all", "All", L.length]]) +
      (list.length ? '<div class="list">' + list.map(function (b) {
        return '<details class="item" data-brief="' + b.id + '"' + (sub === b.id ? " open" : "") + "><summary><div><div class=\"ttl\">" + esc(b.business || "No name") + " · " + esc(b.name) + '</div><div class="sub">' + esc(A(b, "need")) + " · " + day(b.created_at) + (A(b, "budget") ? " · " + esc(A(b, "budget")) : "") + "</div></div>" + pill(b.status === "new" ? "ac" : b.status === "won" ? "ok" : "", b.status) + "</summary>" +
          '<div class="bd">' + kv([["Email", '<a class="link" href="mailto:' + esc(b.email) + '">' + esc(b.email) + "</a>"], ["Phone", b.phone ? '<a class="link" href="tel:' + esc(b.phone) + '">' + esc(b.phone) + "</a>" : "–"]]) +
          '<div class="scroll"><table class="tbl">' + LBL.filter(function (l) { return A(b, l[0]); }).map(function (l) { return '<tr><th style="width:200px">' + l[1] + '</th><td style="white-space:pre-wrap">' + esc(A(b, l[0])) + "</td></tr>"; }).join("") + "</table></div>" +
          (seller() ? '<div class="row"><select class="inp" data-bstatus style="width:auto">' + opts({ new: "New", contacted: "Contacted", quoted: "Quoted", won: "Won", lost: "Lost" }, b.status) + '</select><a class="btn sm" href="#quotes/new/brief:' + b.id + '">Make a quote</a><button class="btn sm" data-bconvert>' + (b.customer_id ? "Customer added" : "Add as customer") + "</button></div>" : "") + "</div></details>";
      }).join("") + "</div>" : '<div class="empty">No briefs here.</div>');
  };

  V.quotes = function (sub) {
    if (sub && sub.indexOf("new") === 0) return quoteEditor(null, sub.split("/")[1]);
    if (sub) { var qq = D.quotes.filter(function (x) { return x.id === sub; })[0]; if (qq) return quoteEditor(qq); }
    var L = D.quotes, list = L.filter(function (x) { return seg.quotes === "all" || (seg.quotes === "open" ? ["draft", "sent", "accepted"].indexOf(x.status) >= 0 : x.status === seg.quotes); });
    return segs("quotes", [["open", "Open", L.filter(function (x) { return ["draft", "sent", "accepted"].indexOf(x.status) >= 0; }).length], ["paid", "Paid"], ["declined", "Declined"], ["all", "All", L.length]]) +
      (list.length ? '<div class="list">' + list.map(function (x) { var c = cust(x.customer_id); return '<a class="item" href="#quotes/' + x.id + '"><div class="hd"><div><div class="ttl">' + esc(x.title) + '</div><div class="sub">' + esc(c ? c.business_name : x.to_name || x.to_email) + " · " + day(x.created_at) + '</div></div><div class="row"><b>' + money(x.total_pence, true) + "</b>" + pill({ draft: "", sent: "ac", accepted: "warn", paid: "ok", declined: "bad" }[x.status], x.status) + "</div></div></a>"; }).join("") + "</div>" : '<div class="empty">No quotes here.</div>');
  };
  function quoteEditor(x, from) {
    x = x || { title: "", items: [{ desc: "", qty: 1, pence: 0 }], deposit_pct: 50, monthly_pence: 0, notes: "", status: "draft", to_name: "", to_email: "", customer_id: null, valid_until: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) };
    if (!x.id && from) {
      if (from.indexOf("brief:") === 0) { var b = D.briefs.filter(function (y) { return y.id === from.slice(6); })[0]; if (b) { x.brief_id = b.id; x.to_name = b.name; x.to_email = b.email; x.customer_id = b.customer_id; x.title = (b.answers.need || ["Website"]).join(" + ") + " for " + (b.business || b.name); } }
      else if (from.indexOf("call:") === 0) { var cl = D.calls.filter(function (y) { return y.id === from.slice(5); })[0]; if (cl) { x.to_name = cl.name; x.to_email = cl.email; x.title = "Quote for " + (cl.business || cl.name); x.brief_id = cl.brief_id; } }
      else { var cu = cust(from); if (cu) { x.customer_id = cu.id; x.to_name = cu.contact_name; x.to_email = cu.email; x.title = "Quote for " + cu.business_name; } }
    }
    var ro = !seller() || x.status === "paid";
    var link = x.token ? location.origin + location.pathname.replace(/hq\.html$/, "") + "quote.html?t=" + x.token : "";
    return '<p style="margin-bottom:16px"><a href="#quotes" class="link">← All quotes</a></p><form class="panel stack" id="qEd"><div class="form2">' +
      '<label class="field full"><span>Title</span><input class="inp" name="title" value="' + esc(x.title) + '" required></label>' +
      '<label class="field"><span>Customer</span><select class="inp" name="customer_id"><option value="">Not a customer yet</option>' + D.cust.map(function (c) { return '<option value="' + c.id + '"' + (c.id === x.customer_id ? " selected" : "") + ">" + esc(c.business_name) + "</option>"; }).join("") + "</select></label>" +
      '<label class="field"><span>Their name</span><input class="inp" name="to_name" value="' + esc(x.to_name) + '"></label>' +
      '<label class="field"><span>Their email</span><input class="inp" name="to_email" type="email" value="' + esc(x.to_email) + '"></label>' +
      '<label class="field"><span>Valid until</span><input class="inp" type="date" name="valid_until" value="' + (x.valid_until || "") + '"></label></div>' +
      '<div class="scroll"><table class="tbl" id="qItems"><thead><tr><th>Item</th><th style="width:90px">Qty</th><th style="width:140px">Price £</th><th style="width:110px">Total</th><th style="width:60px"></th></tr></thead><tbody>' +
      x.items.map(itemRow).join("") + '</tbody></table></div><div class="row between"><button type="button" class="btn sm" id="qAdd">+ Add a line</button><b id="qTot" style="font-family:var(--h);font-size:24px"></b></div>' +
      '<div class="form2"><label class="field"><span>Deposit %</span><input class="inp" type="number" name="deposit_pct" min="0" max="100" value="' + x.deposit_pct + '"></label><label class="field"><span>Then monthly £ (optional)</span><input class="inp" name="monthly" inputmode="decimal" value="' + pounds(x.monthly_pence) + '"></label>' +
      '<label class="field full"><span>Notes they\'ll see (what\'s included, timings…)</span><textarea class="inp" name="notes">' + esc(x.notes) + "</textarea></label></div>" +
      (link ? '<div class="banner info">Their link: <a class="link" href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link) + "</a></div>" : "") +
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
    return L.length ? '<div class="scroll panel" style="padding:10px 20px"><table class="tbl"><thead><tr><th>Customer</th><th>Invoice</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>' + L.map(function (i) { var c = cust(i.customer_id); return "<tr><td>" + esc(c ? c.business_name : "–") + "</td><td>" + esc(i.number || i.description) + "</td><td>" + day(i.paid_at || i.due_date || i.created_at) + "</td><td>" + money(i.amount_pence, true) + "</td><td>" + pill({ paid: "ok", open: "warn", failed: "bad", void: "" }[i.status], i.status) + "</td><td>" + (i.url ? '<a class="link" target="_blank" rel="noopener" href="' + esc(i.url) + '">View</a>' : "") + "</td></tr>"; }).join("") + "</tbody></table></div>" : '<div class="empty">No invoices yet. They appear here automatically when Stripe bills your customers.</div>';
  };

  V.messages = function () {
    var by = {}; D.msgs.forEach(function (m) { (by[m.customer_id] = by[m.customer_id] || []).push(m); });
    var ids = Object.keys(by).sort(function (a, b) { var la = by[a][by[a].length - 1], lb = by[b][by[b].length - 1]; return new Date(lb.created_at) - new Date(la.created_at); });
    return ids.length ? '<div class="list">' + ids.map(function (id) { var c = cust(id) || { business_name: "Deleted customer" }, last = by[id][by[id].length - 1], unread = by[id].filter(function (m) { return m.from_customer && !m.read_at; }).length; return '<a class="item' + (unread ? " flag" : "") + '" href="#customers/' + id + '/msgs"><div class="hd"><div><div class="ttl">' + esc(c.business_name) + (unread ? ' <span class="pill ac">' + unread + " new</span>" : "") + '</div><div class="sub">' + (last.from_customer ? "" : "You: ") + esc(last.body.slice(0, 90)) + (last.kind !== "message" ? " · " + last.kind.replace("_", " ") : "") + '</div></div><span class="dim small">' + day(last.created_at, { day: "numeric", month: "short" }) + "</span></div></a>"; }).join("") + "</div>" : '<div class="empty">No messages yet.</div>';
  };

  V.staff = function () {
    return '<div class="list">' + D.staff.map(function (s) {
      var locked = s.role === "owner" && ME.role !== "owner";
      return '<div class="item"><div class="hd" style="cursor:default"><div><div class="ttl">' + esc(s.name || s.email) + (s.user_id === ME.user_id ? " (you)" : "") + '</div><div class="sub">' + esc(s.email) + (s.active ? "" : " · switched off") + '</div></div><div class="row">' +
        (locked || s.user_id === ME.user_id ? pill("ac", ROLE[s.role]) : '<select class="inp" data-srole="' + s.user_id + '" style="width:auto;min-height:40px">' + opts(ME.role === "owner" ? ROLE : { admin: "Admin", sales: "Sales", support: "Support" }, s.role) + "</select>" + '<button class="btn sm" data-sact="' + s.user_id + '">' + (s.active ? "Switch off" : "Switch on") + "</button>") + "</div></div></div>";
    }).join("") + "</div>" +
      '<form class="panel stack" id="addS" style="margin-top:24px"><h2 class="h3">Add a team member</h2><div class="form2"><label class="field"><span>Name</span><input class="inp" name="name" required></label><label class="field"><span>Email</span><input class="inp" name="email" type="email" required></label><label class="field"><span>Role</span><select class="inp" name="role">' + opts(ME.role === "owner" ? ROLE : { admin: "Admin", sales: "Sales", support: "Support" }, "support") + '</select></label><label class="field"><span>Temporary password</span><input class="inp" name="password" minlength="8" required value="' + Math.random().toString(36).slice(2, 10) + '"></label></div>' +
      '<div class="panel" style="padding:16px"><p class="small mute"><b>Owner:</b> everything, and only an owner can manage owners. <b>Admin:</b> everything except owners. <b>Sales:</b> customers, briefs, calls and quotes, but can\'t change billing or delete. <b>Support:</b> sees customers and their sites, changes site switches, no money.</p></div>' +
      '<div class="row"><button class="btn pri">Add</button><span class="msg" id="sMsg"></span></div></form>';
  };

  V.settings = function () {
    var s = D.set;
    return '<form class="panel stack" id="setF"><h2 class="h3">Business</h2><div class="form2">' +
      '<label class="field"><span>Legal company name</span><input class="inp" name="business_name" value="' + esc(s.business_name) + '"></label>' +
      ("trading_name" in s ? '<label class="field"><span>Trading name</span><input class="inp" name="trading_name" value="' + esc(s.trading_name) + '"></label>' : "") +
      '<label class="field"><span>Company number</span><input class="inp" name="company_number" value="' + esc(s.company_number) + '"></label>' +
      ("registered_office" in s ? '<label class="field"><span>Registered office address</span><input class="inp" name="registered_office" value="' + esc(s.registered_office) + '" placeholder="As on Companies House"></label>' +
        '<label class="field"><span>Registered in</span><select class="inp" name="registered_in">' + ["England and Wales", "Wales", "Scotland", "Northern Ireland"].map(function (o) { return "<option" + (s.registered_in === o ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select></label>" : "") +
      '<label class="field"><span>Your email (for alerts)</span><input class="inp" name="owner_email" type="email" value="' + esc(s.owner_email) + '"></label>' +
      '<label class="field"><span>Your mobile (for text alerts)</span><input class="inp" name="owner_phone" value="' + esc(s.owner_phone) + '"></label></div>' +
      '<h2 class="h3" style="margin-top:10px">Alerts when someone books a call or sends a brief</h2><div class="row"><label class="row small"><input type="checkbox" name="notify_email"' + (s.notify_email ? " checked" : "") + '> Email me</label><label class="row small"><input type="checkbox" name="notify_text"' + (s.notify_text ? " checked" : "") + "> Text me</label></div>" +
      '<h2 class="h3" style="margin-top:10px">Website colour</h2><div class="row"><input type="color" name="accent" value="' + esc(s.accent || "#7c8cff") + '" style="width:64px;height:48px;border:0;background:none;padding:0;cursor:pointer" aria-label="Accent colour">' + ["#7c8cff", "#3ee0b5", "#ff7a59", "#c792ff", "#ffb020"].map(function (c) { return '<button type="button" class="btn sm" data-col="' + c + '" style="background:' + c + ";border-color:" + c + ';width:40px;padding:0" aria-label="' + c + '"></button>'; }).join("") + '<span class="dim small">Changes the whole JE Design website straight away.</span></div>' +
      '<h2 class="h3" style="margin-top:10px">Pricing defaults</h2><div class="form2"><label class="field"><span>12-month contract discount %</span><input class="inp" type="number" name="contract_discount_pct" min="0" max="50" value="' + s.contract_discount_pct + '"></label><label class="field"><span>Standard setup fee £</span><input class="inp" name="setup" value="' + pounds(s.setup_fee_pence) + '"></label><label class="field"><span>Texts add-on £/month</span><input class="inp" name="texts" value="' + pounds(s.texts_addon_pence) + '"></label></div>' +
      ("search_visible" in s ? '<h2 class="h3" style="margin-top:10px">Google</h2><label class="row small"><input type="checkbox" name="search_visible"' + (s.search_visible ? " checked" : "") + '> Show je-design.co.uk on Google</label><p class="dim small">Off = hidden from search engines. Turn on when you\'re ready to launch; Google usually picks it up within a few days to a couple of weeks.</p>' : "") +
      '<div class="row"><button class="btn pri">Save settings</button></div></form>' +
      '<form class="panel stack" id="planF" style="margin-top:24px"><h2 class="h3">Plans</h2><p class="dim small">Prices and wording on your website and in customers\' accounts. Changing a price here doesn\'t change what existing customers pay.</p>' +
      D.plans.map(function (p) { return '<div class="form2" data-plan="' + p.id + '" style="padding:14px;border:1px solid var(--line);border-radius:14px"><label class="field"><span>Name</span><input class="inp" data-k="name" value="' + esc(p.name) + '"></label><label class="field"><span>£ per month</span><input class="inp" data-k="price" value="' + pounds(p.monthly_pence) + '"></label><label class="row small" style="align-self:end;min-height:50px"><input type="checkbox" data-k="is_public"' + (p.is_public ? " checked" : "") + "> Show on website</label><label class=\"field full\"><span>Description</span><input class=\"inp\" data-k=\"blurb\" value=\"" + esc(p.blurb) + '"></label></div>'; }).join("") +
      '<div class="row"><button class="btn pri">Save plans</button></div></form>';
  };

  // ---------- routing ----------
  var TITLES = { overview: "Overview", customers: "Customers", calls: "Calls", briefs: "Briefs", quotes: "Quotes", invoices: "Invoices", messages: "Messages", staff: "Staff", settings: "Settings" };
  function route() {
    var parts = (location.hash || "#overview").slice(1).split("/"), v = parts[0], sub = parts.slice(1).join("/");
    if (!V[v] || ($('[data-v="' + v + '"]') || {}).hidden) v = "overview";
    $$(".side a.tab[data-v]").forEach(function (a) { if (a.dataset.v === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("#hTitle").textContent = TITLES[v];
    $("#hActs").innerHTML = v === "customers" && seller() ? '<button class="btn pri sm" id="addCB">+ Add customer</button>' : v === "quotes" && seller() && !sub ? '<a class="btn pri sm" href="#quotes/new">+ New quote</a>' : "";
    view.innerHTML = V[v](parts[1]);
    if (v === "quotes") bindQuote(sub);
    if (v === "customers" && parts[1]) { var it = $('[data-c="' + parts[1] + '"]'); if (it) { it.scrollIntoView({ block: "start" }); if (parts[2]) custAction(cust(parts[1]), parts[2], it); } }
    if (v === "briefs" && parts[1]) { var bi = $('[data-brief="' + parts[1] + '"]'); if (bi) bi.scrollIntoView({ block: "start" }); }
    var ac = $("#addCB"); if (ac) ac.onclick = function () { if ($("#addC")) return; view.insertAdjacentHTML("afterbegin", addCustomerForm()); var f = $("#addC"); $("[data-x]", f).onclick = function () { f.remove(); }; f.onsubmit = async function (e) { e.preventDefault(); var row = { business_name: f.business_name.value.trim(), contact_name: f.contact_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() }; if (f.category) { row.category = f.category.value; row.status = row.category === "prospect" ? "lead" : "setup"; } else { row.category = "prospect"; row.status = "lead"; } var r = await q(sb.from("hq_customers").insert(row).select()); J.toast("Added"); reload("customers/" + r[0].id + "/edit"); }; };
  }
  async function reload(to) { await loadAll(); if (to && location.hash !== "#" + to) location.hash = to; else route(); }
  window.addEventListener("hashchange", route);

  // ---------- one click handler for everything ----------
  view.addEventListener("click", async function (e) {
    var t = e.target;
    var sg = t.closest(".seg button"); if (sg) { seg[sg.parentNode.dataset.seg] = sg.dataset.k; route(); return; }
    var ca = t.closest("[data-a]"); if (ca && ca.closest("[data-c]") && !ca.closest("form")) { e.preventDefault(); var item = ca.closest("[data-c]"); custAction(cust(item.dataset.c), ca.dataset.a, item); return; }
    var cs = t.closest("[data-cs]"); if (cs) { var id = cs.closest("[data-call]").dataset.call; if (cs.dataset.cs === "cancelled" && !confirm("Cancel this call? We'll email them to let them know.")) return; await q(sb.from("hq_calls").update({ status: cs.dataset.cs }).eq("id", id)); if (cs.dataset.cs === "cancelled") J.call("hq-public", { action: "call_cancelled", call_id: id }); reload(); return; }
    var bc = t.closest("[data-bconvert]"); if (bc) { var b = D.briefs.filter(function (x) { return x.id === bc.closest("[data-brief]").dataset.brief; })[0]; if (b.customer_id) { location.hash = "customers/" + b.customer_id; return; } var nc = await q(sb.from("hq_customers").insert({ business_name: b.business || b.name, contact_name: b.name, email: b.email, phone: b.phone, category: "prospect", status: "lead", notes: "From brief " + day(b.created_at) }).select()); await q(sb.from("hq_briefs").update({ customer_id: nc[0].id, status: b.status === "new" ? "contacted" : b.status }).eq("id", b.id)); J.toast("Added as a prospect"); reload("customers/" + nc[0].id); return; }
    var dh = t.closest("[data-delhour]"); if (dh) { await q(sb.from("hq_hours").delete().eq("id", dh.dataset.delhour)); reload(); return; }
    var db = t.closest("[data-delblock]"); if (db) { await q(sb.from("hq_blocks").delete().eq("id", db.dataset.delblock)); reload(); return; }
    var col = t.closest("[data-col]"); if (col) { var inp = $('#setF [name="accent"]'); inp.value = col.dataset.col; J.setAccent(col.dataset.col); return; }
    var sa = t.closest("[data-sact]"); if (sa) { var st = D.staff.filter(function (x) { return x.user_id === sa.dataset.sact; })[0]; try { await q(sb.from("hq_staff").update({ active: !st.active }).eq("user_id", st.user_id)); } catch (x) { return; } reload(); return; }
  });
  view.addEventListener("change", async function (e) {
    var t = e.target;
    if (t.matches("[data-bstatus]")) { await q(sb.from("hq_briefs").update({ status: t.value }).eq("id", t.closest("[data-brief]").dataset.brief)); J.toast("Updated"); await loadAll(); return; }
    if (t.matches("[data-srole]")) { try { await q(sb.from("hq_staff").update({ role: t.value }).eq("user_id", t.dataset.srole)); J.toast("Role changed"); } catch (x) {} reload(); return; }
    if (t.matches('#setF [name="accent"]')) J.setAccent(t.value);
  });
  view.addEventListener("submit", async function (e) {
    var f = e.target;
    if (f.id === "addHour") { e.preventDefault(); var a = mins(f.a.value), b = mins(f.b.value); if (b <= a) return J.toast("End time must be after start"); await q(sb.from("hq_hours").insert({ weekday: +f.d.value, start_min: a, end_min: b })); reload(); }
    if (f.id === "addBlock") { e.preventDefault(); if (f.b.value < f.a.value) return J.toast("End date is before the start"); var s = new Date(f.a.value + "T00:00:00"), en = new Date(f.b.value + "T00:00:00"); en.setDate(en.getDate() + 1); await q(sb.from("hq_blocks").insert({ starts_at: s.toISOString(), ends_at: en.toISOString(), reason: f.r.value.trim() })); J.toast("Time off booked"); reload(); }
    if (f.id === "callSet") { e.preventDefault(); await q(sb.from("hq_settings").update({ call_minutes: +f.call_minutes.value || 30, min_notice_hours: +f.min_notice_hours.value || 0, days_ahead: +f.days_ahead.value || 28, meet_link: f.meet_link.value.trim() }).eq("id", 1)); J.toast("Saved"); reload(); }
    if (f.id === "setF") { e.preventDefault(); await q(sb.from("hq_settings").update(Object.assign({ business_name: f.business_name.value.trim(), company_number: f.company_number.value.trim(), owner_email: f.owner_email.value.trim(), owner_phone: f.owner_phone.value.trim(), notify_email: f.notify_email.checked, notify_text: f.notify_text.checked, accent: f.accent.value, contract_discount_pct: +f.contract_discount_pct.value || 0, setup_fee_pence: pence(f.setup.value), texts_addon_pence: pence(f.texts.value) }, f.search_visible ? { search_visible: f.search_visible.checked } : {}, f.trading_name ? { trading_name: f.trading_name.value.trim() || "JE Design", registered_office: f.registered_office.value.trim(), registered_in: f.registered_in.value } : {})).eq("id", 1)); try { localStorage.removeItem("je-style"); } catch (x) {} J.toast("Saved"); reload(); }
    if (f.id === "planF") { e.preventDefault(); for (var el of $$("[data-plan]", f)) { await q(sb.from("hq_plans").update({ name: $('[data-k="name"]', el).value.trim(), monthly_pence: pence($('[data-k="price"]', el).value), blurb: $('[data-k="blurb"]', el).value.trim(), is_public: $('[data-k="is_public"]', el).checked }).eq("id", el.dataset.plan)); } J.toast("Plans saved"); reload(); }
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
