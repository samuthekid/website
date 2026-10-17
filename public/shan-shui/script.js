// Hero landscape + scroll reveal. Both are skipped when the visitor prefers reduced motion.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const live = document.querySelector('.hero-live');
  live.src = live.dataset.src;
  live.addEventListener('load', () => { styleLive(live); live.classList.add('ready'); panLive(live); });

  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

// The upstream page (landscape/, unmodified) is restyled and panned from here.
function styleLive(live) {
  const d = live.contentDocument;
  const st = d.createElement('style');
  st.textContent = `
    html, body { background: transparent !important; }
    html { overflow: hidden !important; }
    #SETTING, #SOURCE_BTN, #L, #R { display: none !important; }
    table { border: 0 !important; }
    #BG { background: none !important; }`;
  d.head.appendChild(st);
}

// Upstream's strip is 3000px wide and the window scrolls it. At the end, shift its
// view origin with its own xcroll() and rewind the scroll so the image stays continuous.
function panLive(live) {
  const w = live.contentWindow, SPEED = 20, ZOOM = 1.142; // px/s; upstream's viewBox zoom
  let visible = true, last = 0, x = 0;
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(live);
  const tick = t => {
    const dt = Math.min(t - last, 100) / 1000;
    last = t;
    if (visible && !document.hidden) {
      x += SPEED * dt;
      const max = w.document.documentElement.scrollWidth - w.innerWidth;
      if (x >= max) { w.xcroll(max / ZOOM); x = 0; }
      w.scrollTo(x, 0);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
