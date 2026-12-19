/* ==========================================================================
   th!nkMCQ — Option B motion & "think" interactions (GSAP 3 + ScrollTrigger)
   - Headline words rise in, panel/doctor/bubble enter in sequence
   - The thought bubble "types" the questions candidates ask, then picks an
     answer from A–D (an MCQ nod), and moves on to the next question
   - Hover or focus an exam chip and the doctor thinks about that exam
   - Gentle idle motion + pointer parallax for depth
   - Soft scroll reveals for the rest of the page
   Everything is skipped for prefers-reduced-motion; the page works without JS.
   ========================================================================== */
(() => {
  "use strict";
  const root = document.documentElement;
  const hero = document.querySelector("[data-hero-b]");
  if (!hero) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Split the headline into words (keeps it one accessible string) ---------- */
  const title = $("[data-split]", hero);
  if (title && !title.dataset.splitDone) {
    const words = title.textContent.trim().split(/\s+/);
    title.setAttribute("aria-label", title.textContent.trim());
    title.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span class="wi">${w}</span></span>`).join(" ");
    title.dataset.splitDone = "1";
  }

  const bubble = $("[data-thought]", hero);
  const textEl = $("[data-thought-text]", hero);
  const opts = $$("[data-thought-opts] span", hero);
  const doctor = $("[data-doctor]", hero);
  const chips = $$(".exam-chip", hero);
  let questions = [];
  try { questions = JSON.parse($("#think-questions").textContent); } catch (e) { questions = [textEl.textContent]; }

  /* ---------- No GSAP or reduced motion: static but still interactive ---------- */
  if (reduce || !window.gsap) {
    root.classList.remove("b-anim");
    chips.forEach((chip) => {
      const show = () => { textEl.textContent = chip.dataset.think; chips.forEach((c) => c.classList.toggle("is-thinking", c === chip)); };
      chip.addEventListener("pointerenter", show);
      chip.addEventListener("focus", show);
    });
    return;
  }

  const gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  /* ---------- Entrance timeline ---------- */
  const words = $$(".wi", title);
  const reveals = $$("[data-reveal]", hero);
  const dots = $$(".thought__dot", bubble);
  const panel = $(".hero-b__panel", hero);

  gsap.set(words, { y: 0, yPercent: 110 });
  gsap.set([reveals, chips], { autoAlpha: 0, y: 16 });
  gsap.set(bubble, { autoAlpha: 0, scale: 0.6, y: 20 });
  gsap.set(dots, { autoAlpha: 0, scale: 0 });
  gsap.set(doctor, { autoAlpha: 0, y: 60 });
  if (panel && getComputedStyle(panel).display !== "none") gsap.set(panel, { xPercent: 100 });
  root.classList.remove("b-anim");

  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  if (panel && getComputedStyle(panel).display !== "none") intro.to(panel, { xPercent: 0, duration: 0.9, ease: "power4.inOut" }, 0);
  intro
    .to(words, { yPercent: 0, duration: 0.9, stagger: 0.045 }, 0.15)
    .to(reveals, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.55)
    .to(chips, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06 }, 0.75)
    .to(doctor, { autoAlpha: 1, y: 0, duration: 1.1 }, 0.4)
    .to(dots.slice().reverse(), { autoAlpha: 1, scale: 1, duration: 0.35, stagger: 0.12, ease: "back.out(3)" }, 1.1)
    .to(bubble, { autoAlpha: 1, scale: 1, y: 0, duration: 0.7, ease: "back.out(1.6)" }, 1.35)
    .add(() => startThinking(), 1.9);

  /* ---------- Idle motion ---------- */
  gsap.to(doctor, { y: -6, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.6 });
  gsap.to(bubble, { y: "-=8", duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.2 });
  gsap.to(dots, { scale: 1.25, duration: 0.6, ease: "sine.inOut", stagger: { each: 0.2, repeat: -1, yoyo: true }, delay: 2 });
  $$("[data-twinkle]").forEach((el, i) => {
    gsap.to(el, { rotate: 18, scale: 1.18, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.5 });
  });

  /* ---------- The thinking loop: type → pick an option → next ---------- */
  let qIndex = 0;
  let loop = null;
  const caret = (on) => textEl.classList.toggle("is-typing", on);

  const typeTo = (str, speed = 0.028) => {
    const tl = gsap.timeline();
    const state = { n: 0 };
    tl.call(() => { caret(true); textEl.textContent = ""; })
      .to(state, {
        n: str.length,
        duration: Math.max(0.6, str.length * speed),
        ease: "none",
        onUpdate: () => { textEl.textContent = str.slice(0, Math.round(state.n)); },
      })
      .call(() => caret(false));
    return tl;
  };

  const optionsIn = () => gsap.timeline()
    .fromTo(opts, { autoAlpha: 0, y: 6, scale: 0.6 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, stagger: 0.07, ease: "back.out(2.5)" })
    .call(() => {
      // walk across A–D like a candidate weighing options, then settle on one
      const pick = Math.floor(Math.random() * opts.length);
      const walk = gsap.timeline();
      opts.forEach((o, i) => walk.call(() => opts.forEach((x, k) => x.classList.toggle("is-picked", k === i)), null, i * 0.18));
      walk.call(() => opts.forEach((x, k) => x.classList.toggle("is-picked", k === pick)), null, opts.length * 0.18 + 0.1);
    });

  const optionsOut = () => gsap.to(opts, { autoAlpha: 0, scale: 0.6, duration: 0.2, stagger: 0.03, onComplete: () => opts.forEach((o) => o.classList.remove("is-picked")) });

  function startThinking() {
    if (loop) loop.kill();
    loop = gsap.timeline({ repeat: -1 });
    questions.forEach((q, i) => {
      loop.add(optionsOut())
        .add(typeTo(q))
        .add(optionsIn(), "+=0.2")
        .to({}, { duration: 3.2 })
        .call(() => { qIndex = (i + 1) % questions.length; });
    });
  }

  /* ---------- Chips: the doctor thinks about the exam you point at ---------- */
  let resumeTimer;
  const thinkAbout = (chip) => {
    clearTimeout(resumeTimer);
    if (loop) loop.pause();
    chips.forEach((c) => c.classList.toggle("is-thinking", c === chip));
    gsap.killTweensOf(opts);
    gsap.timeline()
      .add(optionsOut())
      .add(typeTo(chip.dataset.think, 0.018))
      .add(optionsIn(), "+=0.1");
    gsap.fromTo(bubble, { scale: 0.96 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
  };
  const letGo = () => {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      chips.forEach((c) => c.classList.remove("is-thinking"));
      if (loop) loop.restart();
    }, 2200);
  };
  chips.forEach((chip) => {
    chip.addEventListener("pointerenter", () => thinkAbout(chip));
    chip.addEventListener("focus", () => thinkAbout(chip));
    chip.addEventListener("pointerleave", letGo);
    chip.addEventListener("blur", letGo);
  });

  /* ---------- Pointer parallax (mouse only, wide screens) ---------- */
  if (window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) {
    const dx = gsap.quickTo(doctor, "x", { duration: 0.8, ease: "power3.out" });
    const bx = gsap.quickTo(bubble, "x", { duration: 0.8, ease: "power3.out" });
    const br = gsap.quickTo(bubble, "rotation", { duration: 0.8, ease: "power3.out" });
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      dx(nx * -14);
      bx(nx * 26);
      br(nx * 2);
    });
    hero.addEventListener("pointerleave", () => { dx(0); bx(0); br(0); });
  }

  /* Pause everything while the hero is off screen (saves battery) */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      const tweens = gsap.getTweensOf([doctor, bubble, dots]);
      tweens.forEach((t) => (entry.isIntersecting ? t.resume() : t.pause()));
      if (loop) entry.isIntersecting ? loop.resume() : loop.pause();
    }).observe(hero);
  }

  /* ---------- Scroll reveals for the rest of the page ---------- */
  if (window.ScrollTrigger) {
    const ST = window.ScrollTrigger;
    const reveal = (selector, opts = {}) => {
      const els = $$(selector);
      if (!els.length) return;
      gsap.set(els, { autoAlpha: 0, y: 24 });
      ST.batch(els, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, overwrite: true, ...opts }),
      });
    };
    reveal(".logo-wall li", { stagger: 0.04 });
    reveal("main > section:not(.hero-b) .section-head");
    reveal(".split__copy, .split__media");
    reveal(".feature-row");
    reveal(".tile");
    reveal(".exam-card");
    reveal(".blog-card");
    reveal(".service-block");
    // Package grids live in tabs; refresh positions when a tab or "show all" changes layout
    document.addEventListener("click", (e) => { if (e.target.closest("[role=tab], [data-show-all]")) requestAnimationFrame(() => ST.refresh()); });
  }
})();
