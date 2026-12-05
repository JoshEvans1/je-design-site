// JE Booked header on phones and tablets: a menu button that opens the page links (they're hidden below 980px)
(function () {
  var css = ".bk-burger{display:none;width:44px;height:44px;border-radius:12px;border:1px solid var(--line,#e5e7eb);background:#fff;align-items:center;justify-content:center;cursor:pointer;flex:none}" +
    ".bk-burger span,.bk-burger span:before,.bk-burger span:after{display:block;width:18px;height:2px;border-radius:2px;background:currentColor;position:relative;transition:transform .2s,opacity .2s}" +
    ".bk-burger span:before,.bk-burger span:after{content:'';position:absolute;left:0}.bk-burger span:before{top:-6px}.bk-burger span:after{top:6px}" +
    ".bk-burger[aria-expanded=true] span{background:transparent}.bk-burger[aria-expanded=true] span:before{transform:translateY(6px) rotate(45deg)}.bk-burger[aria-expanded=true] span:after{transform:translateY(-6px) rotate(-45deg)}" +
    ".bk-menu{display:none;position:absolute;left:0;right:0;top:100%;background:#fff;border-bottom:1px solid var(--line,#e5e7eb);box-shadow:0 24px 40px -24px rgba(15,23,42,.35);padding:8px 20px 18px}" +
    ".bk-menu.on{display:grid}.bk-menu a{display:block;padding:14px 4px;border-bottom:1px solid var(--line,#eef0f3);font-weight:600;font-size:17px;color:inherit;text-decoration:none}.bk-menu a:last-child{border-bottom:0}" +
    ".bk-menu a.btn{margin-top:12px;text-align:center;border:1px solid var(--line,#e5e7eb);border-radius:12px}" +
    "@media (max-width:980px){.bk-burger{display:inline-flex}.nav .wrap{position:relative}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function init() {
    var wrap = document.querySelector("header.nav .wrap"), nav = wrap && wrap.querySelector("nav"); if (!wrap || !nav) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "bk-burger"; b.setAttribute("aria-label", "Menu"); b.setAttribute("aria-expanded", "false"); b.innerHTML = "<span></span>";
    var m = document.createElement("div"); m.className = "bk-menu"; m.id = "bkMenu";
    m.innerHTML = nav.innerHTML + '<a class="btn" href="https://je-design.co.uk/login.html">Log in</a>';
    wrap.appendChild(b); document.querySelector("header.nav").appendChild(m);
    b.addEventListener("click", function () { var o = m.classList.toggle("on"); b.setAttribute("aria-expanded", String(o)); });
    m.addEventListener("click", function (e) { if (e.target.closest("a")) { m.classList.remove("on"); b.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { m.classList.remove("on"); b.setAttribute("aria-expanded", "false"); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
