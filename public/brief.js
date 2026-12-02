(function () {
  var J = window.JE, f = document.getElementById("brief"), steps = J.$$("fieldset[data-step]", f), i = 0;
  var back = document.getElementById("bBack"), next = document.getElementById("bNext"), msg = document.getElementById("bMsg");
  var KEY = "je-brief";
  try { var saved = JSON.parse(localStorage.getItem(KEY) || "{}"); Object.keys(saved).forEach(function (k) { J.$$('[name="' + k + '"]', f).forEach(function (el) { if (el.type === "checkbox" || el.type === "radio") el.checked = [].concat(saved[k]).indexOf(el.value) >= 0; else el.value = saved[k]; }); }); } catch (e) {}
  function data() {
    var o = {};
    J.$$("[name]", f).forEach(function (el) {
      if (el.type === "checkbox") { if (!o[el.name]) o[el.name] = []; if (el.checked) o[el.name].push(el.value); }
      else if (el.type === "radio") { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = ""; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }
  function show() {
    steps.forEach(function (s, n) { s.hidden = n !== i; });
    back.hidden = i === 0;
    next.textContent = i === steps.length - 1 ? "Send my brief" : "Next";
    document.getElementById("bStep").textContent = "Step " + (i + 1) + " of " + steps.length;
    document.getElementById("bTitle").textContent = steps[i].dataset.title;
    document.getElementById("bBar").style.width = Math.round((i + 1) / steps.length * 100) + "%";
    msg.textContent = "";
  }
  f.addEventListener("input", function () { try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) {} });
  back.onclick = function () { if (i > 0) { i--; show(); f.scrollIntoView({ behavior: "smooth", block: "start" }); } };
  f.onsubmit = async function (e) {
    e.preventDefault();
    var d = data();
    if (i === 0 && !d.need.length) { msg.textContent = "Pick at least one."; return; }
    if (i === 1 && !d.business) { msg.textContent = "Add your business name."; return; }
    if (i < steps.length - 1) { i++; show(); f.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (!d.name) { msg.textContent = "Add your name."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { msg.textContent = "Check your email address."; return; }
    next.disabled = true; next.textContent = "Sending…";
    var r = await J.call("hq-public", { action: "brief", answers: d });
    next.disabled = false; next.textContent = "Send my brief";
    if (r.error) { msg.textContent = r.error.message; return; }
    try { localStorage.removeItem(KEY); } catch (e) {}
    f.hidden = true; J.$(".progress").hidden = true; J.$("#bStep").parentNode.hidden = true;
    document.getElementById("bDone").hidden = false;
    if (r.data.ref) { J.$("#bRef").textContent = r.data.ref; J.$("#bRefBox").hidden = false; }
    J.$("#bTrack").href = "login.html?email=" + encodeURIComponent(d.email);
    var q = new URLSearchParams({ brief: r.data.id || "", ref: r.data.ref || "", name: d.name, email: d.email, phone: d.phone, business: d.business });
    document.getElementById("bCall").href = "call.html?" + q.toString();
  };
  show();
  // Signed in? Fill in their details for them
  J.sb.auth.getSession().then(function (s) { if (!s.data.session) return; J.sb.rpc("my_projects").then(function (r) { var p = r.data || {}, em = s.data.session.user && s.data.session.user.email;
    [["name", p.name], ["email", em], ["phone", p.phone], ["business", p.business]].forEach(function (x) { var el = f.querySelector('[name="' + x[0] + '"]'); if (el && !el.value && x[1]) el.value = x[1]; }); }); });
})();
