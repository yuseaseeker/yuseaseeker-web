/* =========================================================
   欲海星辰 · 粒子 Logo
   把页面里的品牌 SVG 标志栅格化采样成粒子，
   粒子从随机位置汇聚成形，鼠标靠近时轻微斥力。
   低端设备 / 减少动效时只显示静态标志。
   ========================================================= */
(function () {
  'use strict';

  const stage = document.getElementById('particleStage');
  const canvas = document.getElementById('particleLogo');
  const fallback = document.getElementById('particleFallback');
  if (!stage || !canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const samples = [];
  const particles = [];
  const pointer = { x: 0, y: 0, active: false };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let animationFrame = 0;
  let paused = false;

  /* ---------- 用完整 logo 文件采样（自带渐变定义，不能扒页头 innerHTML） ---------- */
  function sampleFromSVG() {
    const img = new Image();

    img.onload = function () {
      collect(img);
    };

    img.onerror = function () {
      // 文件读不到时，用页头 SVG 兜底（渐变替换为纯白）
      const markSvg = document.querySelector('.brand-mark');
      if (!markSvg) return;
      const src = markSvg.innerHTML
        .replace(/url\(#[^)]+\)/g, '#fafafa')
        .replace(/stroke="#[0-9a-f]{3,8}"/gi, 'stroke="#fafafa"')
        .replace(/fill="#[0-9a-f]{3,8}"/gi, 'fill="#fafafa"');
      const svgText =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' + src + '</svg>';
      const bmp = new Image();
      bmp.onload = function () { collect(bmp); };
      bmp.src = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
    };

    img.src = 'assets/logo-mark.svg';

    /* 把图片栅格化并采样成粒子坐标 */
    function collect(source) {
      const off = document.createElement('canvas');
      off.width = 192;
      off.height = 192;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.drawImage(source, 0, 0, 192, 192);
      const pixels = octx.getImageData(0, 0, 192, 192).data;

      const step = 2;
      for (let y = 0; y < 192; y += step) {
        for (let x = 0; x < 192; x += step) {
          const i = (y * 192 + x) * 4;
          if (pixels[i + 3] < 46) continue;
          samples.push({
            x: x / 192 - 0.5,
            y: y / 192 - 0.5
          });
        }
      }
      if (!samples.length) return;
      buildParticles();
      stage.classList.add('is-ready');
      if (!reducedMotion) loop();
      else drawStatic();
    }
  }

  function buildParticles() {
    const size = Math.min(width, height);
    const scale = size * 0.92;
    particles.length = 0;
    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      const tx = width / 2 + s.x * scale;
      const ty = height / 2 + s.y * scale;
      const angle = Math.random() * Math.PI * 2;
      const radius = size * (0.45 + Math.random() * 0.35);
      particles.push({
        tx,
        ty,
        x: width / 2 + Math.cos(angle) * radius,
        y: height / 2 + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        ease: 0.045 + Math.random() * 0.045,
        size: 0.8 + Math.random() * 0.9,
        alpha: 0.45 + Math.random() * 0.5,
        delay: Math.random() * 380
      });
    }
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (samples.length) buildParticles();
  }

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p.tx, p.ty, p.size, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 250, 250, ' + p.alpha * 0.8 + ')';
      ctx.fill();
    });
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (now < p.delay) continue;

      let dx = p.tx - p.x;
      let dy = p.ty - p.y;

      // 鼠标/触摸斥力
      if (pointer.active) {
        const px = p.x - pointer.x;
        const py = p.y - pointer.y;
        const dist = Math.sqrt(px * px + py * py);
        const range = 74;
        if (dist < range && dist > 0.01) {
          const push = (range - dist) / range;
          dx -= (px / dist) * push * 34;
          dy -= (py / dist) * push * 34;
        }
      }

      p.vx = (p.vx + dx * p.ease) * 0.82;
      p.vy = (p.vy + dy * p.ease) * 0.82;
      p.x += p.vx;
      p.y += p.vy;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 250, 250, ' + p.alpha + ')';
      ctx.fill();
    }
  }

  function loop(now) {
    if (paused) return;
    draw(now || performance.now());
    animationFrame = window.requestAnimationFrame(loop);
  }

  /* ---------- 事件 ---------- */
  window.addEventListener('resize', resize);

  stage.addEventListener(
    'pointermove',
    function (e) {
      const rect = stage.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    },
    { passive: true }
  );

  stage.addEventListener('pointerleave', function () {
    pointer.active = false;
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      paused = true;
      window.cancelAnimationFrame(animationFrame);
    } else if (!reducedMotion && particles.length) {
      paused = false;
      loop();
    }
  });

  resize();
  sampleFromSVG();
})();
