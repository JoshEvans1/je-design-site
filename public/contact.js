// Contact us page: a message goes to HQ (Messages) and you get an alert
(function () {
  "use strict";
  var J = window.JE, f = document.getElementById("ctForm");
  if (!f || !J) return;
  f.addEventListener("submit", async function (e) {
    e.preventDefault();
    var m = document.getElementById("ctMsg"), b = document.getElementById("ctGo");
    var d = { action: "contact", name: f.name.value.trim(), business: f.business.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), message: f.message.value.trim(), website: f.website.value };
    if (d.name.length < 2) { m.textContent = "Please add your name."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { m.textContent = "Please check your email address."; return; }
    if (d.message.length < 3) { m.textContent = "Please write your message."; return; }
    b.disabled = true; m.textContent = "";
    var r = await J.call("hq-public", d);
    if (r.error) { m.textContent = r.error.message || "Couldn't send – please try again."; b.disabled = false; return; }
    f.hidden = true; document.getElementById("ctDone").hidden = false;
  });
})();
