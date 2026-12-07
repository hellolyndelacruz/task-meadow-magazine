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

  // Gentle reveal on scroll
  if ("IntersectionObserver" in window) {
    var els = document.querySelectorAll(".sec-head, .dish, .role, .cert, .letter, .index > div, .postcard, .factbox");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { el.classList.add("rv"); io.observe(el); });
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
