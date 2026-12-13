(function () {
  var secs = [].slice.call(document.querySelectorAll('section'));
  var ticking = false;
  function update() {
    ticking = false;
    var vh = secs[0].offsetHeight;
    secs.forEach(function (s, i) {
      var top = i * vh - window.scrollY;
      var next = secs[i + 1] ? secs[i + 1].getBoundingClientRect().top : Infinity;
      var p = next === Infinity ? 0 : Math.min(1, Math.max(0, 1 - next / vh));
      s.style.filter = p > .03 ? 'blur(' + (p * 10).toFixed(1) + 'px) brightness(' + (1 - p * .35).toFixed(2) + ')' : '';
      s.style.transform = p > .03 ? 'scale(' + (1 + p * .05).toFixed(3) + ')' : '';
      var on = top < vh * .6 && next > vh * .35;
      [].forEach.call(s.querySelectorAll('.fly'), function (el) { el.classList.toggle('in', on); });
      s.querySelector('.content').classList.toggle('on', on);
    });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
  var TOUCH = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (TOUCH) {
    /* phones and tablets: let the browser do the snapping (sections are sticky, so invisible markers mark the snap points) */
    secs.forEach(function (s, i) {
      var m = document.createElement('div');
      m.className = 'snap';
      m.style.setProperty('--i', i);
      document.body.appendChild(m);
    });
    [].forEach.call(document.querySelectorAll('nav a[href^="#"]'), function (a) {
      a.addEventListener('click', function (e) {
        var i = secs.findIndex(function (s) { return '#' + s.id === a.getAttribute('href'); });
        if (i < 0) return;
        e.preventDefault();
        window.scrollTo({ top: i * secs[0].offsetHeight, behavior: 'smooth' });
      });
    });
    ['touchmove', 'touchend', 'scrollend'].forEach(function (ev) {
      window.addEventListener(ev, function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    });
    setInterval(update, 250); /* safety net: iOS can skip scroll events while a swipe is coasting */
    return;
  }
  var timer;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SNAP = .02; // share of a section that must be covered (down) or uncovered (up) before it snaps
  var cur = Math.round(window.scrollY / secs[0].offsetHeight);
  var DURATION = 600; // snap speed in milliseconds: lower is faster, higher is slower
  var EASE = 3; // ease-out strength: 1 is linear (no easing), higher glides in more softly
  var raf, anim = false;
  function go(y) {
    cancelAnimationFrame(raf);
    if (reduce) { window.scrollTo({ top: y, behavior: 'instant' }); return; }
    var y0 = window.scrollY, t0 = null; anim = true;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / DURATION), e = 1 - Math.pow(1 - k, EASE);
      window.scrollTo({ top: y0 + (y - y0) * e, behavior: 'instant' });
      if (k < 1) raf = requestAnimationFrame(step); else { anim = false; if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: 'instant' }); }
    }
    raf = requestAnimationFrame(step);
  }
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (anim) { cancelAnimationFrame(raf); anim = false; cur = Math.round(window.scrollY / secs[0].offsetHeight); } }, { passive: true });
  });
  function frac(a) { var w = Math.floor(a); return w + ((a - w) >= SNAP ? 1 : 0); }
  function snap() {
    if (anim) return;
    var h = secs[0].offsetHeight, pos = window.scrollY / h, d = pos - cur;
    var n = d >= 0 ? frac(d) : -frac(-d);
    cur = Math.max(0, Math.min(secs.length - 1, cur + n));
    var target = Math.min(cur * h, document.documentElement.scrollHeight - window.innerHeight);
    if (Math.abs(target - window.scrollY) > 2) go(target);
  }
  [].forEach.call(document.querySelectorAll('nav a[href^="#"]'), function (a) {
    a.addEventListener('click', function (e) {
      var i = secs.findIndex(function (s) { return '#' + s.id === a.getAttribute('href'); });
      if (i < 0) return;
      e.preventDefault();
      clearTimeout(timer);
      cur = i;
      go(i * secs[0].offsetHeight);
    });
  });
  var touching = false, lastY = 0;
  function settle() {
    if (touching) return;
    var y = window.scrollY;
    if (Math.abs(y - lastY) > .5) { lastY = y; timer = setTimeout(settle, 100); return; }
    snap();
  }
  window.addEventListener('touchstart', function () { touching = true; clearTimeout(timer); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (ev) {
    window.addEventListener(ev, function () { touching = false; clearTimeout(timer); lastY = window.scrollY; timer = setTimeout(settle, 140); }, { passive: true });
  });
  window.addEventListener('scroll', function () { clearTimeout(timer); lastY = window.scrollY; timer = setTimeout(settle, 140); }, { passive: true });
})();
