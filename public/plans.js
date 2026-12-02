// Live plans from the dashboard (falls back to the prices written in the page)
(function () {
  var J = window.JE, box = document.getElementById("homePlans") || document.getElementById("plans");
  if (!box || !J.sb) return;
  var full = box.id === "plans", term = "monthly", plans = null, disc = 10, free = 2, setup = 14900, texts = 1000;
  var sdC = 25, sdA = 50;
  function deal() { var st = J.style ? J.style() : {}; if (st.contract_discount_pct != null) disc = +st.contract_discount_pct; if (st.prepaid_months_free != null) free = +st.prepaid_months_free; if (st.setup_fee_pence != null) setup = +st.setup_fee_pence; if (st.setup_disc_contract_pct != null) sdC = +st.setup_disc_contract_pct; if (st.setup_disc_annual_pct != null) sdA = +st.setup_disc_annual_pct; }
  function setupLine() { var pct = term === "contract12" ? sdC : term === "prepaid" ? sdA : 0, p = Math.round(setup * (100 - pct) / 100); return pct ? " Setup " + pct + "% off: from " + J.money(p) + " (usually " + J.money(setup) + ")." : " Setup from " + J.money(setup) + "."; }
  function priceFor(p) { return term === "contract12" ? Math.round(p * (100 - disc) / 100) : term === "prepaid" ? Math.round(p * (12 - free) / 12) : p; }
  function yearOf(p) { return Math.round(p * (12 - free) / 100) * 100; }
  function noteFor() { return term === "contract12" ? "12-month contract, paid monthly. " + disc + "% off every month." + setupLine() + " No refunds if you leave early: the rest of your 12 months is still due." : term === "prepaid" ? "Pay for " + (12 - free) + " months, get 12. Paid once a year upfront." + setupLine() + " No refunds if you leave early." : "Pay monthly. Cancel any time with 30 days' notice." + setupLine(); }
  var DEMOS = { starter: "https://demo-nails.je-design.co.uk", plus: "https://demo-barber.je-design.co.uk", pro: "https://demo-salon.je-design.co.uk" };
  var FEATS = {
    starter: ["Booking website on your domain", "Online diary and client records", "Consultation forms and patch tests", "Email confirmations", "Card payments by QR code or text link, with tips", "Client app: My bookings, rebooking and free notifications", "1 person", "2 website changes a month", "Small “Powered by JE Design” badge (remove for £3/month)"],
    plus: ["Everything in Starter", "Up to 3 staff", "Reviews, with a nudge to Google", "Waiting list and rebooking reminders", "Gift vouchers, packages and offers", "Stamp card loyalty", "Team pay: commission, wages, tips and chair rent", "Birthday, “we miss you” and last-minute gap offers", "Phone calendar sync and your own app", "Choose your own colours", "No JE Design badge", "3 website changes a month"],
    pro: ["Everything in Plus", "Up to 20 staff", "Card machine payments, with tips on the machine", "No-show protection with saved cards", "Deposits and payment requests", "Sell vouchers and packages online", "4 website changes a month", "Every new feature we make"]
  };
  function draw() {
    if (!plans) return;
    box.innerHTML = plans.map(function (p, i) {
      var m = priceFor(p.monthly_pence);
      var hot = p.id === "plus";
      var feats = FEATS[p.id];
      return '<div class="card price' + (hot ? " hot" : "") + ' reveal in"><strong class="h3' + (hot ? ' row between' : "") + '">' + J.esc(p.name) + (hot ? ' <span class="chip-solid">Most popular</span>' : "") + "</strong>" +
        '<span class="amt">' + J.money(m) + "<small>/month</small>" + (m !== p.monthly_pence ? '<span class="was">' + J.money(p.monthly_pence) + "</span>" : "") + "</span>" +
        (term === "prepaid" ? '<p class="small dim" style="margin:-6px 0 0">' + J.money(yearOf(p.monthly_pence)) + " a year, paid upfront</p>" : "") +
        "<p>" + J.esc(p.blurb) + "</p>" +
        (full && feats ? "<ul>" + feats.map(function (f) { return "<li>" + J.esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        (DEMOS[p.id] ? '<a class="link small" href="' + DEMOS[p.id] + '" target="_blank" rel="noopener">Try the ' + J.esc(p.name) + ' demo →</a>' : "") +
        (full ? '<a href="call.html?plan=' + encodeURIComponent(p.id) + '" class="btn' + (hot ? " pri" : "") + '" style="margin-top:auto">Get started</a>' : "") + "</div>";
    }).join("");
    if (J.fx) J.fx();
  }
  J.sb.from("hq_plans").select("id,name,monthly_pence,blurb").eq("is_public", true).order("sort").then(function (r) {
    if (r.data && r.data.length) { plans = r.data; draw(); }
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
})();
