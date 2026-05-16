/**
 * PORTFOLIO — main.js
 * Handles: Scroll reveal, Nav behavior, Audio player, Mobile menu
 */

// ============================================================
// UTILITY HELPERS
// ============================================================

/**
 * Select a single DOM element
 * @param {string} selector
 * @param {Element} [parent=document]
 */
const $ = (selector, parent = document) => parent.querySelector(selector);

/**
 * Select all matching DOM elements as an array
 * @param {string} selector
 */
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

/**
 * Format seconds into mm:ss string
 * @param {number} secs
 */
function formatTime(secs) {
  if (isNaN(secs)) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}


// ============================================================
// INTERSECTION OBSERVER — SCROLL REVEAL
// Animates elements with .reveal class when they enter the viewport
// ============================================================

function initScrollReveal() {
  const revealEls = $$('.reveal');
  if (!revealEls.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Unobserve after reveal so the animation only fires once
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,          // Trigger when 12% of element is visible
      rootMargin: '0px 0px -40px 0px'  // Slight bottom offset for natural feel
    }
  );

  revealEls.forEach((el) => observer.observe(el));
}


// ============================================================
// NAVIGATION — Sticky scroll + mobile toggle
// ============================================================

function initNav() {
  const nav        = $('#nav');
  const menuBtn    = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  const mobileLinks = $$('.mobile-link');

  if (!nav) return;

  // --- Sticky border on scroll ---
  const handleScroll = () => {
    if (window.scrollY > 20) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // Run once on load

  // --- Mobile menu toggle ---
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen);

      // Animate hamburger → X
      const spans = $$('span', menuBtn);
      if (isOpen) {
        spans[0].style.transform = 'translateY(7px) rotate(45deg)';
        spans[1].style.opacity   = '0';
        spans[2].style.transform = 'translateY(-7px) rotate(-45deg)';
      } else {
        spans.forEach(s => {
          s.style.transform = '';
          s.style.opacity   = '';
        });
      }
    });

    // Close menu when a link is clicked
    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        $$('span', menuBtn).forEach(s => {
          s.style.transform = '';
          s.style.opacity   = '';
        });
      });
    });
  }
}


// ============================================================
// AUDIO PLAYER — Custom controls for the podcast embed
// Wraps the native <audio> element with a styled UI
// ============================================================

function initAudioPlayer() {
  const audio       = $('#podcastAudio');
  const playBtn     = $('#playBtn');
  const rewindBtn   = $('#rewindBtn');
  const forwardBtn  = $('#forwardBtn');
  const progressBar = $('.audio-progress__bar');
  const fill        = $('#progressFill');
  const currentEl   = $('#currentTime');
  const durationEl  = $('#duration');

  if (!audio || !playBtn) return;

  // --- Play / Pause ---
  playBtn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play().catch(() => {
        // Autoplay blocked — user must interact; silently fail
        console.info('Podcast audio: autoplay blocked. Waiting for user gesture.');
      });
    } else {
      audio.pause();
    }
  });

  audio.addEventListener('play',  () => playBtn.classList.add('playing'));
  audio.addEventListener('pause', () => playBtn.classList.remove('playing'));
  audio.addEventListener('ended', () => playBtn.classList.remove('playing'));

  // --- Skip controls ---
  rewindBtn.addEventListener('click',  () => { audio.currentTime = Math.max(0, audio.currentTime - 15); });
  forwardBtn.addEventListener('click', () => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15); });

  // --- Progress updates ---
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    fill.style.width  = `${pct}%`;
    currentEl.textContent = formatTime(audio.currentTime);
  });

  audio.addEventListener('loadedmetadata', () => {
    durationEl.textContent = formatTime(audio.duration);
  });

  // --- Click on progress bar to seek ---
  if (progressBar) {
    progressBar.addEventListener('click', (e) => {
      if (!audio.duration) return;
      const rect = progressBar.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / rect.width;
      audio.currentTime = ratio * audio.duration;
    });
  }
}


// ============================================================
// SMOOTH SCROLL — Anchors with offset for fixed nav
// ============================================================

function initSmoothScroll() {
  const NAV_HEIGHT = 64;

  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;

      const target = $(targetId);
      if (!target) return;

      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - NAV_HEIGHT;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}


// ============================================================
// PROJECT CARD HOVER — Subtle lift on project articles
// ============================================================

function initProjectHover() {
  $$('.project').forEach((proj) => {
    proj.addEventListener('mousemove', (e) => {
      const rect = proj.getBoundingClientRect();
      // Compute normalized offset from center (-1 to 1)
      const x = ((e.clientX - rect.left) / rect.width  - 0.5) * 4;
      const y = ((e.clientY - rect.top)  / rect.height - 0.5) * 4;
      proj.style.transform = `perspective(1000px) rotateX(${-y * 0.3}deg) rotateY(${x * 0.3}deg)`;
    });

    proj.addEventListener('mouseleave', () => {
      proj.style.transform = '';
    });
  });
}


// ============================================================
// ACTIVE NAV LINK — Highlight link based on scroll position
// ============================================================

function initActiveNav() {
  const sections  = $$('section[id]');
  const navLinks  = $$('.nav__links a');
  const NAV_HEIGHT = 80;

  if (!sections.length || !navLinks.length) return;

  const onScroll = () => {
    let current = '';

    sections.forEach((section) => {
      const sTop = section.offsetTop - NAV_HEIGHT - 60;
      if (window.scrollY >= sTop) current = section.id;
    });

    navLinks.forEach((link) => {
      link.style.color = link.getAttribute('href') === `#${current}`
        ? 'var(--accent)'
        : '';
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}


// ============================================================
// CURSOR FOLLOWER — Subtle large dot that follows mouse
// (Disabled on touch devices)
// ============================================================

function initCursor() {
  if (window.matchMedia('(hover: none)').matches) return; // Skip on touch

  const cursor = document.createElement('div');
  cursor.style.cssText = `
    position: fixed;
    width: 10px;
    height: 10px;
    background: var(--accent);
    border-radius: 50%;
    pointer-events: none;
    z-index: 9999;
    transform: translate(-50%, -50%);
    transition: transform 0.15s ease, opacity 0.3s;
    opacity: 0;
  `;
  document.body.appendChild(cursor);

  document.addEventListener('mousemove', (e) => {
    cursor.style.opacity = '1';
    cursor.style.left = `${e.clientX}px`;
    cursor.style.top  = `${e.clientY}px`;
  });

  document.addEventListener('mouseleave', () => {
    cursor.style.opacity = '0';
  });

  // Scale up on interactive elements
  $$('a, button, .cta-btn, .pill, .stat, .poster-frame').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      cursor.style.transform = 'translate(-50%, -50%) scale(4)';
      cursor.style.opacity = '0.25';
    });
    el.addEventListener('mouseleave', () => {
      cursor.style.transform = 'translate(-50%, -50%) scale(1)';
      cursor.style.opacity = '1';
    });
  });
}


// ============================================================
// PAGE LOAD ANIMATION — Hero entrance
// ============================================================

function initHeroEntrance() {
  const hero = $('.hero');
  if (!hero) return;

  // Make visible after a tiny delay so CSS has time to paint
  setTimeout(() => {
    $$('.hero .reveal').forEach((el, i) => {
      setTimeout(() => {
        el.classList.add('is-visible');
      }, i * 120);
    });
  }, 100);
}


// ============================================================
// MAIN INIT — Run everything on DOMContentLoaded
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initNav();
  initAudioPlayer();
  initSmoothScroll();
  initProjectHover();
  initActiveNav();
  initCursor();
  initHeroEntrance();

  // Log build info to console for debugging
  console.log('%c✦ Portfolio loaded', 'color:#2457FF;font-family:monospace;font-size:14px;font-weight:bold;');
});
