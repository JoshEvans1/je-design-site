// Live plans from the dashboard (falls back to the prices written in the page)
(function () {
  var J = window.JE, box = document.getElementById("homePlans") || document.getElementById("plans");
  if (!box || !J.sb) return;
  var full = box.id === "plans", term = "monthly", plans = null, disc = 10, free = 2, setup = 14900, texts = 1000;
  var sdC = 25, sdA = 50;
  function deal() { var st = J.style ? J.style() : {}; if (st.contract_discount_pct != null) disc = +st.contract_discount_pct; if (st.prepaid_months_free != null) free = +st.prepaid_months_free; if (st.setup_fee_pence != null) setup = +st.setup_fee_pence; if (st.setup_disc_contract_pct != null) sdC = +st.setup_disc_contract_pct; if (st.setup_disc_annual_pct != null) sdA = +st.setup_disc_annual_pct; }
  function setupLine() { return " Setup is free. Want us to move your clients over and load every treatment and photo for you? Done-for-you setup is £149 one-off, on any plan."; }
  function priceFor(p) { return term === "contract12" ? Math.round(p * (100 - disc) / 100) : term === "prepaid" ? Math.round(p * (12 - free) / 12) : p; }
  function yearOf(p) { return Math.round(p * (12 - free) / 100) * 100; }
  function noteFor() { return term === "contract12" ? "12-month contract, paid monthly. " + disc + "% off every month." + setupLine() + " No refunds if you leave early: the rest of your 12 months is still due." : term === "prepaid" ? "Pay for " + (12 - free) + " months, get 12. Paid once a year upfront." + setupLine() + " No refunds if you leave early." : "Pay monthly. Cancel any time with 30 days' notice." + setupLine(); }
  var DEMOS = { starter: "https://demo-nails.je-design.co.uk", plus: "https://demo-barber.je-design.co.uk", pro: "https://demo-salon.je-design.co.uk" };
  var FEATS = {
    starter: ["Every feature, for one person", "Booking website on your domain", "Online diary and client records", "Card payments, deposits and no-show protection", "Reviews, gallery and your own colours", "Vouchers, packages, offers and stamp cards", "Waiting list and rebooking reminders", "Shop, consultation forms and client photos", "Phone calendar sync and your own app", "50 texts a month included", "Accountant reports", "Edit your website yourself, any time", "Small “Powered by JE Design” badge (switch it off free)"],
    plus: ["Everything in Solo", "Up to 4 people", "Staff logins: everyone sees their own day", "Team pay: commission, wages, tips and chair rent", "200 texts a month (50 each)"],
    pro: ["Everything in Team", "£9 a month for each person over 4", "50 more texts a month for each", "No limit on team size"]
  };
  function draw() {
    if (!plans) return; deal();
    box.innerHTML = plans.map(function (p, i) {
      var m = priceFor(p.monthly_pence), plus9 = p.id === "pro";
      var hot = p.id === "plus";
      var feats = FEATS[p.id];
      return '<div class="card price reveal in"><strong class="h3' + (hot ? ' row between' : "") + '">' + J.esc(p.name) + (hot ? ' <span class="chip-solid">Most popular</span>' : "") + "</strong>" +
        (plus9 ? '<span class="amt">+£9<small>/extra person</small></span><p class="small dim" style="margin:-6px 0 0">On top of Team. 5 people = ' + J.money(priceFor(p.monthly_pence + 900)) + "/month</p>" :
        '<span class="amt">' + J.money(m) + "<small>/month</small>" + (m !== p.monthly_pence ? '<span class="was">' + J.money(p.monthly_pence) + "</span>" : "") + "</span>") +
        (term === "prepaid" && !plus9 ? '<p class="small dim" style="margin:-6px 0 0">' + J.money(yearOf(p.monthly_pence)) + " a year, paid upfront</p>" : "") +
        "<p>" + J.esc(p.blurb) + "</p>" +
        (full && feats ? "<ul>" + feats.map(function (f) { return "<li>" + J.esc(f === "{SETUP_HALF}" ? "Free done-for-you setup: we set it all up for you" : f) + "</li>"; }).join("") + "</ul>" : "") +
        (DEMOS[p.id] ? '<a class="link small" href="' + DEMOS[p.id] + '" target="_blank" rel="noopener">Try the ' + J.esc(p.name) + ' demo →</a>' : "") +
        (full ? '<a href="call.html?plan=' + encodeURIComponent(p.id) + '" class="btn" style="margin-top:auto">Get started</a>' : "") + "</div>";
    }).join("");
    if (J.fx) J.fx();
  }
  J.sb.from("hq_plans").select("id,name,monthly_pence,blurb,features,max_staff,edits_per_month").eq("is_public", true).order("sort").then(function (r) {
    if (r.data && r.data.length) { plans = r.data; draw(); matrix(r.data); } var tn = document.getElementById("termNote"); if (tn) { deal(); tn.textContent = noteFor(); }
  });
  var tg = document.getElementById("termToggle");
  if (tg) tg.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    term = b.dataset.term; deal();
    tg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    var note = document.getElementById("termNote");
    if (note) note.textContent = noteFor();
    if (plans) draw(); else document.querySelectorAll("[data-m]").forEach(function (el) {
      var p = +el.dataset.m; el.innerHTML = J.money(priceFor(p)) + "<small>/month</small>" + (term !== "monthly" ? '<span class="was">' + J.money(p) + "</span>" : "");
    });
  });

  // ===== Compare plans: features down the side, plans across the top =====
  var MX = document.getElementById("planMatrix");
  var DEF = { // used until the live plans load (and if they can't)
    starter: { name: "Solo", monthly_pence: 2900, max_staff: 1, edits_per_month: 0, features: { texts: 1, reports: 1, page_gallery: 1, page_about: 1, page_services: 1, home_reviews: 1, tab_clients: 1, tab_reviews: 1, tab_services: 1, payments: 1, staff_accounts: 0, phone_calendar: 1, app: 1, forms: 1, rebooking: 1, waitlist: 1, vouchers: 1, packages: 1, offers: 1, colours: 1, loyalty: 1, staff_pay: 0, refer: 1, photos: 1, shop: 1, insights: 1, noshow: 1, take_payments: 1 } },
    plus: { name: "Team", monthly_pence: 4500, max_staff: 4, edits_per_month: 0, features: { texts: 1, reports: 1, page_gallery: 1, page_about: 1, page_services: 1, home_reviews: 1, tab_clients: 1, tab_reviews: 1, tab_services: 1, payments: 1, staff_accounts: 1, phone_calendar: 1, app: 1, forms: 1, rebooking: 1, waitlist: 1, vouchers: 1, packages: 1, offers: 1, colours: 1, loyalty: 1, staff_pay: 1, refer: 1, photos: 1, shop: 1, insights: 1, noshow: 1, take_payments: 1 } },
    pro: { name: "Team Plus", monthly_pence: 4500, max_staff: null, edits_per_month: 0, features: { texts: 1, reports: 1, page_gallery: 1, page_about: 1, page_services: 1, home_reviews: 1, tab_clients: 1, tab_reviews: 1, tab_services: 1, payments: 1, staff_accounts: 1, phone_calendar: 1, app: 1, forms: 1, rebooking: 1, waitlist: 1, vouchers: 1, packages: 1, offers: 1, colours: 1, loyalty: 1, staff_pay: 1, refer: 1, photos: 1, shop: 1, insights: 1, noshow: 1, take_payments: 1 } }
  };
  // [label, what it means, feature key | function(plan) giving true/false/text]
  var ROWS = [
    ["Your website", [
      ["Booking website on your own domain", "yourbusiness.co.uk, your logo and colours", function () { return true; }],
      ["Gallery, about and services pages", "Plus a page for each type of treatment", "page_gallery"],
      ["Reviews on your home page", "Star ratings from real clients", "home_reviews"],
      ["Choose your own colours", "Change your theme any time", "colours"],
      ["Edit your website yourself", "Text, photos, prices and more, any time", function () { return true; }],
      ["“Powered by JE Design” badge", "Small badge in the corner", function () { return "Shown · switch off free"; }]]],
    ["Diary & team", [
      ["Online diary and client records", "On your phone, tablet or laptop", "tab_clients"],
      ["People taking bookings", "Each with their own diary", function (p) { return p.id === "pro" ? "5 or more" : p.max_staff === 1 ? "1 person" : "Up to " + (p.max_staff || 4); }],
      ["Extra team members", "Room for one more person", function (p) { return p.id === "starter" ? false : p.id === "plus" ? "Move to Team Plus" : "£9/month each"; }],
      ["Staff logins", "Everyone sees their own day", "staff_accounts"],
      ["Phone calendar sync", "Bookings appear in your iPhone or Android calendar", "phone_calendar"],
      ["Your own app", "Your diary on your home screen", "app"],
      ["Team pay", "Commission, wages, tips and chair rent", "staff_pay"],
      ["Owner insights", "Busiest times, top treatments and ideas", "insights"]]],
    ["Getting paid", [
      ["QR code and text link payments", "Clients pay on their phone, with tips", "take_payments"],
      ["Card machine payments", "Tap to pay on a Stripe reader, with tips", "payments"],
      ["Deposits and payment requests", "Take money when they book", "payments"],
      ["No-show protection", "Saved card, with a fee if they don't turn up", "noshow"],
      ["Gift vouchers and packages", "Sold in the salon", "vouchers"],
      ["Sell vouchers and packages online", "Paid by card on your website", function (p, f) { return [f.vouchers, f.payments].every(function (x) { return x !== false && x !== 0 && x != null; }); }],
      ["Shop", "Sell aftercare online, collected in the salon", "shop"]]],
    ["Bringing clients back", [
      ["Email confirmations and reminders", "Sent automatically", function () { return true; }],
      ["Free app notifications", "Reminders straight to their phone", function () { return true; }],
      ["Text reminders", "Sent the day before each appointment", function (p) { return p.id === "pro" ? "50 a month per person" : p.id === "plus" ? "200 a month" : "50 a month"; }],
      ["Extra texts", "Top up whenever you need, they don't expire", function () { return "100 for £6 · 250 for £12"; }],
      ["Rebook reminders", "A nudge when they're due back", "rebooking"],
      ["Waiting list", "Fills cancellations for you", "waitlist"],
      ["Offers and last-minute gaps", "Fill quiet days, birthday treats, “we miss you”", "offers"],
      ["Stamp card", "Money off every few visits", "loyalty"],
      ["Refer a friend", "Both get money off", "refer"],
      ["Google review nudges", "Happy clients asked for a review", "tab_reviews"]]],
    ["Your clients", [
      ["Consultation forms and patch tests", "Filled in before they arrive", "forms"],
      ["Photos when they book", "e.g. their hair before extensions", "photos"],
      ["Client app: My bookings", "Move, cancel and rebook in one tap", function () { return true; }]]],
    ["Extras", [
      ["Accountant reports", "Takings by month, quarter or tax year", function () { return true; }],
      ["Setup", "Your site set up and ready to use", function () { return "Free"; }],
      ["Done-for-you setup", "We load everything and move your clients over", function () { return "Optional, £149"; }],
      ["New features as we make them", "", function () { return true; }]]]
  ];
  var TICK = '<span class="pmx-y" aria-label="Included"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  var CROSS = '<span class="pmx-n" aria-label="Not included"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></span>';
  function matrix(live) {
    if (!MX) return;
    var L = ["starter", "plus", "pro"].map(function (id) { var x = (live || []).filter(function (p) { return p.id === id; })[0]; var d = DEF[id]; x = x ? Object.assign({}, d, x, { features: Object.assign({}, d.features, x.features || {}) }) : Object.assign({ id: id }, d); x.id = id; return x; });
    var cell = function (row, p) { var f = p.features || {}, v = typeof row[2] === "function" ? row[2](p, f) : f[row[2]] !== false && f[row[2]] !== 0; return v === true ? TICK : v === false ? CROSS : '<span class="pmx-t">' + J.esc(v) + "</span>"; };
    MX.innerHTML = '<table class="pmx-t1"><colgroup><col class="c-f"><col class="c-p"><col class="c-p"><col class="c-p"></colgroup><thead><tr><th class="pmx-f"><span class="sr">Feature</span></th>' + L.map(function (p) {
      return '<th class="pmx-p' + (p.id === "plus" ? " hot" : p.id === "pro" ? " top" : "") + '"><div class="pmx-ph">' + (p.id === "plus" ? '<span class="pmx-pop">Most popular</span>' : p.id === "pro" ? '<span class="pmx-pop pro">5+ people</span>' : "") + "<b>" + J.esc(p.name) + '</b><span class="pmx-pr">' + (p.id === "pro" ? "+£9<small>/person</small>" : J.money(p.monthly_pence) + "<small>/mo</small>") + "</span></div></th>";
    }).join("") + "</tr></thead><tbody>" + ROWS.map(function (g) {
      return '<tr class="pmx-g"><th colspan="4">' + J.esc(g[0]) + "</th></tr>" + g[1].map(function (r) {
        return '<tr><th class="pmx-f"><b>' + J.esc(r[0]) + "</b>" + (r[1] ? "<small>" + J.esc(r[1]) + "</small>" : "") + "</th>" + L.map(function (p) { return '<td class="' + (p.id === "plus" ? "hot" : p.id === "pro" ? "top" : "") + '">' + cell(r, p) + "</td>"; }).join("") + "</tr>";
      }).join("");
    }).join("") + '</tbody><tfoot><tr><th class="pmx-f"></th>' + L.map(function (p) {
      return '<td class="' + (p.id === "plus" ? "hot" : p.id === "pro" ? "top" : "") + '"><a class="btn' + (p.id === "plus" ? " pri" : p.id === "pro" ? " btn-pro" : "") + ' sm" href="call.html?plan=' + p.id + '">Get started</a>' + (DEMOS[p.id] ? '<a class="link small" href="' + DEMOS[p.id] + '" target="_blank" rel="noopener">Try the demo</a>' : "") + "</td>";
    }).join("") + "</tr></tfoot></table>";
  }
  matrix(null);
})();