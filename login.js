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
  lf.onsubmit = async function (e) {
    e.preventDefault(); lm.textContent = "";
    if (!J.sb) { lm.textContent = "Not connected yet."; return; }
    var b = J.$("#lGo"); b.disabled = true; b.textContent = "Logging in…";
    var r = await J.sb.auth.signInWithPassword({ email: lf.email.value.trim(), password: lf.password.value });
    if (r.error) { b.disabled = false; b.textContent = "Log in"; lm.textContent = "That email and password don't match."; return; }
    if (!(await route())) { b.disabled = false; b.textContent = "Log in"; lm.textContent = "You're logged in, but there's no account linked to this email yet. Get in touch and we'll sort it."; await J.sb.auth.signOut(); }
  };
  J.$("#lForgot").onclick = function () { lf.hidden = true; rf.hidden = false; rf.email.value = lf.email.value; };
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
