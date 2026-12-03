(function () {
  var J = window.JE, C = window.JE_CONFIG || {};
  var lf = J.$("#lForm"), rf = J.$("#rForm"), lm = J.$("#lMsg"), rm = J.$("#rMsg");
  async function route() {
    var me = await J.sb.rpc("hq_me");
    if (me.data && me.data.role) { location.replace("hq.html"); return true; }
    var acc = await J.sb.rpc("my_account");
    if (acc.data && acc.data.id) { location.replace("account.html"); return true; }
    return false;
  }
  // Arriving from a password-reset email: #access_token=…&type=recovery
  var hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get("type") === "recovery" && hash.get("access_token")) {
    try { localStorage.setItem("je-session", JSON.stringify({ access_token: hash.get("access_token"), refresh_token: hash.get("refresh_token"), expires_at: Math.floor(Date.now() / 1000) + (+hash.get("expires_in") || 3600) })); } catch (e) {}
    history.replaceState(null, "", location.pathname);
    lf.hidden = true; rf.hidden = false; J.$("#rTitle").textContent = "Choose a new password"; J.$("#rEmailF").hidden = true; J.$("#rPassF").hidden = false; J.$("#rGo").textContent = "Save password"; J.$("#rBack").hidden = true; rf.dataset.mode = "set";
  } else if (J.sb) {
    J.sb.auth.getSession().then(function (s) { if (s.data.session) route(); });
  }
  // Tabs: Log in / Create an account
  var nf = J.$("#nForm");
  function tab(t) { J.$$("[data-lt]").forEach(function (x) { if (x.closest(".lseg")) x.setAttribute("aria-pressed", String(x.dataset.lt === t)); }); lf.hidden = t !== "in"; nf.hidden = t !== "new"; rf.hidden = true; }
  document.addEventListener("click", function (e) { var t = e.target.closest("[data-lt]"); if (t) tab(t.dataset.lt); });
  if (/[?&]new=1/.test(location.search) || location.hash === "#new") tab("new");
  var qe = new URLSearchParams(location.search).get("email"); if (qe) { lf.email.value = qe; nf.email.value = qe; }
  var usePw = false, pwBox = J.$("#pwBox");
  // Email link or password: a two-way switch (#password opens it on password)
  function setMode(m) {
    usePw = m === "pw"; pwBox.hidden = !usePw; J.$("#lForgot").hidden = !usePw; lm.textContent = "";
    J.$$("[data-lm]", lf).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lm === m)); }); J.$(".lmode", lf).dataset.on = m;
    J.$("#lGo").textContent = usePw ? "Log in" : "Email me a sign-in link";
    J.$("#lHint").textContent = usePw ? "Type your email or mobile and your password." : "Type your email or mobile and we'll email you a one-tap sign-in link. No password to remember.";
    try { localStorage.setItem("je-login-mode", m); } catch (e) {}
  }
  lf.addEventListener("click", function (e) { var b = e.target.closest("[data-lm]"); if (b) { setMode(b.dataset.lm); if (usePw) lf.password.focus(); } });
  var lmStart = /password/.test(location.hash) || /[?&]pw=1/.test(location.search) ? "pw" : (function () { try { return localStorage.getItem("je-login-mode"); } catch (e) { return null; } })();
  if (lmStart === "pw") setMode("pw");
  lf.onsubmit = async function (e) {
    e.preventDefault(); lm.className = "msg"; lm.textContent = "";
    if (!J.sb) { lm.textContent = "Not connected yet."; return; }
    var em = lf.email.value.trim(), b = J.$("#lGo");
    if (!J.isWho(em)) { lm.className = "msg err"; lm.textContent = "Check your email or mobile number."; return; }
    if (!usePw) {
      b.disabled = true; b.textContent = "Sending…";
      var x = await J.call("hq-public", { action: "login_link", email: em });
      b.disabled = false; b.textContent = "Email me a sign-in link";
      lm.className = x.error ? "msg err" : "msg ok"; lm.innerHTML = x.error ? J.esc(x.error.message) : 'Check your email: if you have an account, your sign-in link is there (have a look in junk too). No account yet? <button type="button" class="linkbtn" data-lt="new">Create one</button>.';
      return;
    }
    b.disabled = true; b.textContent = "Logging in…";
    var w = await J.loginEmail(em, lf.password.value);
    if (w.error) { b.disabled = false; b.textContent = "Log in"; lm.className = "msg err"; lm.textContent = w.error; return; }
    var r = await J.sb.auth.signInWithPassword({ email: w.email, password: lf.password.value });
    if (r.error) { b.disabled = false; b.textContent = "Log in"; lm.className = "msg err"; lm.textContent = "Those details and password don't match."; return; }
    if (!(await route())) { location.replace("account.html"); }
  };
  nf.onsubmit = async function (e) {
    e.preventDefault(); var nm = J.$("#nMsg"), b = J.$("#nGo"); nm.className = "msg err";
    var d = { name: nf.name.value.trim(), business: nf.business.value.trim(), email: nf.email.value.trim(), phone: nf.phone.value.trim(), website: nf.website.value };
    if (d.name.length < 2) { nm.textContent = "Add your name."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { nm.textContent = "Check your email address."; return; }
    if (d.phone.replace(/\D/g, "").length < 10) { nm.textContent = "Add your mobile number."; return; }
    b.disabled = true; b.textContent = "Creating…";
    var r = await J.call("hq-public", Object.assign({ action: "signup" }, d));
    b.disabled = false; b.textContent = "Create my account";
    if (r.error) { nm.textContent = r.error.message; return; }
    nf.innerHTML = '<div class="center stack" style="align-items:center;padding:10px 0"><span class="pill ok">Nearly done</span><h1 class="h2" style="font-size:30px">Check your email</h1><p class="mute">We\'ve sent a link to <b>' + J.esc(d.email) + '</b>. Tap it to finish and you\'re in. Have a look in junk if it\'s not there in a minute.</p></div>';
  };
  J.$("#lForgot").onclick = function () { lf.hidden = true; J.$("#nForm").hidden = true; rf.hidden = false; rf.email.value = lf.email.value.indexOf("@") >= 0 ? lf.email.value : ""; };
  J.$("#rBack").onclick = function () { rf.hidden = true; lf.hidden = false; };
  rf.onsubmit = async function (e) {
    e.preventDefault(); rm.className = "msg"; rm.textContent = "";
    if (rf.dataset.mode === "set") {
      if (rf.password.value.length < 8) { rm.className = "msg err"; rm.textContent = "Use at least 8 characters."; return; }
      var u = await J.sb.auth.updateUser({ password: rf.password.value });
      if (u.error) { rm.className = "msg err"; rm.textContent = "That link has expired. Ask for a new one."; return; }
      rm.className = "msg ok"; rm.textContent = "Saved. Taking you in…"; setTimeout(route, 600); return;
    }
    var email = rf.email.value.trim(); if (!email) return;
    try {
      await fetch(C.URL + "/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", headers: { apikey: C.KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email: email }) });
    } catch (x) {}
    rm.className = "msg ok"; rm.textContent = "If that email has an account, a reset link is on its way.";
  };
})();
