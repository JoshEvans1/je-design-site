// Cost calculator for the compare page. Competitor prices checked 2 Dec 2026 (see the page for sources).
(function () {
  var J = window.JE;
  var $ = J.$, n = $("#cStaff"), nw = $("#cNew"), av = $("#cAvg");
  var JE = [["Solo", 2900, 1], ["Team", 4500, 4], ["Max", 6500, 10]];
  function je(k) { for (var i = 0; i < JE.length; i++) if (k <= JE[i][2]) return JE[i]; return null; }
  function draw() {
    var k = +n.value, m = +nw.value, a = +av.value * 100, p = je(k);
    $("#cN").textContent = k; $("#cNewV").textContent = m; $("#cAvgV").textContent = "£" + av.value;
    var fee = function (pct, min) { return m * Math.max(min, Math.round(a * pct)); };
    var rows = [
      ["JE Booked " + (p ? p[0] : "Custom"), p ? p[1] : null, "Flat price. Your own website. No commission.", true],
      ["Slick", k >= 10 ? Math.max(25000, 2500 * k) : 3700 * k, k >= 10 ? "Supercharged plan" : "Advanced plan, £37 per person"],
      ["Fresha", (k === 1 ? 1495 : 995 * k) + fee(0.2, 400), "£" + (k === 1 ? "14.95" : "9.95 per person") + (m ? " + 20% new-client fees" : "")],
      ["Booksy", Math.round((4000 + 500 * (k - 1)) * 1.2), "£40 + £5 per extra person, shown with VAT added"],
      ["Timely", 2200 * k, "From £22 per person (Build plan)"],
      ["Treatwell", 4000 + Math.round(fee(0.35, 0) * 1.2), "From £40" + (m ? " + 35% + VAT on new marketplace clients" : "")]
    ];
    var max = Math.max.apply(null, rows.map(function (r) { return r[1] || 0; }));
    $("#cOut").innerHTML = rows.map(function (r) { return '<div class="cmp-row' + (r[3] ? " me" : "") + '"><span class="cn"><b>' + r[0] + "</b><small>" + r[2] + '</small></span><span class="cb"><i style="width:' + (r[1] ? Math.max(3, Math.round(r[1] / max * 100)) : 0) + '%"></i></span><b class="cv">' + (r[1] == null ? "Quoted" : J.money(r[1]) + "<small>/mo</small>") + "</b></div>"; }).join("");
    var mine = rows[0][1], others = rows.slice(1).map(function (r) { return r[1]; }), avg = others.reduce(function (a, b) { return a + b; }, 0) / others.length;
    var save = Math.round((avg - mine) * 12 / 100) * 100;
    $("#cSave").textContent = !mine ? "For more than 10 people, add extra team members on Max, or we can quote a custom plan." : save >= 1000 ? "That's about " + J.money(save) + " a year less than the average of the others, " + (k === 1 ? "for one person." : "for a team of " + k + ".") : "About the same as the others, but with your own website, your own name and no commission.";
  }
  [n, nw, av].forEach(function (x) { x.addEventListener("input", draw); });
  draw();
})();
