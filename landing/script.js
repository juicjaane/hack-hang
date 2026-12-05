const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const nav = document.getElementById('nav');
const syncNav = () => nav.classList.toggle('scrolled', window.scrollY > 8);
syncNav();
window.addEventListener('scroll', syncNav, { passive: true });

const revealEls = Array.from(document.querySelectorAll('.reveal'));

revealEls.forEach((el) => {
  const siblings = Array.from(el.parentElement.querySelectorAll(':scope > .reveal'));
  const order = Math.min(siblings.indexOf(el), 4);
  el.style.setProperty('--d', `${order * 60}ms`);
});

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('in'));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  revealEls.forEach((el) => revealObserver.observe(el));
}

const counters = Array.from(document.querySelectorAll('[data-count]'));

const animateCounter = (el) => {
  const target = parseFloat(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);

  if (reduceMotion) {
    el.textContent = target.toFixed(decimals);
    return;
  }

  const duration = 1000;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = (target * eased).toFixed(decimals);
    if (progress < 1) requestAnimationFrame(tick);
  };

  el.textContent = (0).toFixed(decimals);
  requestAnimationFrame(tick);
};

if (counters.length) {
  if (reduceMotion || !('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
  } else {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    counters.forEach((el) => counterObserver.observe(el));
  }
}

const faqItems = Array.from(document.querySelectorAll('.faq-item'));
faqItems.forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    faqItems.forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
