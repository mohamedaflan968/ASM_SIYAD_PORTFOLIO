/* ==========================================================================
   Mohamed Siyad | Quantity Surveyor & Estimator - Main Script
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  /* ---------- AOS init ---------- */
  if (window.AOS) {
    AOS.init({
      duration: 700,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60,
    });
  }

  /* ---------- Sticky navbar ---------- */
  const navbar = $('#mainNav');
  function onScrollNavbar() {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScrollNavbar, { passive: true });
  onScrollNavbar();

  /* ---------- Scroll progress bar ---------- */
  const progressBar = $('#scrollProgress');
  function onScrollProgress() {
    if (!progressBar) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progressBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', onScrollProgress, { passive: true });

  /* ---------- Back to top ---------- */
  const backToTop = $('#backToTop');
  function onScrollBackToTop() {
    if (backToTop) backToTop.classList.toggle('show', window.scrollY > 500);
  }
  window.addEventListener('scroll', onScrollBackToTop, { passive: true });
  onScrollBackToTop();
  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Active nav link (scrollspy) ---------- */
  const sections = $$('section[id], header[id]');
  const navLinks = $$('#mainNav .nav-link');
  const spyNav = new Map();

  navLinks.forEach(function (link) {
    const href = link.getAttribute('href');
    if (href && href.startsWith('#')) spyNav.set(href.slice(1), link);
  });

  function updateActiveLink() {
    const pos = window.scrollY + 120;
    let currentId = '';
    sections.forEach(function (sec) {
      if (sec.offsetTop <= pos) currentId = sec.id;
    });
    navLinks.forEach(function (link) { link.classList.remove('active'); });
    if (currentId && spyNav.has(currentId)) spyNav.get(currentId).classList.add('active');
  }
  window.addEventListener('scroll', updateActiveLink, { passive: true });
  updateActiveLink();

  /* ---------- Close mobile menu on link click ---------- */
  const collapseEl = $('#navMenu');
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      if (collapseEl && collapseEl.classList.contains('show')) {
        bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
      }
    });
  });

  /* ---------- Animated counters ---------- */
  function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10) || 0;
    const duration = 1800;
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }
    requestAnimationFrame(step);
  }

  /* ---------- Skill bars animation ---------- */
  function animateSkills() {
    $$('.skill-bar').forEach(function (bar) {
      if (!bar.dataset.done) {
        bar.style.width = bar.dataset.width + '%';
        bar.dataset.done = 'true';
      }
    });
  }

  /* ---------- IntersectionObserver: counters + skill bars ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        $$('.counter', entry.target).forEach(animateCounter);
        animateSkills();
        io.unobserve(entry.target);
      });
    }, { threshold: 0.3 });
    const statTarget = $('#about .stats-row');
    const skillTarget = $('#skills');
    if (statTarget) io.observe(statTarget);
    if (skillTarget) io.observe(skillTarget);
  } else {
    $$('.counter').forEach(animateCounter);
    animateSkills();
  }

  /* ---------- Gallery filtering ---------- */
  const filterBtns = $$('#galleryFilters .filter-btn');
  const galleryItems = $$('#galleryGrid .gallery-item');

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      const filter = btn.dataset.filter;

      galleryItems.forEach(function (item) {
        const match = filter === 'all' || item.dataset.category === filter;
        item.classList.toggle('hide', !match);
      });
      if (window.AOS) AOS.refresh();
    });
  });

  /* ---------- Gallery lightbox ---------- */
  const lightboxImg = $('#lightboxImg');
  $$('.gallery-thumb').forEach(function (thumb) {
    thumb.addEventListener('click', function () {
      const img = thumb.querySelector('img');
      if (lightboxImg && img) {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt || 'Gallery image';
      }
    });
  });

  /* ---------- Contact form validation + mailto ---------- */
  const form = $('#contactForm');
  if (form) {
    const alertBox = $('#formAlert');
    const nameField = $('#cfName');
    const emailField = $('#cfEmail');
    const subjectField = $('#cfSubject');
    const messageField = $('#cfMessage');

    function isValidEmail(value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    }

    function validate() {
      let ok = true;
      [nameField, emailField, subjectField, messageField].forEach(function (field) {
        if (!field) return;
        const empty = field.value.trim() === '';
        const badEmail = field === emailField && !isValidEmail(field.value.trim());
        const invalid = empty || badEmail;
        field.classList.toggle('is-invalid', invalid);
        if (invalid) ok = false;
      });
      return ok;
    }

    [nameField, emailField, subjectField, messageField].forEach(function (field) {
      if (field) {
        field.addEventListener('input', function () { field.classList.remove('is-invalid'); });
      }
    });

    function showAlert(type, msg) {
      if (!alertBox) return;
      alertBox.className = 'form-alert show ' + type;
      alertBox.textContent = msg;
      alertBox.setAttribute('role', 'alert');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) {
        showAlert('error', 'Please fill in all fields with valid information.');
        return;
      }
      const subject = encodeURIComponent(subjectField.value.trim());
      const body = encodeURIComponent(
        'Name: ' + nameField.value.trim() +
        '\nEmail: ' + emailField.value.trim() +
        '\n\n' + messageField.value.trim()
      );
      const mailto = 'mailto:mohammedsiyad3595@gmail.com?subject=' + subject + '&body=' + body;
      window.location.href = mailto;
      showAlert('success', 'Opening your email app... Your message draft is ready to send.');
      form.reset();
    });
  }

  /* ---------- Current year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();

// Disable right click
document.addEventListener("contextmenu", function(e){
    e.preventDefault();
});

// Disable developer shortcuts
document.addEventListener("keydown", function(e){

    // F12
    if(e.key === "F12"){
        e.preventDefault();
    }

    // Ctrl + Shift + I (Inspect)
    if(e.ctrlKey && e.shiftKey && e.key === "I"){
        e.preventDefault();
    }

    // Ctrl + Shift + J (Console)
    if(e.ctrlKey && e.shiftKey && e.key === "J"){
        e.preventDefault();
    }

    // Ctrl + U (View Source)
    if(e.ctrlKey && e.key === "u"){
        e.preventDefault();
    }

});
