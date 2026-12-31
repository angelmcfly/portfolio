// angelborquez.com
// 1. Views: only one section is shown at a time, chosen by the address hash (#projects, #mypixelit...).
// 2. Photos and videos that aren't in the repo yet stay hidden instead of showing as broken.
// 3. Awards: the cover photo opens a viewer with all the photos of that award.
{
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- 2. Missing media ---------- */
  const hideMedia = el => {
    const box = el.closest('figure') || el;
    box.hidden = true;
  };
  // an image with data-fallback tries that file before giving up (used by the header photo)
  const failed = img => {
    const alt = img.dataset.fallback;
    if (alt && !img.src.endsWith(alt)) {
      img.src = alt;
      if (img.dataset.fallbackAlt) img.alt = img.dataset.fallbackAlt;
      return;
    }
    hideMedia(img);
  };
  for (const img of $$('img[src]')) {
    if (img.complete && img.naturalWidth === 0) failed(img);
    img.addEventListener('error', () => failed(img));
  }
  for (const video of $$('video')) {
    const source = $('source', video);
    if (source) source.addEventListener('error', () => hideMedia(video));
    video.addEventListener('error', () => hideMedia(video));
  }

  /* ---------- 1. Views ---------- */
  const views = new Map($$('[data-view]').map(v => [v.id, v]));
  const tabLinks = $$('[data-tab]').filter(a => a.tagName === 'A');
  const scrollMemory = new Map();
  let current = null;

  const show = (id, { focus = true } = {}) => {
    if (!views.has(id)) id = 'home';
    const next = views.get(id);
    if (current === next) return;
    const viewer = document.getElementById('lightbox');
    if (viewer && viewer.open) viewer.close();
    const previous = current;
    if (previous) {
      scrollMemory.set(previous.id, scrollY);
      previous.classList.remove('on');
      for (const v of $$('video', previous)) v.pause();
    }
    next.classList.add('on');
    current = next;

    // which tab is lit: project pages light "Projects"
    const tab = next.dataset.tab || next.id;
    for (const a of tabLinks) {
      if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }

    const title = next.dataset.title || '';
    document.title = id === 'home' ? title : `${title} | Angel Borquez`;

    // coming back to the list from a project: return to where you were; otherwise start at the top
    const backToList = id === 'projects' && previous && previous.dataset.tab === 'projects';
    scrollTo(0, backToList ? (scrollMemory.get('projects') || 0) : 0);

    if (focus) {
      const heading = $('h1, h2', next);
      if (heading) heading.focus({ preventScroll: true });
    }
    if (id === 'awards') prepareAwards();
  };

  const route = opts => show(decodeURIComponent(location.hash.slice(1)) || 'home', opts);
  addEventListener('hashchange', () => route());
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  route({ focus: false });

  /* ---------- 3. Awards photo viewer ---------- */
  const box = $('#lightbox');
  const lbImg = $('#lb-img');
  const lbCap = $('#lb-cap');
  const lbCount = $('#lb-count');
  const lbTitle = $('#lb-title');
  const prevBtn = $('#lb-prev');
  const nextBtn = $('#lb-next');
  let photos = [];
  let index = 0;
  let awardsReady = false;

  // Check which photos of each award exist, then set the cover and the "N photos" label.
  function prepareAwards() {
    if (awardsReady) return;
    awardsReady = true;
    for (const award of $$('.award')) {
      const list = $$('.src img', award).map(img => ({
        src: img.dataset.src, cap: img.dataset.cap || '', alt: img.alt || ''
      }));
      award._photos = [];
      let pending = list.length;
      const done = () => {
        if (--pending > 0) return;
        // keep the original order
        award._photos = list.filter(p => p.ok);
        const n = award._photos.length;
        const cover = $('.cover', award);
        const see = $('.see', award);
        if (!n) { cover.hidden = true; see.hidden = true; return; }
        $('img', cover).src = award._photos[0].src;
        $('.count', cover).textContent = n > 1 ? `${n} photos` : '';
        $('.count', cover).hidden = n < 2;
        see.textContent = n > 1 ? `See all ${n} photos` : 'See photo';
      };
      for (const p of list) {
        const test = new Image();
        test.onload = () => { p.ok = true; done(); };
        test.onerror = () => { p.ok = false; done(); };
        test.src = p.src;
      }
    }
  }

  const render = () => {
    const p = photos[index];
    lbImg.src = p.src;
    lbImg.alt = p.alt;
    lbCap.textContent = p.cap;
    lbCount.textContent = photos.length > 1 ? `${index + 1} / ${photos.length}` : '';
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === photos.length - 1;
    prevBtn.hidden = nextBtn.hidden = photos.length < 2;
  };
  const step = d => {
    const i = index + d;
    if (i < 0 || i >= photos.length) return;
    index = i;
    render();
  };
  const show_ = (list, title, start = 0) => {
    if (!list.length) return;
    photos = list;
    index = start;
    lbTitle.textContent = title || '';
    render();
    if (typeof box.showModal === 'function') box.showModal();
    else box.setAttribute('open', '');
  };
  const open = award => show_(
    award._photos && award._photos.length ? award._photos
      : $$('.src img', award).map(img => ({ src: img.dataset.src, cap: img.dataset.cap || '', alt: img.alt || '' })),
    award.dataset.gallery);

  // Project pages: clicking a photo opens all the photos of that project, starting with that one.
  for (const project of $$('.project')) {
    project.addEventListener('click', e => {
      const img = e.target.closest('.pics img');
      if (!img) return;
      const imgs = $$('.pics figure:not([hidden]) img', project);
      const list = imgs.map(i => ({
        src: i.currentSrc || i.src,
        alt: i.alt || '',
        cap: (i.closest('figure').querySelector('figcaption') || {}).textContent || ''
      }));
      show_(list, project.dataset.title, Math.max(0, imgs.indexOf(img)));
    });
  }
  const close = () => (typeof box.close === 'function' ? box.close() : box.removeAttribute('open'));

  for (const award of $$('.award')) {
    $('.cover', award).addEventListener('click', () => open(award));
    $('.see', award).addEventListener('click', () => open(award));
  }
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  $('#lb-close').addEventListener('click', close);
  box.addEventListener('click', e => { if (e.target === box) close(); });   // click outside the photo
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  // swipe on phones
  let touchX = null;
  box.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    touchX = null;
  });
}
