// angelborquez.com — small helpers shared by every page.
{
  // 1. Photos and videos that haven't been added to the repo yet stay hidden
  //    instead of showing a broken image. Add the file with the exact name and it appears.
  const hide = el => {
    const box = el.closest('figure') || el;
    box.hidden = true;
  };
  for (const img of document.querySelectorAll('img')) {
    if (img.complete && img.naturalWidth === 0) hide(img);
    else img.addEventListener('error', () => hide(img));
  }
  for (const video of document.querySelectorAll('video')) {
    const source = video.querySelector('source');
    if (source) source.addEventListener('error', () => hide(video));
    video.addEventListener('error', () => hide(video));
  }

  // 2. Mobile tab bar: highlight the section on screen (home page only).
  const tabs = [...document.querySelectorAll('.tabbar a[data-sec]')];
  const sections = tabs
    .map(tab => document.getElementById(tab.dataset.sec))
    .filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    const setOn = id => tabs.forEach(tab => tab.classList.toggle('on', tab.dataset.sec === id));
    // A thin band across the middle of the screen: whichever section crosses it is "on".
    const tabObserver = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setOn(e.target.id);
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => tabObserver.observe(s));
    // At the very bottom the last section may never reach the middle band.
    addEventListener('scroll', () => {
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) setOn(sections.at(-1).id);
    }, { passive: true });
  }
}
