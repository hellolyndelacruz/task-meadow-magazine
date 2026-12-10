(function () {
  // Mobile contents menu
  var t = document.querySelector(".nav-toggle"), l = document.getElementById("navlist");
  if (t && l) {
    t.addEventListener("click", function () {
      var o = l.classList.toggle("open");
      t.setAttribute("aria-expanded", o ? "true" : "false");
    });
    l.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { l.classList.remove("open"); t.setAttribute("aria-expanded", "false"); }
    });
  }

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Masthead: split letters so they can rise in like type being set
  var m = document.querySelector(".mag-title");
  if (m && !reduce) {
    var i = 0;
    Array.prototype.slice.call(m.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      n.textContent.split("").forEach(function (c) {
        var s = document.createElement("span");
        s.className = "ch"; s.setAttribute("aria-hidden", "true");
        s.style.setProperty("--i", i++);
        s.textContent = c === " " ? " " : c;
        frag.appendChild(s);
      });
      m.replaceChild(frag, n);
    });
  }

  // Reading progress
  var bar = document.querySelector(".progress span"), ticking = false;
  function prog() {
    var d = document.documentElement, max = d.scrollHeight - innerHeight;
    bar.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max) : 0);
    ticking = false;
  }
  if (bar) { addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(prog); } }, { passive: true }); prog(); }

  // Count-up for figures
  function count(el) {
    var to = +el.dataset.to, t0 = null;
    if (reduce || to < 3) return;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    }
    el.textContent = "0"; requestAnimationFrame(step);
  }

  // Scroll-in: running heads draw, photos unmask, lists arrive in order, quotes get highlighted
  document.querySelectorAll(".menu .dish, .letters .letter").forEach(function (el, k, all) {
    el.style.setProperty("--i", Array.prototype.indexOf.call(el.parentNode.children, el));
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        e.target.querySelectorAll && e.target.querySelectorAll(".count").forEach(count);
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".run, .sec-head, .unmask, .dish, .letter, .pull, .cover-stats, .stat-strip").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".run, .sec-head, .unmask, .dish, .letter, .pull").forEach(function (el) { el.classList.add("in"); });
  }

  // Pause the ticker and sticker when off-screen
  if ("IntersectionObserver" in window) {
    var po = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.style.animationPlayState = e.isIntersecting ? "" : "paused"; });
    });
    document.querySelectorAll(".tk-track, .sticker-spin").forEach(function (el) { po.observe(el); });
  }

  // Contact form (Web3Forms, with Gmail fallback)
  var f = document.getElementById("contact-form");
  if (!f) return;
  var st = f.querySelector(".form-status"), btn = f.querySelector("button[type=submit]");
  var TO = "hello.lyndelacruz@gmail.com", enc = encodeURIComponent;
  function fallback(name, mail, msg) {
    var subj = "Inquiry from " + name, body = msg + "\n\n- " + name + " (" + mail + ")";
    st.className = "form-status err";
    st.innerHTML = "Couldn’t send automatically. Send it with " +
      '<a target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(TO) + "&su=" + enc(subj) + "&body=" + enc(body) + '">Gmail</a>, or email me at <b>' + TO + "</b>.";
  }
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var el = f.elements, name = el.name.value.trim(), mail = el.email.value.trim(), msg = el.message.value.trim();
    var ok = { name: !!name, email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail), message: !!msg };
    ["name", "email", "message"].forEach(function (k) { el[k].closest(".field").classList.toggle("invalid", !ok[k]); });
    if (!ok.name || !ok.email || !ok.message) {
      st.className = "form-status err";
      st.textContent = "Please add your name, a valid email, and your message.";
      return;
    }
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = "Sending…";
    st.className = "form-status"; st.textContent = "";
    var fd = new FormData();
    fd.append("access_key", f.dataset.w3fKey);
    fd.append("subject", "Task Meadow Journal inquiry from " + name);
    fd.append("from_name", "Task Meadow by Lyn");
    fd.append("name", name); fd.append("email", mail); fd.append("message", msg);
    fd.append("botcheck", el.botcheck.checked ? "true" : "");
    fetch("https://api.web3forms.com/submit", { method: "POST", headers: { Accept: "application/json" }, body: fd })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return r.ok && d && (d.success === true || d.success === "true"); }); })
      .catch(function () { return false; })
      .then(function (sent) {
        if (sent) {
          st.className = "form-status ok";
          st.textContent = "Thank you! Your letter is on its way. I’ll get back to you soon.";
          f.reset();
        } else fallback(name, mail, msg);
        btn.textContent = label; btn.disabled = false;
      });
  });
})();

// Cover: a gentle tilt that follows the pointer, like holding the issue
(function () {
  var stage = document.querySelector(".cover-stage"), mag = document.querySelector(".mag");
  if (!stage || !mag || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  var raf = 0;
  stage.addEventListener("pointermove", function (e) {
    var r = mag.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () { mag.style.transform = "perspective(1200px) rotateY(" + (x * 6).toFixed(2) + "deg) rotateX(" + (-y * 6).toFixed(2) + "deg)"; });
  });
  stage.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); mag.style.transform = ""; });
})();

// Certificate deck: fan the cards; the one picked moves to the front and its details show in the panel
(function () {
  var deck = document.querySelector(".deck"), panel = document.getElementById("cert-panel");
  if (!deck || !panel) return;
  var cards = [].slice.call(deck.querySelectorAll(".dcard")), arts = [].slice.call(panel.querySelectorAll(".cert"));
  var narrow = window.matchMedia("(max-width:520px)");
  // fan slots: front, then alternating left/right further back
  function slots() {
    var s = narrow.matches ? 22 : 40;
    return [[0, 0, -1.5], [-s, -10, -7], [s, -16, 6], [-s * 1.7, -24, -11], [s * 1.7, -30, 10], [-s * 2.3, -36, -14]];
  }
  arts.forEach(function (a, k) {
    var href = a.querySelector("a").getAttribute("href");
    a.insertAdjacentHTML("afterbegin", '<p class="cert-count">Certificate ' + (k + 1) + " of " + arts.length + "</p>");
    a.insertAdjacentHTML("beforeend", '<a class="btn solid" href="' + href + '" target="_blank" rel="noopener">View full certificate ↗</a>');
  });
  var order = cards.map(function (_, k) { return k; });
  function show(i, focus) {
    order = [i].concat(order.filter(function (k) { return k !== i; }));
    var S = slots();
    order.forEach(function (k, pos) {
      var c = cards[k], p = S[pos] || S[S.length - 1];
      c.style.setProperty("--x", p[0] + "px"); c.style.setProperty("--y", p[1] + "px"); c.style.setProperty("--r", p[2] + "deg");
      c.style.setProperty("--z", 10 - pos);
      c.classList.toggle("on", pos === 0);
      c.setAttribute("aria-pressed", pos === 0 ? "true" : "false");
    });
    arts.forEach(function (a, k) { a.hidden = k !== i; });
  }
  cards.forEach(function (c, k) {
    c.setAttribute("aria-label", c.querySelector("b").textContent + ", show details");
    c.addEventListener("click", function () { show(k); });
  });
  narrow.addEventListener && narrow.addEventListener("change", function () { show(order[0]); });
  show(0);
})();
