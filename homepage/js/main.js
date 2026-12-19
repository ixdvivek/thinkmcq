/* ==========================================================================
   th!nkMCQ — Front-end behaviour (vanilla JS, no dependencies)
   Each block is self-contained and keyed off data-* attributes, so it keeps
   working when the markup is moved into server templates.
   ========================================================================== */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const header = $("[data-header]");

  /* ---------- Sticky search bar (compact once it reaches the top) ---------- */
  const sticky = $("[data-sticky-search]");
  if (sticky) {
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    let ticking = false;
    const check = () => {
      ticking = false;
      // Stuck when the bar sits at its sticky offset and the page has scrolled past the hero
      const stuck = sticky.getBoundingClientRect().top <= top + 0.5 && window.scrollY > 0;
      sticky.classList.toggle("is-stuck", stuck);
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
    window.addEventListener("resize", check);
    check();
  }

  /* ---------- Search suggestions (ARIA combobox) ---------- */
  const sInput = $("[data-suggest-input]");
  const sList = $("[data-suggest-list]");
  const sData = $("#course-data");
  if (sInput && sList && sData) {
    let items = [];
    try { items = JSON.parse(sData.textContent); } catch (e) { items = []; }
    let results = [], active = -1;
    const escHtml = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const hilite = (name, q) => {
      const i = name.toLowerCase().indexOf(q);
      return i < 0 ? escHtml(name) : escHtml(name.slice(0, i)) + "<mark>" + escHtml(name.slice(i, i + q.length)) + "</mark>" + escHtml(name.slice(i + q.length));
    };
    const close = () => { sList.hidden = true; sInput.setAttribute("aria-expanded", "false"); sInput.removeAttribute("aria-activedescendant"); active = -1; };
    const setActive = (i) => {
      const opts = $$("[role=option]", sList);
      if (!opts.length) return;
      active = (i + opts.length) % opts.length;
      opts.forEach((o, k) => o.classList.toggle("is-active", k === active));
      sInput.setAttribute("aria-activedescendant", opts[active].id);
      opts[active].scrollIntoView({ block: "nearest" });
    };
    const render = () => {
      const q = sInput.value.trim().toLowerCase();
      if (q.length < 2) return close();
      results = items.filter((it) => it.n.toLowerCase().includes(q))
        .sort((a, b) => a.n.toLowerCase().indexOf(q) - b.n.toLowerCase().indexOf(q))
        .slice(0, 8);
      sList.innerHTML = results.length
        ? results.map((it, i) => `<li class="suggest__item" role="option" id="sug-${i}"><a href="${escHtml(it.u)}" tabindex="-1"><span>${hilite(it.n, q)}</span><small>${escHtml(it.p)}</small></a></li>`).join("")
        : `<li class="suggest__empty" role="option" aria-disabled="true">No package matches “${escHtml(sInput.value.trim())}”</li>`;
      sList.hidden = false;
      sInput.setAttribute("aria-expanded", "true");
      active = -1;
    };
    sInput.addEventListener("input", render);
    sInput.addEventListener("focus", render);
    sInput.addEventListener("keydown", (e) => {
      if (sList.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Escape") { close(); }
      else if (e.key === "Enter" && active >= 0 && results[active]) { e.preventDefault(); window.location.href = results[active].u; }
    });
    document.addEventListener("click", (e) => { if (!sList.contains(e.target) && e.target !== sInput) close(); });
  }

  /* ---------- Desktop dropdown (MCQs Packages) ---------- */
  $$("[data-dropdown-toggle]").forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    const item = btn.closest(".nav-item");
    let closeTimer, hoverAt = 0;
    const open = () => { clearTimeout(closeTimer); btn.setAttribute("aria-expanded", "true"); panel.classList.add("is-open"); };
    const close = () => { btn.setAttribute("aria-expanded", "false"); panel.classList.remove("is-open"); };
    const isOpen = () => btn.getAttribute("aria-expanded") === "true";

    // A click right after hover-open keeps it open instead of toggling it shut
    btn.addEventListener("click", () => (isOpen() && Date.now() - hoverAt > 400 ? close() : open()));
    // Hover intent for mouse users
    item.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { if (!isOpen()) hoverAt = Date.now(); open(); } });
    item.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") closeTimer = setTimeout(close, 180); });
    document.addEventListener("click", (e) => { if (!item.contains(e.target)) close(); });
    item.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) { close(); btn.focus(); }
      if (e.key === "ArrowDown" && e.target === btn) { e.preventDefault(); open(); panel.querySelector("a")?.focus(); }
    });
    item.addEventListener("focusout", (e) => { if (!item.contains(e.relatedTarget)) close(); });
  });

  /* ---------- Mobile drawer ---------- */
  const menuBtn = $("[data-menu-toggle]");
  const drawer = $("[data-drawer]");
  if (menuBtn && drawer) {
    const setOpen = (open) => {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      drawer.classList.toggle("is-open", open);
      document.body.classList.toggle("is-locked", open);
      header?.classList.toggle("is-solid", open);
      if (open) drawer.querySelector("a, button")?.focus();
    };
    menuBtn.addEventListener("click", () => setOpen(menuBtn.getAttribute("aria-expanded") !== "true"));
    $$("[data-drawer-close]", drawer).forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) { setOpen(false); menuBtn.focus(); }
    });
    window.matchMedia("(min-width: 1200px)").addEventListener("change", (m) => { if (m.matches) setOpen(false); });
  }
  $$("[data-accordion]").forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
    });
  });

  /* ---------- Custom select (council picker, ARIA listbox) ---------- */
  $$("[data-select]").forEach((root) => {
    const btn = $("[data-select-btn]", root);
    const list = $("[role=listbox]", root);
    const label = $("[data-select-label]", root);
    const input = $("[data-select-value]", root);
    const opts = $$("[role=option]", list);
    let active = 0;

    const setActive = (i) => {
      active = (i + opts.length) % opts.length;
      opts.forEach((o, k) => o.classList.toggle("is-active", k === active));
      opts[active].scrollIntoView({ block: "nearest" });
      list.setAttribute("aria-activedescendant", opts[active].id);
    };
    opts.forEach((o, i) => { o.id = o.id || `${list.id}-opt-${i}`; });
    const open = () => { list.hidden = false; btn.setAttribute("aria-expanded", "true"); setActive(Math.max(0, opts.findIndex((o) => o.getAttribute("aria-selected") === "true"))); list.focus(); };
    const close = (focusBtn = true) => { list.hidden = true; btn.setAttribute("aria-expanded", "false"); if (focusBtn) btn.focus(); };
    const choose = (i) => {
      opts.forEach((o, k) => o.setAttribute("aria-selected", String(k === i)));
      input.value = opts[i].dataset.value;
      label.textContent = opts[i].dataset.value ? opts[i].firstChild.textContent.trim() : "MCQs Packages";
      close();
    };

    btn.addEventListener("click", () => (list.hidden ? open() : close()));
    btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); } });
    opts.forEach((o, i) => o.addEventListener("click", () => choose(i)));
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Home") { e.preventDefault(); setActive(0); }
      else if (e.key === "End") { e.preventDefault(); setActive(opts.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape" || e.key === "Tab") { close(e.key === "Escape"); }
    });
    document.addEventListener("click", (e) => { if (!root.contains(e.target) && !list.hidden) close(false); });
  });

  /* ---------- Tabs (profession switcher, ARIA tabs pattern) ---------- */
  $$("[data-tabs]").forEach((root) => {
    const tabs = $$("[role=tab]", root);
    const select = (tab, focus = true) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: "nearest", inline: "nearest" });
      const key = tab.id.replace("tab-", "");
      history.replaceState(null, "", `#${key}`);
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t, false));
      t.addEventListener("keydown", (e) => {
        const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
        if (e.key in map) { e.preventDefault(); select(tabs[(map[e.key] + tabs.length) % tabs.length]); }
      });
    });
    // Deep link: /#nurses-allied-health opens that tab
    const fromHash = tabs.find((t) => `#${t.id.replace("tab-", "")}` === location.hash);
    if (fromHash) { select(fromHash, false); document.getElementById("serviceslist")?.scrollIntoView(); }
  });

  /* ---------- "Show all packages" ---------- */
  $$("[data-show-all]").forEach((btn) => {
    const panel = btn.closest("[role=tabpanel]");
    const extras = $$("[data-extra]", panel);
    const label = btn.textContent;
    btn.addEventListener("click", () => {
      const expand = btn.getAttribute("aria-expanded") !== "true";
      extras.forEach((el) => (el.hidden = !expand));
      btn.setAttribute("aria-expanded", String(expand));
      btn.textContent = expand ? "Show fewer packages" : label;
      if (expand) extras[0]?.querySelector("a")?.focus({ preventScroll: true });
      else panel.scrollIntoView({ block: "start" });
    });
  });

  /* ---------- Hero headline rotator ---------- */
  const rot = $("[data-rotator]");
  if (rot) {
    const slides = [...rot.children];
    const dots = $("[data-rotator-dots]");
    let i = 0, timer;
    if (dots) slides.forEach((_, k) => { const d = document.createElement("span"); d.className = "hero__dot"; if (!k) d.setAttribute("aria-current", "true"); dots.append(d); });
    const show = (n) => {
      slides.forEach((s, k) => s.setAttribute("aria-hidden", String(k !== n)));
      dots && [...dots.children].forEach((d, k) => d.setAttribute("aria-current", String(k === n)));
      i = n;
    };
    const start = () => { if (!reduceMotion && slides.length > 1) timer = setInterval(() => show((i + 1) % slides.length), 6000); };
    const stop = () => clearInterval(timer);
    rot.closest("section").addEventListener("mouseenter", stop);
    rot.closest("section").addEventListener("mouseleave", start);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    start();
  }

  /* ---------- Horizontal rail (testimonials) ---------- */
  $$("[data-rail]").forEach((rail) => {
    const section = rail.closest("section");
    const prev = $("[data-rail-prev]", section);
    const next = $("[data-rail-next]", section);
    const step = () => (rail.firstElementChild?.getBoundingClientRect().width || 300) + 18;
    const update = () => {
      prev && (prev.disabled = rail.scrollLeft <= 4);
      next && (next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4);
    };
    prev?.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" }));
    next?.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" }));
    rail.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  /* ---------- Newsletter (client-side check; server does the real work) ---------- */
  $$("[data-newsletter]").forEach((form) => {
    const msg = $("[data-newsletter-msg]", form);
    form.addEventListener("submit", (e) => {
      const email = form.email;
      if (!email.checkValidity()) {
        e.preventDefault();
        msg.textContent = "Please enter a valid email address.";
        email.focus();
        return;
      }
      // DEV: remove preventDefault below (or submit via fetch) once the route exists
      e.preventDefault();
      msg.textContent = "Thanks! You're subscribed.";
      form.reset();
    });
  });

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
