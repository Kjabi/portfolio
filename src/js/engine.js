import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import Lenis from "lenis";
import Swiper from "swiper";
import { FreeMode } from "swiper/modules";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

function initPreloader(onComplete) {
  const preloader = document.querySelector(".preloader");
  const fill = document.querySelector(".preloader-fill");
  if (!preloader || !fill) {
    onComplete?.();
    return;
  }

  if (prefersReducedMotion) {
    preloader.remove();
    onComplete?.();
    return;
  }

  const tl = gsap.timeline({
    onComplete: () => {
      preloader.remove();
      onComplete?.();
    },
  });

  tl.to(fill, {
    scaleX: 1,
    duration: 0.45,
    ease: "power3.inOut",
  }).to(preloader, {
    yPercent: -100,
    duration: 0.5,
    ease: "power4.inOut",
  });
}

function initHeroEntrance() {
  if (prefersReducedMotion) return;

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

  tl.from(".wm-char", {
    yPercent: 110,
    duration: 0.75,
    stagger: 0.04,
    ease: "power4.out",
  }).from(
    ".hero-portrait-stage",
    {
      y: 36,
      scale: 0.96,
      opacity: 0,
      duration: 0.8,
    },
    "-=0.5"
  );
}

function initRollLinks() {
  document.querySelectorAll("[data-roll]").forEach((el) => {
    if (el.querySelector(".roll-wrap")) return;
    const text = el.textContent.trim();
    const wrap = document.createElement("span");
    wrap.className = "roll-wrap";

    const top = document.createElement("span");
    top.className = "roll-top";
    top.textContent = text;

    const bottom = document.createElement("span");
    bottom.className = "roll-bottom";
    bottom.setAttribute("aria-hidden", "true");
    bottom.textContent = text;

    wrap.append(top, bottom);
    el.replaceChildren(wrap);
  });
}

function initMagnetic() {
  if (
    prefersReducedMotion ||
    !window.matchMedia("(hover: hover)").matches
  ) {
    return;
  }

  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) * 0.22;
      const y = (e.clientY - rect.top - rect.height / 2) * 0.22;
      gsap.to(el, { x, y, duration: 0.3, ease: "power2.out" });
    });

    el.addEventListener("mouseleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: "elastic.out(1, 0.5)" });
    });
  });
}

function initLenis() {
  if (prefersReducedMotion) return null;

  const lenis = new Lenis({
    duration: 0.7,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

function initMobileDrawer() {
  const toggle = document.querySelector(".mobile-toggle");
  const drawer = document.querySelector(".mobile-drawer");
  if (!toggle || !drawer) return;

  toggle.addEventListener("click", () => {
    const isOpen = drawer.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    drawer.setAttribute("aria-hidden", String(!isOpen));
  });
}

function closeMobileDrawer() {
  const toggle = document.querySelector(".mobile-toggle");
  const drawer = document.querySelector(".mobile-drawer");
  if (!toggle || !drawer) return;
  drawer.classList.remove("is-open");
  toggle.setAttribute("aria-expanded", "false");
  drawer.setAttribute("aria-hidden", "true");
}

function initAnchorScroll(lenis) {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();
      closeMobileDrawer();

      // Always scroll to y = 0 for #hero so pinned Hero ScrollTrigger resets cleanly
      if (href === "#hero") {
        if (lenis) {
          lenis.scrollTo(0, { duration: 0.9 });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      if (lenis) {
        lenis.scrollTo(target, { offset: 0 });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });
}

function initSidebarAndPortraitBlur() {
  const hero = document.querySelector(".hero");
  const heroImg = document.querySelector(".hero-profile-img");
  const sidebar = document.querySelector(".left-sidebar");
  const backdropImg = document.querySelector(".portrait-backdrop-img");
  if (!hero) return;

  if (!prefersReducedMotion) {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1025px)", () => {
      const heroNavLinks = gsap.utils.toArray(".hero-nav-row a");
      const [primaryBtn, secondaryBtn] = gsap.utils.toArray(".hero-cta-row .btn-yellow");

      const morphTl = gsap.timeline({
        defaults: { immediateRender: false },
        scrollTrigger: {
          trigger: hero,
          pin: true,
          scrub: 0.5,
          start: "top top",
          end: "+=140%",
          onUpdate: (self) => {
            document.body.classList.toggle("has-scrolled", self.progress > 0.55);
          },
        },
      });

      // PHASE 1 (0 -> 0.25): Immediate heavy Gaussian blur on cutout portrait;
      // wordmark, nav, headline, stats, traits, and buttons stay pinned briefly
      if (heroImg) {
        morphTl.fromTo(
          heroImg,
          { filter: "blur(0px)", opacity: 1, x: 0, y: 0, scale: 1 },
          { filter: "blur(68px)", opacity: 0.44, duration: 0.25, ease: "none" },
          0
        );
      }

      // PHASE 2 (0.25 -> 0.80): Diagonal Text Morph & Element Consolidation
      // 1. Logo shrinks diagonally up-left into sidebar top-left
      morphTl.fromTo(
        ".hero-wordmark",
        { scale: 1, x: 0, y: 0, opacity: 1 },
        {
          scale: 0.16,
          x: "-38vw",
          y: "-38vh",
          opacity: 0,
          duration: 0.5,
          ease: "power2.inOut",
        },
        0.25
      );

      // 2. Split horizontal nav cascades vertically and slides left into sidebar menu
      if (heroNavLinks.length) {
        morphTl.fromTo(
          heroNavLinks,
          { x: 0, y: 0, opacity: 1 },
          {
            x: "-34vw",
            y: (i) => i * 26 - 20,
            opacity: 0,
            stagger: 0.03,
            duration: 0.45,
            ease: "power2.in",
          },
          0.25
        );
        morphTl.fromTo(
          ".hero-nav-row .nav-sep",
          { opacity: 0.35 },
          { opacity: 0, duration: 0.2 },
          0.25
        );
      }

      // 3. Stats pull inward toward left sidebar
      morphTl.fromTo(
        ".hero-float-left",
        { x: 0, y: 0, scale: 1, opacity: 1 },
        {
          x: "-12vw",
          y: "8vh",
          scale: 0.72,
          opacity: 0,
          duration: 0.45,
          ease: "power2.inOut",
        },
        0.28
      );

      // 4. Secondary button slides behind primary & fades; primary shifts down-left toward sidebar bottom
      if (secondaryBtn) {
        morphTl.fromTo(
          secondaryBtn,
          { x: 0, opacity: 1 },
          { x: -70, opacity: 0, duration: 0.3, ease: "power2.in" },
          0.28
        );
      }
      if (primaryBtn) {
        morphTl.fromTo(
          primaryBtn,
          { x: 0, y: 0, scale: 1, opacity: 1 },
          {
            x: "-34vw",
            y: "34vh",
            scale: 0.85,
            opacity: 0,
            duration: 0.48,
            ease: "power2.inOut",
          },
          0.32
        );
      }

      // 5. Headline moves slightly upward and fades; traits list fades out completely
      morphTl.fromTo(
        ".hero-title",
        { y: 0, opacity: 1 },
        { y: -44, opacity: 0, duration: 0.4, ease: "power2.in" },
        0.25
      );
      morphTl.fromTo(
        ".hero-float-right, .hero-bottom-bar",
        { x: 0, opacity: 1 },
        { x: 24, opacity: 0, duration: 0.35, ease: "power2.in" },
        0.25
      );

      // 6. Blurred portrait scales slightly and drifts downward/center-right behind sidebar edge
      if (heroImg) {
        morphTl.to(
          heroImg,
          {
            x: "4vw",
            y: 115,
            scale: 1.12,
            opacity: 0.32,
            duration: 0.55,
            ease: "none",
          },
          0.25
        );
      }

      // PHASE 3 (0.62 -> 1.0): Lock fixed left sidebar in place
      if (sidebar) {
        morphTl.fromTo(
          sidebar,
          { x: -28, scale: 0.94, opacity: 0 },
          { x: 0, scale: 1, opacity: 1, duration: 0.35, ease: "power2.out" },
          0.62
        );
      }

      return () => morphTl.kill();
    });

    // Mobile Hero scroll blur & drift (<= 1024px)
    mm.add("(max-width: 1024px)", () => {
      const mobileTl = gsap.timeline({
        defaults: { immediateRender: false },
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "bottom top",
          scrub: 0.5,
          onUpdate: (self) => {
            document.body.classList.toggle("has-scrolled", self.progress > 0.35);
          },
        },
      });

      if (heroImg) {
        mobileTl.fromTo(
          heroImg,
          { filter: "blur(0px)", opacity: 1, y: 0, scale: 1 },
          { filter: "blur(48px)", opacity: 0.32, y: 80, scale: 1.06, ease: "none" },
          0
        );
      }

      mobileTl.fromTo(
        ".hero-wordmark, .hero-float-left, .hero-float-right, .hero-center-overlay",
        { opacity: 1, y: 0 },
        { opacity: 0, y: -24, ease: "none" },
        0.15
      );

      return () => mobileTl.kill();
    });

    // Continuous downward depth-of-field drift of blurred portrait shadow behind About & FAQ
    if (backdropImg) {
      gsap.fromTo(
        backdropImg,
        { y: -20 },
        {
          y: 170,
          ease: "none",
          scrollTrigger: {
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8,
          },
        }
      );
    }
  }

  const navLinks = document.querySelectorAll(".sidebar-nav-link");
  const sections = ["hero", "about", "work", "overview", "exploring", "highlights", "faq"];

  sections.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: "top 45%",
      end: "bottom 45%",
      onEnter: () => setActiveNav(navLinks, id),
      onEnterBack: () => setActiveNav(navLinks, id),
    });
  });
}

function setActiveNav(links, activeId) {
  links.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.section === activeId);
  });
}

function initJourneyPath() {
  const container = document.querySelector(".journey-stagger");
  const path = document.getElementById("journey-path");
  const dot = document.querySelector(".journey-dot");
  if (!container || !path || prefersReducedMotion) return;

  const length = path.getTotalLength();
  gsap.set(path, {
    strokeDasharray: length,
    strokeDashoffset: length,
  });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: container,
      start: "top 70%",
      end: "bottom 75%",
      scrub: 0.6,
    },
  });

  tl.to(path, {
    strokeDashoffset: 0,
    ease: "none",
  });

  if (dot) {
    tl.to(
      dot,
      {
        motionPath: {
          path,
          align: path,
          alignOrigin: [0.5, 0.5],
        },
        ease: "none",
      },
      0
    );
  }

  gsap.utils.toArray(".journey-anchor").forEach((anchor) => {
    gsap.from(anchor, {
      scale: 0,
      opacity: 0,
      transformOrigin: "center center",
      duration: 0.4,
      ease: "back.out(2)",
      scrollTrigger: {
        trigger: anchor,
        start: "top 82%",
        once: true,
      },
    });
  });
}

function initThemeSwitcher() {
  document.querySelectorAll('[data-theme="dark"]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: "top 55%",
      end: "bottom 45%",
      onEnter: () => document.body.classList.add("is-dark"),
      onLeave: () => document.body.classList.remove("is-dark"),
      onEnterBack: () => document.body.classList.add("is-dark"),
      onLeaveBack: () => document.body.classList.remove("is-dark"),
    });
  });
}

function initHorizontalScroll() {
  const section = document.querySelector(".work-section");
  const track = document.querySelector(".horizontal-track");
  if (!section || !track || prefersReducedMotion) return;

  const mm = gsap.matchMedia();
  mm.add("(min-width: 1025px)", () => {
    const getDistance = () =>
      Math.max(0, track.scrollWidth - (window.innerWidth - 320));

    const tween = gsap.to(track, {
      x: () => -getDistance(),
      ease: "none",
      scrollTrigger: {
        trigger: section,
        pin: true,
        scrub: 0.8,
        start: "top top",
        end: () => `+=${getDistance()}`,
        invalidateOnRefresh: true,
      },
    });

    return () => tween.kill();
  });
}

function initReveals() {
  if (prefersReducedMotion) return;

  gsap.utils.toArray("[data-reveal]").forEach((el) => {
    gsap.from(el, {
      y: 26,
      opacity: 0,
      duration: 0.7,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 86%",
        once: true,
      },
    });
  });

  gsap.utils.toArray(".journey-card").forEach((card, i) => {
    gsap.fromTo(
      card,
      {
        y: 38,
        opacity: 0,
        filter: "blur(16px)",
      },
      {
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        duration: 0.85,
        delay: (i % 2) * 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: card,
          start: "top 85%",
          once: true,
        },
      }
    );
  });
}

function initFaq() {
  document.querySelectorAll(".faq-item").forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    if (!trigger) return;
    trigger.addEventListener("click", () => {
      const isOpen = item.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(isOpen));
      setTimeout(() => ScrollTrigger.refresh(), 320);
    });
  });
}

let toastTimer = null;
function showToast(message) {
  const toast = document.querySelector(".toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function initClipboard() {
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast(`Copied ${value}`);
    });
  });
}

function initSkillPills() {
  document.querySelectorAll(".skills-strip span").forEach((pill) => {
    pill.addEventListener("click", () => {
      pill.classList.toggle("is-selected");
    });
  });
}

function initModals(lenis) {
  const projectModal = document.getElementById("project-modal");
  const connectModal = document.getElementById("connect-modal");

  const openModal = (modal) => {
    if (!modal) return;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    lenis?.stop();
  };

  const closeModal = (modal) => {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    lenis?.start();
  };

  // Work cards -> Project Detail Modal
  document.querySelectorAll(".work-card").forEach((card) => {
    const openProject = (e) => {
      if (e.target.closest(".work-arrow-btn")) return;
      if (!projectModal) return;

      document.getElementById("pm-year").textContent = card.dataset.projectYear || "";
      document.getElementById("pm-tags").textContent = card.dataset.projectTags || "";
      document.getElementById("pm-title").textContent = card.dataset.projectTitle || "";
      document.getElementById("pm-desc").textContent = card.dataset.projectDesc || "";
      document.getElementById("pm-stack").textContent = card.dataset.projectStack || "";

      const linkEl = document.getElementById("pm-link");
      const soonEl = document.getElementById("pm-soon");
      const url = card.dataset.projectUrl;
      let isValidHttp = false;
      if (url) {
        try {
          const parsed = new URL(url, window.location.origin);
          isValidHttp = parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          isValidHttp = false;
        }
      }

      if (isValidHttp) {
        linkEl.href = url;
        linkEl.hidden = false;
        soonEl.hidden = true;
      } else {
        linkEl.removeAttribute("href");
        linkEl.hidden = true;
        soonEl.hidden = false;
      }

      openModal(projectModal);
    };

    card.addEventListener("click", openProject);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProject(e);
      }
    });
  });

  // Let's Connect buttons -> Connect Modal
  document.querySelectorAll("[data-open-connect]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      closeMobileDrawer();
      openModal(connectModal);
    });
  });

  // Connect form submit -> pre-filled mailto + clipboard backup
  const form = document.getElementById("connect-form");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const message = String(data.get("message") || "").trim();

      const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
      const bodyText = `Name: ${name}\nEmail: ${email}\n\n${message}`;
      const body = encodeURIComponent(bodyText);

      try {
        await navigator.clipboard.writeText(bodyText);
      } catch {
        // Ignore clipboard denial
      }

      window.location.href = `mailto:abirudhu@gmail.com?subject=${subject}&body=${body}`;
      form.reset();
      closeModal(connectModal);
      showToast("Opening email client (message copied)!");
    });
  }

  // Close buttons & backdrop & Escape key
  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.querySelector(".modal-close")?.addEventListener("click", () => closeModal(overlay));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.is-open").forEach(closeModal);
    }
  });
}

function initWordmarkMask() {
  const showcaseChars = document.querySelectorAll(".showcase-wordmark .sm-char");
  const wordmark = document.querySelector(".showcase-wordmark");
  if (!showcaseChars.length) return;

  const images = [
    "./images/portrait.jpg",
    "./images/editorial.jpg",
    "./images/portrait-edited.jpg",
    "./images/hero-cutout.png",
  ];

  const hiddenClip = "polygon(0% 0%, 0% 0%, -25% 100%, -25% 100%)";
  const shownClip = "polygon(0% 0%, 125% 0%, 100% 100%, -25% 100%)";

  const layers = [];

  showcaseChars.forEach((ch, idx) => {
    const glyph = ch.dataset.char || ch.textContent.trim();
    const maskLayer = document.createElement("span");
    maskLayer.className = "sm-mask-layer";
    maskLayer.setAttribute("aria-hidden", "true");
    maskLayer.textContent = glyph;

    let imgIdx = idx % images.length;
    maskLayer.style.backgroundImage = `url("${images[imgIdx]}")`;
    ch.appendChild(maskLayer);
    layers.push(maskLayer);

    ch.addEventListener("mouseenter", () => {
      imgIdx = (imgIdx + 1) % images.length;
      maskLayer.style.backgroundImage = `url("${images[imgIdx]}")`;
      gsap.killTweensOf(maskLayer);
      gsap.fromTo(
        maskLayer,
        { clipPath: hiddenClip },
        { clipPath: shownClip, duration: 0.48, ease: "power3.out" }
      );
    });

    ch.addEventListener("mouseleave", () => {
      gsap.killTweensOf(maskLayer);
      gsap.to(maskLayer, {
        clipPath: hiddenClip,
        duration: 0.42,
        ease: "power2.out",
      });
    });

    // Touch / tap support for mobile devices
    ch.addEventListener("click", () => {
      const isActive = ch.classList.toggle("is-tapped");
      gsap.killTweensOf(maskLayer);
      if (isActive) {
        imgIdx = (imgIdx + 1) % images.length;
        maskLayer.style.backgroundImage = `url("${images[imgIdx]}")`;
        gsap.fromTo(
          maskLayer,
          { clipPath: hiddenClip },
          { clipPath: shownClip, duration: 0.48, ease: "power3.out" }
        );
      } else {
        gsap.to(maskLayer, {
          clipPath: hiddenClip,
          duration: 0.42,
          ease: "power2.out",
        });
      }
    });
  });

  if (wordmark) {
    wordmark.addEventListener("mouseleave", () => {
      layers.forEach((layer) => {
        gsap.killTweensOf(layer);
        gsap.to(layer, {
          clipPath: hiddenClip,
          duration: 0.4,
          ease: "power2.out",
        });
      });
    });
  }
}

function initStatementHighlight() {
  const container = document.querySelector(".statement-copy");
  const segs = gsap.utils.toArray(".stmt-seg");
  if (!container || !segs.length || prefersReducedMotion) return;

  gsap.to(segs, {
    opacity: 1,
    stagger: 0.15,
    ease: "none",
    scrollTrigger: {
      trigger: container,
      start: "top 80%",
      end: "bottom 48%",
      scrub: 0.4,
    },
  });
}

function initHighlightsCarousel() {
  const swiperEl = document.querySelector(".highlights-swiper");
  const cursor = document.querySelector(".drag-cursor");
  const segs = document.querySelectorAll(".swiper-progress-segs .seg");
  if (!swiperEl) return;

  const updateSegs = (progress) => {
    if (!segs.length) return;
    const clamped = Math.max(0, Math.min(0.999, progress));
    const idx = Math.floor(clamped * segs.length);
    segs.forEach((seg, i) => seg.classList.toggle("is-active", i === idx));
  };

  new Swiper(swiperEl, {
    modules: [FreeMode],
    slidesPerView: "auto",
    spaceBetween: 20,
    freeMode: {
      enabled: true,
      momentumRatio: 0.85,
      momentumVelocityRatio: 0.9,
    },
    grabCursor: true,
    on: {
      progress: (swiper, progress) => updateSegs(progress),
      slideChange: (swiper) => {
        if (!segs.length) return;
        const idx = Math.min(segs.length - 1, swiper.activeIndex);
        segs.forEach((seg, i) => seg.classList.toggle("is-active", i === idx));
      },
    },
  });

  if (!cursor || !window.matchMedia("(hover: hover)").matches) return;

  swiperEl.addEventListener("mouseenter", () => cursor.classList.add("is-visible"));
  swiperEl.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"));
  swiperEl.addEventListener("mousemove", (e) => {
    gsap.to(cursor, {
      x: e.clientX,
      y: e.clientY,
      duration: 0.14,
      ease: "power2.out",
    });
  });
}

function initInlineBadges() {
  const wraps = document.querySelectorAll(".inline-badge-wrap");
  if (!wraps.length) return;

  wraps.forEach((wrap) => {
    wrap.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains("is-open");
      wraps.forEach((w) => w.classList.remove("is-open"));
      if (willOpen) wrap.classList.add("is-open");
    });
  });

  document.addEventListener("click", () => {
    wraps.forEach((w) => w.classList.remove("is-open"));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initRollLinks();
  initPreloader(() => {
    const lenis = initLenis();
    initHeroEntrance();
    initWordmarkMask();
    initMagnetic();
    initInlineBadges();
    initMobileDrawer();
    initAnchorScroll(lenis);
    initSidebarAndPortraitBlur();
    initJourneyPath();
    initThemeSwitcher();
    initHorizontalScroll();
    initStatementHighlight();
    initHighlightsCarousel();
    initReveals();
    initFaq();
    initClipboard();
    initSkillPills();
    initModals(lenis);
    ScrollTrigger.refresh();
  });
});

window.addEventListener("load", () => {
  ScrollTrigger.refresh();
});
