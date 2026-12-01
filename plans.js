// Live plans from the dashboard (falls back to the prices written in the page)
(function () {
  var J = window.JE, box = document.getElementById("homePlans") || document.getElementById("plans");
  if (!box || !J.sb) return;
  var full = box.id === "plans", term = "monthly", plans = null, disc = 10, setup = 14900, texts = 1000;
  var FEATS = {
    starter: ["Booking website on your domain", "Online diary and client records", "Email confirmations", "1 person"],
    plus: ["Everything in Starter", "Up to 3 staff logins", "Reviews and gallery", "Phone calendar sync", "Your own app on their phone"],
    pro: ["Everything in Plus", "Unlimited staff", "Deposits and payment requests", "Every new feature we make"]
  };
  function draw() {
    if (!plans) return;
    box.innerHTML = plans.map(function (p, i) {
      var m = term === "contract12" ? Math.round(p.monthly_pence * (100 - disc) / 100) : p.monthly_pence;
      var hot = p.id === "plus";
      var feats = FEATS[p.id];
      return '<div class="card price' + (hot ? " hot" : "") + ' reveal in"><strong class="h3' + (hot ? ' row between' : "") + '">' + J.esc(p.name) + (hot ? ' <span class="chip-solid">Most popular</span>' : "") + "</strong>" +
        '<span class="amt">' + J.money(m) + "<small>/month</small>" + (m !== p.monthly_pence ? '<span class="was">' + J.money(p.monthly_pence) + "</span>" : "") + "</span>" +
        "<p>" + J.esc(p.blurb) + "</p>" +
        (full && feats ? "<ul>" + feats.map(function (f) { return "<li>" + J.esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        (full ? '<a href="call.html?plan=' + encodeURIComponent(p.id) + '" class="btn' + (hot ? " pri" : "") + '" style="margin-top:auto">Get started</a>' : "") + "</div>";
    }).join("");
  }
  J.sb.from("hq_plans").select("id,name,monthly_pence,blurb").eq("is_public", true).order("sort").then(function (r) {
    if (r.data && r.data.length) { plans = r.data; draw(); }
  });
  var tg = document.getElementById("termToggle");
  if (tg) tg.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    term = b.dataset.term;
    tg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    var note = document.getElementById("termNote");
    if (note) note.textContent = term === "contract12" ? "12-month contract, paid monthly. 10% off every month." : "Pay monthly. Cancel any time with 30 days' notice.";
    if (plans) draw(); else document.querySelectorAll("[data-m]").forEach(function (el) {
      var p = +el.dataset.m; el.innerHTML = J.money(term === "contract12" ? Math.round(p * (100 - disc) / 100) : p) + "<small>/month</small>" + (term === "contract12" ? '<span class="was">' + J.money(p) + "</span>" : "");
    });
  });
})();
