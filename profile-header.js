/* Collapsing profile header.
   As the hero scrolls away, its photo, name and title shrink into a card
   fixed under the nav, and grow back on the way up. Each piece keeps
   scrolling with the page until it reaches its place in the card, and is
   exactly card-sized when it gets there. Everything follows the scroll
   position, so it always reverses exactly. */
(function () {
  const bar = document.getElementById('profile-bar');
  const hero = document.getElementById('hero');
  if (!bar || !hero) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slot = bar.querySelector('.pb-avatar');
  const photo = bar.querySelector('.pb-photo');
  const face = photo.querySelector('img');
  const heroPhotos = hero.querySelectorAll('.hero-photo, .hero-photo-mobile-ring img');
  const texts = [
    ['.pb-first', '.hero-first'],
    ['.pb-last', '.hero-name .gradient-text'],
    ['.pb-title', '.hero-title']
  ].map(([to, from]) => ({ to: bar.querySelector(to), from: hero.querySelector(from) }));
  const FACE_ZOOM = 1.9;

  let first = 1, end = 1, avatar = null, queued = false;

  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = p => p * p * (3 - 2 * p);
  const fontSize = el => parseFloat(getComputedStyle(el).fontSize);
  const middle = box => box.top + box.height / 2;

  /* `travel` is how far the page scrolls before a piece reaches the card.
     Measured once here, so scrolling needs no layout reads. */
  function measure() {
    const y = window.scrollY;
    texts.forEach(item => {
      item.to.style.transform = 'none';
      const a = item.from.getBoundingClientRect(), b = item.to.getBoundingClientRect();
      item.x = a.left - b.left;
      item.travel = Math.max(1, middle(a) + y - middle(b));
      item.scale = fontSize(item.from) / fontSize(item.to);
    });
    const source = Array.from(heroPhotos).find(el => el.offsetWidth);
    avatar = null;
    if (source) {
      const a = source.getBoundingClientRect(), b = slot.getBoundingClientRect();
      avatar = {
        x: a.left + a.width / 2 - (b.left + b.width / 2),
        travel: Math.max(1, middle(a) + y - middle(b)),
        size: a.width,
        small: b.width
      };
      photo.style.width = photo.style.height = a.width + 'px';
      photo.style.margin = (b.width - a.width) / 2 + 'px';
    }
    const travels = texts.concat(avatar || []).map(item => item.travel);
    first = Math.min(...travels);
    end = Math.max(...travels);
    update();
  }

  function update() {
    queued = false;
    let y = Math.max(0, window.scrollY);
    if (reduced.matches) y = y < end ? 0 : end;
    const docked = y >= end;

    bar.classList.toggle('moving', y > 0);
    bar.classList.toggle('docked', docked);
    bar.inert = !docked;
    hero.classList.toggle('collapsing', y > 0);
    hero.style.setProperty('--collapse', clamp(y / first));
    bar.style.setProperty('--surface', clamp((y - first * .7) / ((first + end) / 2 - first * .7)));
    bar.style.setProperty('--status', clamp((y - end * .75) / (end * .25)));

    texts.forEach(item => {
      const t = ease(clamp(y / item.travel));
      const dy = Math.max(0, item.travel - y);
      item.to.style.transform = `translate(${mix(item.x, 0, t)}px, ${dy}px) scale(${mix(item.scale, 1, t)})`;
    });
    if (avatar) {
      const t = ease(clamp(y / avatar.travel));
      const dy = Math.max(0, avatar.travel - y);
      photo.style.transform = `translate(${mix(avatar.x, 0, t)}px, ${dy}px) scale(${mix(1, avatar.small / avatar.size, t)})`;
      photo.style.borderRadius = 50 * t + '%';
      photo.style.setProperty('--disc', t);
      face.style.transform = `scale(${mix(1, FACE_ZOOM, t)})`;
    }
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  measure();
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  reduced.addEventListener('change', update);
  if (document.fonts) document.fonts.ready.then(measure);
  new ResizeObserver(measure).observe(hero);
})();
