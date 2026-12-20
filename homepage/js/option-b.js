/* ==========================================================================
   th!nkMCQ — Option B motion & "think" interactions (GSAP 3 + ScrollTrigger)
   - Headline words rise in, panel/doctor/bubble enter in sequence
   - Two people (Figma img 1 / img 2) cross-fade every 6s; the bubble glides to
     each person's position and its question cross-fades
   - Hover or focus an exam chip and the bubble asks about that exam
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
  const wrap = $(".thought-wrap", hero);
  const tail = $("[data-thought-tail]", hero);
  const stage = $("[data-stage]", hero);
  const slides = $$("[data-slide]", hero);
  const chips = $$(".exam-chip", hero);
  let textA = $("[data-thought-text]", hero);       // the visible line
  let textB = $("[data-thought-text-alt]", hero);   // the line waiting to fade in
  let current = 0;

  /* ---------- No GSAP or reduced motion: static first slide, chips still swap the question ---------- */
  if (reduce || !window.gsap) {
    root.classList.remove("b-anim");
    chips.forEach((chip) => {
      const show = () => { textA.textContent = chip.dataset.think; chips.forEach((c) => c.classList.toggle("is-thinking", c === chip)); };
      chip.addEventListener("pointerenter", show);
      chip.addEventListener("focus", show);
      chip.addEventListener("pointerleave", () => { textA.textContent = slides[0].dataset.question; chip.classList.remove("is-thinking"); });
    });
    return;
  }

  const gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  const desktop = window.matchMedia("(min-width: 1024px)");

  /* ---------- Cross-fade the bubble text (two stacked lines swap roles) ---------- */
  const crossfadeText = (str) => {
    if (textA.textContent === str) return;
    textB.textContent = str;
    gsap.killTweensOf([textA, textB]);
    gsap.fromTo(textB, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" });
    gsap.to(textA, { autoAlpha: 0, y: -6, duration: 0.4, ease: "power2.in" });
    textA.removeAttribute("aria-hidden");
    [textA, textB] = [textB, textA];
  };
  gsap.set(textB, { autoAlpha: 0 });
  // Seed the bubble offset inline: tweening an undefined custom property starts from 0 and makes the bubble jump
  gsap.set(wrap, { "--bubble-x": slides[0].dataset.bubbleX });

  /* ---------- Entrance timeline ---------- */
  const words = $$(".wi", title);
  const reveals = $$("[data-reveal]", hero);
  const panel = $(".hero-b__panel", hero);
  const first = slides[0];

  gsap.set(words, { y: 0, yPercent: 110 });
  gsap.set([reveals, chips], { autoAlpha: 0, y: 16 });
  gsap.set(bubble, { autoAlpha: 0, scale: 0.6, y: 20 });
  gsap.set(tail, { scale: 0, transformOrigin: "50% 50%" });
  gsap.set(slides, { autoAlpha: 0 });
  gsap.set(first, { y: 60 });
  slides.forEach((s) => s.classList.remove("is-active"));   // GSAP owns visibility from here
  const panelOn = panel && getComputedStyle(panel).display !== "none";
  if (panelOn) gsap.set(panel, { xPercent: 100 });
  root.classList.remove("b-anim");

  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  if (panelOn) intro.to(panel, { xPercent: 0, duration: 0.9, ease: "power4.inOut" }, 0);
  intro
    .to(words, { yPercent: 0, duration: 0.9, stagger: 0.045 }, 0.15)
    .to(reveals, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.55)
    .to(chips, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06 }, 0.75)
    .to(first, { autoAlpha: 1, y: 0, duration: 1.1 }, 0.4)
    .to(bubble, { autoAlpha: 1, scale: 1, y: 0, duration: 0.7, ease: "back.out(1.6)" }, 1.2)
    .to(tail, { scale: 1, duration: 0.4, ease: "back.out(3)" }, 1.6)
    .add(() => startCycle(), 1.9);

  /* ---------- Idle motion ---------- */
  gsap.to(bubble, { y: "-=8", duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.2 });
  gsap.to(tail, { scale: 1.2, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.2 });
  $$("[data-twinkle]").forEach((el, i) => {
    gsap.to(el, { rotate: 18, scale: 1.18, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.5 });
  });

  /* ---------- Slides: cross-fade people, move the bubble to each person's Figma position, swap the question ---------- */
  const goTo = (i) => {
    if (i === current) return;
    const from = slides[current], to = slides[i];
    gsap.to(from, { autoAlpha: 0, duration: 0.9, ease: "power2.inOut" });
    gsap.fromTo(to, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power2.inOut" });
    if (desktop.matches) gsap.to(wrap, { "--bubble-x": to.dataset.bubbleX, duration: 0.9, ease: "power2.inOut" });
    crossfadeText(to.dataset.question);
    hero.dataset.active = String(i);   // CSS moves the bubble to this person's head on small screens
    current = i;
  };
  let cycle = null;
  const startCycle = () => {
    if (cycle) cycle.kill();
    cycle = gsap.delayedCall(6, function next() {
      goTo((current + 1) % slides.length);
      cycle = gsap.delayedCall(6, next);
    });
  };
  const stopCycle = () => { if (cycle) cycle.kill(); cycle = null; };
  desktop.addEventListener("change", () => gsap.set(wrap, { "--bubble-x": slides[current].dataset.bubbleX }));

  /* ---------- Chips: the person thinks about the exam you point at ---------- */
  let resumeTimer;
  const thinkAbout = (chip) => {
    clearTimeout(resumeTimer);
    stopCycle();
    chips.forEach((c) => c.classList.toggle("is-thinking", c === chip));
    crossfadeText(chip.dataset.think);
    gsap.fromTo(bubble, { scale: 0.97 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
  };
  const letGo = () => {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      chips.forEach((c) => c.classList.remove("is-thinking"));
      crossfadeText(slides[current].dataset.question);
      startCycle();
    }, 1800);
  };
  chips.forEach((chip) => {
    chip.addEventListener("pointerenter", () => thinkAbout(chip));
    chip.addEventListener("focus", () => thinkAbout(chip));
    chip.addEventListener("pointerleave", letGo);
    chip.addEventListener("blur", letGo);
  });

  /* ---------- Pointer parallax (mouse only, wide screens) ---------- */
  if (window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) {
    const px = gsap.quickTo(stage.querySelectorAll("[data-slide] img"), "x", { duration: 0.8, ease: "power3.out" });
    const bx = gsap.quickTo(bubble, "x", { duration: 0.8, ease: "power3.out" });
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      px(nx * -12);
      bx(nx * 20);
    });
    hero.addEventListener("pointerleave", () => { px(0); bx(0); });
  }

  /* Pause the slideshow while the hero is off screen */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      gsap.getTweensOf([bubble, tail]).forEach((t) => (entry.isIntersecting ? t.resume() : t.pause()));
      if (entry.isIntersecting) { if (!cycle && intro.progress() === 1) startCycle(); } else stopCycle();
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
