(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const art = [...document.querySelectorAll('[data-art]')];
  const series = [...document.querySelectorAll('.filmstrip button')];
  const stage = $('.stage');
  const mode = $('#mode');
  const modal = $('dialog');
  const canvas = $('.canvas');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const number = i => String(i + 1).padStart(2, '0');
  let slide = 0, current = 0, grid = false;

  function load(target, index, sizes) {
    const key = art[index].dataset.art;
    const widths = key === 'coast' ? [640,1280] : [640,1280,1920];
    const src = w => '' + key + '-' + w + '.webp';
    target.alt = art[index].querySelector('img').alt;
    target.sizes = sizes;
    target.srcset = widths.map(w => src(w) + ' ' + w + 'w').join(', ');
    target.src = src(widths.at(-1));
    if (!reduce.matches && target.closest('.stage,.canvas')) {
      target.getAnimations().forEach(a => a.cancel());
      target.animate([{opacity:0.55},{opacity:1}], {duration:270,easing:'ease-out'});
    }
  }

  function select(index) {
    slide = (index + series.length) % series.length;
    load($('.stage img'), slide, '94vw');
    $('.controls b').textContent = number(slide);
    series.forEach((button, i) => {
      if (i === slide && !grid) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  function show(index) {
    current = (index + art.length) % art.length;
    canvas.classList.remove('zoom');
    $('.canvas img').style.width = '';
    if (!modal.open) modal.showModal();
    load($('.canvas img'), current, '1920px');
    $('.viewer-controls b').textContent = number(current);
  }
  function step(delta) {
    if (modal.open) show(current + delta);
    else if (!grid && !$('#work').hidden) select(slide + delta);
  }
  art.forEach((button, i) => button.addEventListener('click', () => {
    if (grid || i >= series.length) show(i);
    else select(i);
  }));
  for (const btn of document.querySelectorAll('[data-step]')) {
    btn.addEventListener('click', () => step(Number(btn.dataset.step)));
  }
  stage.addEventListener('click', () => show(slide));
  $('#expand-image').addEventListener('click', () => show(slide));
  $('#dismiss').addEventListener('click', () => modal.close());
  modal.addEventListener('close', () => {
    if (current < series.length && !grid) select(current);
  });
  canvas.addEventListener('click', e => {
    if (e.target === canvas) return modal.close();
    const img = e.target;
    const rect = img.getBoundingClientRect();
    if (canvas.classList.toggle('zoom')) {
      img.style.width = Math.max(img.naturalWidth,rect.width * 1.65) + 'px';
      canvas.scrollLeft = ((e.clientX - rect.left) / rect.width) * img.width - canvas.clientWidth / 2;
      canvas.scrollTop = ((e.clientY - rect.top) / rect.height) * img.height - canvas.clientHeight / 2;
    } else img.style.width = '';
  });
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!modal.open && (grid || $('#work').hidden || stage.getBoundingClientRect().bottom < 0)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  for (const surface of [stage,canvas]) {
    let origin;
    surface.addEventListener('touchstart', e => {
      origin = e.touches.length === 1 && !surface.classList.contains('zoom') ? e.touches[0] : null;
    }, {passive:true});
    surface.addEventListener('touchend', e => {
      if (!origin) return;
      const dx = e.changedTouches[0].clientX - origin.clientX;
      const dy = e.changedTouches[0].clientY - origin.clientY;
      origin = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (e.cancelable) e.preventDefault();
        step(dx < 0 ? 1 : -1);
      }
    }, {passive:false});
  }
  function route() {
    const about = location.hash === '#about';
    const nextGrid = location.hash === '#grid';
    if (modal.open) modal.close();
    $('#work').hidden = about;
    $('#about').hidden = !about;
    document.title = about ? 'ABOUT — HANTING XIE' : 'HANTING XIE';
    $(about ? '#home' : '#bio').removeAttribute('aria-current');
    $(about ? '#bio' : '#home').setAttribute('aria-current','page');
    mode.title = nextGrid ? 'Show slideshow' : 'Show grid';
    mode.setAttribute('aria-label',mode.title);
    $('#mode use').setAttribute('href', nextGrid ? '#single' : '#tiles');
    if (grid !== nextGrid) {
      grid = nextGrid;
      document.body.classList.toggle('grid', grid);
      series.forEach((button,i) => {
        const img = button.querySelector('img');
        if (grid) load(img, i, i === 0 ? '94vw' : '(max-width:760px) 94vw,46vw');
        else {
          img.removeAttribute('srcset');
          img.src = '' + button.dataset.art + '-640.webp';
        }
      });
      select(slide);
    }
    window.scrollTo(0,0);
  }
  window.addEventListener('hashchange', route);
  mode.addEventListener('click', () => {location.hash = grid ? 'work' : 'grid'});
  document.querySelectorAll('[href="#work"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (location.hash !== '#work') location.hash = 'work';
    else window.scrollTo({top:0, behavior:reduce.matches ? 'instant' : 'smooth'});
  }));
  route();
})();

