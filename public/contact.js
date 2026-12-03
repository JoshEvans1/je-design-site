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

// Log in right here: a one-tap sign-in link by email, or email and password
(function () {
  var J = window.JE, f = document.getElementById("ctLogin"); if (!f || !J) return;
  var usePw = false, b = document.getElementById("ctLGo"), m = document.getElementById("ctLMsg");
  function setMode(m) {
    usePw = m === "pw"; f.password.hidden = !usePw; b.textContent = usePw ? "Log in" : "Send link"; m === "pw" || (m = "link");
    Array.prototype.forEach.call(f.querySelectorAll("[data-lm]"), function (x) { x.setAttribute("aria-pressed", String(x.dataset.lm === m)); }); f.querySelector(".lmode").dataset.on = m;
    document.getElementById("ctLHint").innerHTML = usePw ? 'Forgotten it? <a class="link" href="login.html#password">Reset your password</a>.' : "We'll email you a one-tap sign-in link.";
    msg.textContent = ""; try { localStorage.setItem("je-login-mode", m); } catch (e) {}
  }
  var msg = m;
  f.addEventListener("click", function (e) { var x = e.target.closest("[data-lm]"); if (x) { setMode(x.dataset.lm); if (usePw) f.password.focus(); } });
  try { if (localStorage.getItem("je-login-mode") === "pw") setMode("pw"); } catch (e) {}

  f.onsubmit = async function (e) {
    e.preventDefault(); var em = f.email.value.trim();
    if (!J.isWho(em)) { m.className = "msg small err"; m.textContent = "Check your email or mobile number."; return; }
    if (!J.sb) { m.className = "msg small err"; m.textContent = "Not connected yet."; return; }
    b.disabled = true;
    if (usePw) {
      b.textContent = "Logging in…";
      var w = await J.loginEmail(em, f.password.value);
      var r = w.error ? { error: w } : await J.sb.auth.signInWithPassword({ email: w.email, password: f.password.value });
      if (r.error) { b.disabled = false; b.textContent = "Log in"; m.className = "msg small err"; m.textContent = w.error || "Those details and password don't match."; return; }
      var me = await J.sb.rpc("hq_me"); location.replace(me.data && me.data.role ? "hq.html" : "account.html"); return;
    }
    b.textContent = "Sending…";
    var x = await J.call("hq-public", { action: "login_link", email: em });
    b.disabled = false; b.textContent = "Send link";
    m.className = "msg small " + (x.error ? "err" : "ok"); m.textContent = x.error ? x.error.message : "Check your email (and junk). If you have an account, your sign-in link is there.";
  };
})();
