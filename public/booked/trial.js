// Free trial: builds a personalised demo (saved in their browser) and opens it
(function () {
  var J = window.JE;
  var $ = J.$, f = $("#tForm"), sv = $("#tSv");
  var SETS = {
    hair: [["Cut & blow-dry", 60, 45], ["Blow-dry", 45, 28], ["Full head colour", 120, 75], ["Balayage", 180, 130], ["Toner & gloss", 45, 35]],
    barber: [["Skin fade", 40, 22], ["Scissor cut", 40, 22], ["Beard trim", 20, 12], ["Hot towel shave", 30, 20], ["Kids cut", 30, 15]],
    nails: [["Gel manicure", 45, 28], ["BIAB infill", 60, 35], ["Lash lift & tint", 50, 45], ["Brow lamination", 45, 38], ["Brow wax & tint", 30, 20]],
    beauty: [["Signature facial", 60, 55], ["Express facial", 30, 30], ["Spray tan", 20, 25], ["Brow wax & tint", 30, 20], ["Lash lift & tint", 50, 45]],
    other: [["Consultation", 30, 0], ["Standard appointment", 60, 40], ["Long appointment", 90, 60]]
  };
  var THEMES = [["rosegold", "#d4a59a", "Rose Gold"], ["nude", "#c9a27c", "Nude"], ["sage", "#9caf88", "Sage"], ["slate", "#7d8aa0", "Slate"], ["noir", "#c8a96a", "Noir & Gold"], ["berry", "#d6a1c4", "Berry"], ["mint", "#8fc9b5", "Mint"], ["midnight", "#7d8bb0", "Midnight"]];
  var theme = "rosegold";
  $("#tSw").innerHTML = THEMES.map(function (t) { return '<button type="button" data-th="' + t[0] + '" aria-pressed="' + (t[0] === theme) + '" title="' + t[2] + '"><i style="background:' + t[1] + '"></i>' + t[2] + "</button>"; }).join("");
  $("#tSw").addEventListener("click", function (e) { var b = e.target.closest("[data-th]"); if (!b) return; theme = b.dataset.th; J.$$("#tSw [data-th]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); });
  function row(s) { return '<div class="tsv"><input class="inp" data-k="n" maxlength="40" value="' + J.esc(s[0]) + '"><label class="tu"><input class="inp" data-k="m" type="number" min="5" max="480" step="5" value="' + s[1] + '" aria-label="Minutes" title="Minutes"><span>mins</span></label><label class="tu tu-l"><span>£</span><input class="inp" data-k="p" type="number" min="0" max="2000" step="1" value="' + s[2] + '" aria-label="Price £" title="Price £"></label><button type="button" class="linkbtn" data-rm aria-label="Remove">✕</button></div>'; }
  function fill() { sv.innerHTML = SETS[f.type.value].map(row).join(""); if (f.type.value === "barber" && theme === "rosegold") { theme = "slate"; J.$$("#tSw [data-th]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.th === theme)); }); } }
  // One line summary of the treatments (the list itself is tucked away until they tap Change)
  function sum() { var n = J.$$(".tsv", sv).map(function (r) { return J.$('[data-k="n"]', r).value.trim(); }).filter(Boolean); $("#tSum").textContent = n.length ? n.slice(0, 2).join(", ") + (n.length > 2 ? " +" + (n.length - 2) + " more" : "") : "none yet"; }
  sv.addEventListener("input", sum);
  f.type.addEventListener("change", function () { fill(); sum(); }); fill(); sum();
  $("#tAdd").onclick = function () { if (J.$$(".tsv", sv).length < 12) sv.insertAdjacentHTML("beforeend", row(["", 30, 0])); sum(); };
  sv.addEventListener("click", function (e) { var r = e.target.closest("[data-rm]"); if (r && J.$$(".tsv", sv).length > 1) { r.closest(".tsv").remove(); sum(); } });
  f.onsubmit = async function (e) {
    e.preventDefault(); var m = $("#tMsg"); m.className = "msg err";
    var name = f.name.value.trim(), owner = f.owner.value.trim(), email = f.email.value.trim();
    if (name.length < 2) { m.textContent = "Add your business name."; return; }
    if (owner.length < 2) { m.textContent = "Add your first name."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { m.textContent = "Check your email address."; return; }
    var svcs = J.$$(".tsv", sv).map(function (r) { return [J.$('[data-k="n"]', r).value.trim().slice(0, 40), Math.max(5, +J.$('[data-k="m"]', r).value || 30), Math.max(0, +J.$('[data-k="p"]', r).value || 0)]; }).filter(function (x) { return x[0]; });
    if (!svcs.length) { $("#tDet").open = true; m.textContent = "Add at least one treatment."; return; }
    var t = { name: name, owner: owner, theme: theme, svcs: svcs, start: Date.now(), tagline: { hair: "Hair salon", barber: "Barbershop", nails: "Nails, lashes & brows", beauty: "Beauty & skin" }[f.type.value] || "Book online any time" };
    var code = btoa(unescape(encodeURIComponent(JSON.stringify(t)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    var url = "https://demo-salon.je-design.co.uk/#trial=" + code;
    var b = f.querySelector("button.pri"); b.disabled = true; b.textContent = "Setting it up…";
    try { await J.call("hq-public", { action: "trial", name: owner, business: name, email: email, type: f.type.value, link: url, website: f.website.value }); } catch (x) {}
    location.href = url;
  };
})();
