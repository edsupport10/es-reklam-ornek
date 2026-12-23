(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const HOME_TITLE = 'ES Reklam | Elazığ Tabela, Totem, Matbaa & Açık Hava Reklam';

  /* ---------- Yıl ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Mobil menü ---------- */
  const toggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  const isMenuOpen = () => !!(mobileMenu && mobileMenu.classList.contains('open'));

  const setMenu = (open) => {
    if (!toggle || !mobileMenu) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  };

  if (toggle && mobileMenu) {
    toggle.addEventListener('click', () => setMenu(!isMenuOpen()));
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setMenu(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  /* ---------- Scroll: menü durumu, ilerleme, yukarı çık ---------- */
  const nav = document.getElementById('nav');
  const progress = document.getElementById('progress');
  const toTop = document.getElementById('toTop');
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (nav) nav.classList.toggle('scrolled', y > 24);
    if (toTop) toTop.classList.toggle('show', y > 380);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progress.style.transform = `scaleX(${p})`;
    }
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Sayfa yönlendirici (hash router) ---------- */
  const pages = new Map();
  document.querySelectorAll('.page[data-route]').forEach((page) => {
    pages.set(page.dataset.route, page);
  });

  const routeLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#/"], .mobile-menu a[href^="#/"]'));
  let currentRoute = null;
  let navToken = 0;
  let onRouteChange = null;

  const scrollTopInstant = () => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  };

  const revealVisible = (page) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        page.querySelectorAll('.reveal').forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight * 0.94) el.classList.add('in');
        });
      });
    });
  };

  const markActive = (route) => {
    routeLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (href === '#' + route) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  };

  const routeFromHash = () => {
    const hash = location.hash;
    if (!hash || hash === '#' || hash === '#/') return '/';
    if (hash.startsWith('#/')) {
      const route = hash.slice(1);
      return pages.has(route) ? route : null;
    }
    // Eski çapa adresleri (#hizmetler gibi) yeni rotaya yönlensin
    const legacy = '/' + hash.slice(1);
    return pages.has(legacy) ? legacy : null;
  };

  const showRoute = (route, { instant = false } = {}) => {
    const target = pages.get(route);
    if (!target) return;

    setMenu(false);

    if (route === currentRoute) {
      navToken += 1;
      target.classList.remove('is-leaving');
      scrollTopInstant();
      onScroll();
      return;
    }

    const outgoing = currentRoute ? pages.get(currentRoute) : null;

    const swap = () => {
      if (outgoing) outgoing.classList.remove('is-active', 'is-leaving');
      target.classList.remove('is-leaving');
      target.classList.add('is-active');
      markActive(route);
      document.title = target.dataset.title ? `${target.dataset.title} | ES Reklam` : HOME_TITLE;
      if (nav) nav.classList.toggle('nav-solid', route !== '/');
      currentRoute = route;
      if (typeof onRouteChange === 'function') onRouteChange(route);
      scrollTopInstant();
      onScroll();
      revealVisible(target);
      if (!instant) {
        const main = document.getElementById('main');
        if (main) main.focus({ preventScroll: true });
      }
    };

    if (instant || reduceMotion || !outgoing) {
      swap();
      return;
    }

    const token = ++navToken;
    outgoing.classList.add('is-leaving');
    window.setTimeout(() => {
      if (token !== navToken) return;
      swap();
    }, 180);
  };

  const handleHash = (initial) => {
    let route = routeFromHash();
    if (route === null) {
      if (!initial) return; // #main gibi bilinmeyen çapalara dokunma
      route = '/';
    }
    if (location.hash && !location.hash.startsWith('#/')) {
      history.replaceState(null, '', '#' + route);
    }
    showRoute(route, { instant: initial });
  };

  window.addEventListener('hashchange', () => handleHash(false));
  handleHash(true);

  // Aynı sayfadayken aktif menü linkine tekrar tıklanınca sayfayı başa al
  document.querySelectorAll('a[href^="#/"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (currentRoute === href.slice(1) && (location.hash || '#/') === href) {
        e.preventDefault();
        if (isMenuOpen()) setMenu(false);
        window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  });

  /* ---------- Scroll reveal ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    reveals.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Sayaçlar ---------- */
  const counters = document.querySelectorAll('.count');

  const formatNumber = (value, decimals) => {
    if (decimals > 0) {
      return value.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
    return Math.round(value).toLocaleString('tr-TR');
  };

  const animateCount = (el) => {
    const target = parseFloat(el.dataset.target || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);

    if (reduceMotion || !isFinite(target)) {
      el.textContent = formatNumber(target, decimals);
      return;
    }

    const duration = 1700;
    const start = performance.now();

    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = formatNumber(target * eased, decimals);
      if (p < 1) window.requestAnimationFrame(tick);
    };

    window.requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window && !reduceMotion) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    counters.forEach((el) => countObserver.observe(el));
  }

  /* ---------- Neon tabela kartı: hafif 3D eğim ---------- */
  const stage = document.querySelector('.sign-stage');
  const signCard = document.getElementById('signCard');

  if (stage && signCard && finePointer && !reduceMotion) {
    const MAX = 9;

    stage.addEventListener('pointermove', (e) => {
      const rect = stage.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateX = (-py * MAX).toFixed(2);
      const rotateY = (px * MAX * 1.2).toFixed(2);
      signCard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    stage.addEventListener('pointerleave', () => {
      signCard.style.transform = '';
    });
  }

  /* ---------- Neon imleç ışıltısı (fare) ---------- */
  const glowCanvas = document.getElementById('neonCursor');
  if (glowCanvas && finePointer && !reduceMotion && glowCanvas.getContext) {
    const ctx = glowCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = 0, vh = 0;

    const makeSprite = (stops) => {
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const c = s.getContext('2d');
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      stops.forEach(([offset, color]) => g.addColorStop(offset, color));
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
      return s;
    };

    const emberYellow = makeSprite([
      [0, 'rgba(255,252,235,1)'],
      [0.22, 'rgba(255,232,120,0.95)'],
      [0.5, 'rgba(255,196,20,0.5)'],
      [0.8, 'rgba(255,170,0,0.12)'],
      [1, 'rgba(255,170,0,0)']
    ]);
    const emberPale = makeSprite([
      [0, 'rgba(255,255,245,1)'],
      [0.3, 'rgba(255,245,200,0.85)'],
      [0.6, 'rgba(255,220,90,0.32)'],
      [1, 'rgba(255,200,40,0)']
    ]);
    const puffSprite = makeSprite([
      [0, 'rgba(255,210,50,0.5)'],
      [0.45, 'rgba(255,180,0,0.2)'],
      [1, 'rgba(255,160,0,0)']
    ]);

    const TRAIL_LIFE = 300;
    const MAX_EMBERS = 110;
    const embers = [];
    const trail = [];
    const pointer = { x: 0, y: 0 };
    const aura = { x: 0, y: 0 };
    const core = { x: 0, y: 0 };

    let running = false;
    let active = false;
    let auraAlpha = 0;
    let pointerSeen = false;
    let lastTime = 0;
    let lastMoveTime = 0;
    let lastEmit = null;

    const rand = (a, b) => a + Math.random() * (b - a);

    const spawnEmber = (x, y, vx, vy, big) => {
      if (embers.length >= MAX_EMBERS) return;
      const isBig = typeof big === 'boolean' ? big : Math.random() < 0.14;
      embers.push({
        x, y, vx, vy,
        age: 0,
        life: isBig ? rand(650, 1000) : rand(380, 820),
        size: isBig ? rand(8, 15) : rand(2.4, 6),
        big: isBig,
        pale: Math.random() < 0.22
      });
    };

    const draw = (now, dt) => {
      ctx.clearRect(0, 0, vw, vh);

      while (trail.length && now - trail[0].t > TRAIL_LIFE) trail.shift();

      aura.x += (pointer.x - aura.x) * Math.min(1, dt * 8.5);
      aura.y += (pointer.y - aura.y) * Math.min(1, dt * 8.5);
      core.x += (pointer.x - core.x) * Math.min(1, dt * 26);
      core.y += (pointer.y - core.y) * Math.min(1, dt * 26);
      auraAlpha += ((active ? 1 : 0) - auraAlpha) * Math.min(1, dt * (active ? 7 : 5));

      ctx.globalCompositeOperation = 'lighter';

      // Geniş, gecikmeli sarı hale
      if (auraAlpha > 0.01) {
        const g = ctx.createRadialGradient(aura.x, aura.y, 0, aura.x, aura.y, 84);
        g.addColorStop(0, `rgba(255,208,32,${0.16 * auraAlpha})`);
        g.addColorStop(0.45, `rgba(255,178,0,${0.065 * auraAlpha})`);
        g.addColorStop(1, 'rgba(255,160,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(aura.x - 90, aura.y - 90, 180, 180);
      }

      // İnce neon kuyruk (geriye doğru sönen iki katmanlı çizgi)
      if (trail.length > 1) {
        ctx.lineCap = 'round';
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1], b = trail[i];
            const life = Math.max(0, 1 - (now - b.t) / TRAIL_LIFE);
            if (life <= 0) continue;
            if (pass === 0) {
              ctx.strokeStyle = `rgba(255,196,20,${0.38 * life * life})`;
              ctx.lineWidth = 0.6 + 4.2 * life;
            } else {
              ctx.strokeStyle = `rgba(255,246,200,${0.5 * life * life})`;
              ctx.lineWidth = 0.45 + 1.4 * life;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Kıvılcımlar
      for (let i = embers.length - 1; i >= 0; i--) {
        const p = embers[i];
        p.age += dt * 1000;
        if (p.age >= p.life) {
          embers.splice(i, 1);
          continue;
        }
        const damp = Math.exp(-dt * (p.big ? 1.8 : 3.4));
        p.vx *= damp;
        p.vy *= damp;
        p.vy -= (p.big ? 4 : 14) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const t = p.age / p.life;
        const alpha = Math.pow(1 - t, p.big ? 1.3 : 2) * (p.big ? 0.55 : 0.95);
        const size = p.size * (p.big ? 1 + 0.35 * t : 1 - 0.35 * t);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.drawImage(p.big ? puffSprite : p.pale ? emberPale : emberYellow, p.x - size, p.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;

      // Parlak çekirdek
      if (auraAlpha > 0.01) {
        const hg = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, 26);
        hg.addColorStop(0, `rgba(255,238,160,${0.6 * auraAlpha})`);
        hg.addColorStop(0.35, `rgba(255,214,10,${0.22 * auraAlpha})`);
        hg.addColorStop(1, 'rgba(255,196,0,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(core.x - 28, core.y - 28, 56, 56);

        ctx.fillStyle = `rgba(255,250,225,${0.92 * auraAlpha})`;
        ctx.beginPath();
        ctx.arc(core.x, core.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255,214,10,${0.8 * auraAlpha})`;
        ctx.beginPath();
        ctx.arc(core.x, core.y, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    };

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      draw(now, dt);

      if (!active) {
        if (auraAlpha < 0.02 && embers.length === 0 && trail.length <= 1) {
          ctx.clearRect(0, 0, vw, vh);
          glowCanvas.classList.remove('is-on');
          pointerSeen = false;
          running = false;
          return;
        }
      } else if (now - lastMoveTime > 420 && embers.length === 0 && trail.length <= 1) {
        // Fare durunca son ışıltı ekranda kalır, döngü uyur (pil dostu)
        running = false;
        return;
      }

      window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (running) return;
      running = true;
      lastTime = performance.now();
      window.requestAnimationFrame(frame);
    };

    const seePointer = (x, y) => {
      if (!pointerSeen) {
        pointerSeen = true;
        pointer.x = aura.x = core.x = x;
        pointer.y = aura.y = core.y = y;
        glowCanvas.classList.add('is-on');
      }
    };

    const wake = () => {
      active = true;
      lastMoveTime = performance.now();
      if (!running) start();
    };

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const x = e.clientX, y = e.clientY;
      seePointer(x, y);
      pointer.x = x;
      pointer.y = y;
      wake();

      const now = performance.now();
      const lastTrail = trail[trail.length - 1];
      if (!lastTrail || Math.hypot(x - lastTrail.x, y - lastTrail.y) > 3) {
        trail.push({ x, y, t: now });
        if (trail.length > 26) trail.shift();
      }

      if (!lastEmit) {
        lastEmit = { x, y };
      } else {
        const dx = x - lastEmit.x, dy = y - lastEmit.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const count = Math.min(3, Math.max(1, Math.floor(dist / 6)));
          const ux = dx / dist, uy = dy / dist;
          for (let i = 0; i < count; i++) {
            const f = (i + 1) / count;
            const speed = rand(8, 34) * Math.min(1.6, dist / 14);
            spawnEmber(
              lastEmit.x + dx * f + rand(-2, 2),
              lastEmit.y + dy * f + rand(-2, 2),
              ux * speed + rand(-22, 22),
              uy * speed + rand(-22, 22) - 8
            );
          }
          lastEmit = { x, y };
        }
      }
    };

    const onDown = (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const x = e.clientX, y = e.clientY;
      seePointer(x, y);
      pointer.x = x;
      pointer.y = y;
      wake();

      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + rand(-0.25, 0.25);
        const sp = rand(45, 125);
        spawnEmber(x + Math.cos(a) * 2, y + Math.sin(a) * 2, Math.cos(a) * sp, Math.sin(a) * sp);
      }
      spawnEmber(x, y, 0, 0, true);
    };

    const onLeave = () => {
      if (!active && !running) return;
      active = false;
      lastMoveTime = 0;
      lastEmit = null;
      if (!running) start();
    };

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      glowCanvas.width = Math.round(vw * dpr);
      glowCanvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (pointerSeen) start();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', onLeave);
    document.documentElement.addEventListener('pointerleave', onLeave, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) onLeave();
    });

    resize();
  }

  /* ---------- Ana sayfa: karelere dokununca yavaşça akan ızgara ---------- */
  const heroEl = document.querySelector('.hero');
  const gridCanvas = document.getElementById('heroGridCanvas');
  if (heroEl && gridCanvas && finePointer && !reduceMotion && gridCanvas.getContext) {
    const heroBg = heroEl.querySelector('.hero-bg');
    const gctx = gridCanvas.getContext('2d');
    const gdpr = Math.min(window.devicePixelRatio || 1, 2);

    const CELL = 64;          // orijinal CSS ızgarayla aynı kare boyu
    const REACH = 240;        // etki alanı yarıçapı
    const TWIST = 0.16;       // hafif burulma (radyan)
    const SWELL = 0.09;       // hafif şişme
    const FOLLOW = 1.55;      // imleci takip yavaşlığı (küçük = daha yavaş)
    const SAMPLE = 24;        // eğri örnekleme sıklığı
    const LINE = 'rgba(255,255,255,0.052)';

    let gw = 0, gh = 0;
    let gx = 0, gy = 0;
    let strength = 0;
    let seen = false;
    let running = false;
    let lastT = 0;
    const aim = { x: 0, y: 0, on: false };
    const tmp = [0, 0];

    const warpPoint = (px, py, out) => {
      if (strength < 0.001) { out[0] = px; out[1] = py; return; }
      const dx = px - gx, dy = py - gy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= REACH) { out[0] = px; out[1] = py; return; }
      const f = (0.5 + 0.5 * Math.cos((Math.PI * d) / REACH)) * strength;
      const ang = TWIST * f;
      const cosA = Math.cos(ang), sinA = Math.sin(ang);
      const scale = 1 + SWELL * f;
      out[0] = gx + (dx * cosA - dy * sinA) * scale;
      out[1] = gy + (dx * sinA + dy * cosA) * scale;
    };

    const paintGrid = () => {
      if (!gw || !gh) return;
      gctx.clearRect(0, 0, gw, gh);
      gctx.strokeStyle = LINE;
      gctx.lineWidth = 1;

      const x0 = -CELL, x1 = gw + CELL;
      const y0 = -CELL, y1 = gh + CELL;
      const off = 0.5;

      for (let x = x0 + off; x <= x1; x += CELL) {
        gctx.beginPath();
        warpPoint(x, y0, tmp);
        gctx.moveTo(tmp[0], tmp[1]);
        for (let y = y0 + SAMPLE; y <= y1; y += SAMPLE) {
          warpPoint(x, y, tmp);
          gctx.lineTo(tmp[0], tmp[1]);
        }
        gctx.stroke();
      }
      for (let y = y0 + off; y <= y1; y += CELL) {
        gctx.beginPath();
        warpPoint(x0, y, tmp);
        gctx.moveTo(tmp[0], tmp[1]);
        for (let x = x0 + SAMPLE; x <= x1; x += SAMPLE) {
          warpPoint(x, y, tmp);
          gctx.lineTo(tmp[0], tmp[1]);
        }
        gctx.stroke();
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      const fEase = 1 - Math.exp(-dt * FOLLOW);
      gx += (aim.x - gx) * fEase;
      gy += (aim.y - gy) * fEase;
      const sEase = 1 - Math.exp(-dt * (aim.on ? 1.25 : 1.05));
      strength += ((aim.on ? 1 : 0) - strength) * sEase;

      if (!aim.on) {
        if (strength < 0.012) {
          strength = 0;
          paintGrid();
          running = false;
          return;
        }
      } else if (strength > 0.992 && Math.abs(aim.x - gx) < 0.2 && Math.abs(aim.y - gy) < 0.2) {
        strength = 1;
        gx = aim.x;
        gy = aim.y;
        paintGrid();
        running = false;
        return;
      }

      paintGrid();
      window.requestAnimationFrame(tick);
    };

    const wakeGrid = () => {
      if (running || !gw || !gh) return;
      running = true;
      lastT = performance.now();
      window.requestAnimationFrame(tick);
    };

    const onGridMove = (e) => {
      if (e.pointerType === 'touch') return;
      const rect = heroEl.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;

      if (inside) {
        if (!seen) {
          seen = true;
          gx = x;
          gy = y;
        }
        aim.x = x;
        aim.y = y;
        aim.on = true;
        wakeGrid();
      } else if (aim.on) {
        aim.on = false;
        wakeGrid();
      }
    };

    const onGridLeave = () => {
      if (!aim.on) return;
      aim.on = false;
      wakeGrid();
    };

    const sizeGrid = () => {
      const w = heroEl.clientWidth;
      const h = heroEl.clientHeight;
      if (w < 1 || h < 1) return;
      if (w === gw && h === gh) return;
      gw = w;
      gh = h;
      gridCanvas.width = Math.round(gw * gdpr);
      gridCanvas.height = Math.round(gh * gdpr);
      gctx.setTransform(gdpr, 0, 0, gdpr, 0, 0);
      paintGrid();
    };

    sizeGrid();
    if ('ResizeObserver' in window) {
      new ResizeObserver(sizeGrid).observe(heroEl);
    }
    window.addEventListener('resize', sizeGrid);
    window.addEventListener('pointermove', onGridMove, { passive: true });
    window.addEventListener('blur', onGridLeave);
    document.documentElement.addEventListener('pointerleave', onGridLeave, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) onGridLeave();
    });
    if (heroBg) heroBg.classList.add('grid-live');
  }

  /* ---------- S.S.S. akordeon ---------- */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        faqItems.forEach((other) => {
          if (other !== item && other.open) other.open = false;
        });
      }
    });
  });

  /* ---------- Çerez / gizlilik onayı ve harita izni (KVKK) ---------- */
  const CONSENT_KEY = 'esreklam_consent_v1';
  const consentBanner = document.getElementById('consentBanner');
  const consentPrefs = document.getElementById('consentPrefs');
  const consentManage = document.getElementById('consentManage');
  const consentMaps = document.getElementById('consentMaps');
  const consentReject = document.getElementById('consentReject');
  const consentSave = document.getElementById('consentSave');
  const consentAcceptAll = document.getElementById('consentAcceptAll');
  const mapCard = document.getElementById('mapCard');
  const mapLoadBtn = document.getElementById('mapLoadBtn');

  const consent = { maps: false, saved: false };

  const readConsent = () => {
    try {
      const raw = window.localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data && typeof data === 'object') return { maps: data.maps === true };
    } catch (e) { /* depolama kapalıysa sessizce devam */ }
    return null;
  };

  const writeConsent = () => {
    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify({
        essential: true,
        maps: consent.maps,
        v: 1,
        ts: new Date().toISOString()
      }));
      consent.saved = true;
    } catch (e) { /* depolama kapalı: tercih yalnızca bu oturumda geçerli */ }
  };

  const removeMap = () => {
    if (!mapCard) return;
    mapCard.classList.remove('is-loaded');
    const frame = mapCard.querySelector('iframe');
    if (frame) frame.remove();
  };

  const showMap = () => {
    if (!mapCard || !consent.maps || mapCard.classList.contains('is-loaded')) return;
    const src = mapCard.dataset.mapSrc;
    if (!src) return;
    const frame = document.createElement('iframe');
    frame.title = 'ES Reklam — Ataşehir, Elazığ haritası (Google Haritalar)';
    frame.src = src;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms');
    mapCard.appendChild(frame);
    mapCard.classList.add('is-loaded');
  };

  const applyConsent = () => {
    if (consentMaps) consentMaps.checked = !!consent.maps;
    if (consent.maps) {
      if (currentRoute === '/iletisim') showMap();
    } else {
      removeMap();
    }
  };

  const setConsentButtons = (prefsOpen) => {
    if (!consentPrefs || !consentManage || !consentSave) return;
    consentPrefs.hidden = !prefsOpen;
    consentSave.hidden = !prefsOpen;
    consentManage.setAttribute('aria-expanded', String(prefsOpen));
    consentManage.textContent = prefsOpen ? 'Tercihleri Gizle' : 'Tercihleri Yönet';
  };

  const openConsent = (withPrefs, focusPrefs) => {
    if (!consentBanner) return;
    if (consentMaps) consentMaps.checked = !!consent.maps;
    setConsentButtons(!!withPrefs);
    consentBanner.hidden = false;
    if (focusPrefs && withPrefs) {
      const target = consentPrefs && consentPrefs.querySelector('input');
      if (target) target.focus({ preventScroll: true });
    }
  };

  const closeConsent = () => {
    if (consentBanner) consentBanner.hidden = true;
  };

  const saveChoice = (maps) => {
    consent.maps = !!maps;
    writeConsent();
    applyConsent();
    closeConsent();
  };

  if (consentManage && consentPrefs && consentSave) {
    consentManage.addEventListener('click', () => {
      const opening = consentPrefs.hidden;
      if (opening && consentMaps) consentMaps.checked = !!consent.maps;
      setConsentButtons(opening);
    });
  }
  if (consentReject) consentReject.addEventListener('click', () => saveChoice(false));
  if (consentAcceptAll) consentAcceptAll.addEventListener('click', () => saveChoice(true));
  if (consentSave) consentSave.addEventListener('click', () => saveChoice(consentMaps ? consentMaps.checked : false));

  if (mapLoadBtn) {
    mapLoadBtn.addEventListener('click', () => {
      consent.maps = true;
      writeConsent();
      applyConsent();
      if (currentRoute === '/iletisim') showMap();
      closeConsent();
    });
  }

  document.querySelectorAll('[data-open-consent]').forEach((btn) => {
    btn.addEventListener('click', () => openConsent(true, true));
  });

  // Rota değişince: iletişim sayfasındaysak ve izin varsa haritayı yükle
  onRouteChange = (route) => {
    if (route === '/iletisim' && consent.maps) showMap();
  };

  // Başlangıç: kayıtlı tercih var mı?
  const storedConsent = readConsent();
  if (storedConsent) {
    consent.maps = storedConsent.maps;
    consent.saved = true;
    applyConsent();
  } else {
    consent.maps = false;
    applyConsent();
    if (consentBanner) {
      window.setTimeout(() => {
        if (!consent.saved && consentBanner.hidden) openConsent(false, false);
      }, 600);
    }
  }
  if (currentRoute === '/iletisim' && consent.maps) showMap();
})();
