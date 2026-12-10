// 原创圣诞来信开场动画：信封拆封、贺卡展开、光粒子汇聚成树。
// 本模块独立于 Three.js 主场景，不复用第三方项目代码或美术素材。
const root = document.getElementById('letterIntro');
const envelope = document.getElementById('letterEnvelope');
const card = document.getElementById('letterCard');
const prompt = document.getElementById('letterPrompt');
const skip = document.getElementById('letterSkip');
const canvas = document.getElementById('letterParticleCanvas');
const ctx = canvas?.getContext('2d');

if (root && envelope && card && prompt && skip && canvas && ctx) {
  let started = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing = reducedMotion
    ? { card: 180, particles: 520, tree: 900, hold: 250 }
    : { card: 1150, particles: 3450, tree: 3000, hold: 1050 };
  let particles = [];
  let startAt = 0;
  let raf = 0;
  const timers = [];
  const later = (fn, delay) => timers.push(window.setTimeout(fn, delay));

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  function seedParticles() {
    const w = window.innerWidth, h = window.innerHeight;
    const count = Math.min(920, Math.max(460, Math.floor(w * h / 850)));
    particles = Array.from({ length: count }, (_, i) => {
      const height = Math.random();
      const halfWidth = (1 - height) * Math.min(w * .245, 118) + 2;
      const endX = w * .5 + (Math.random() - .5) * halfWidth * 2;
      const endY = h * (.79 - height * .56) + (Math.random() - .5) * 8;
      const palette = ['#f4dfaa', '#d9bd7c', '#fff3d4', '#9ebd91', '#c77a68'];
      return {
        sx: w * (.5 + (Math.random() - .5) * .42),
        sy: h * (.44 + (Math.random() - .5) * .32),
        ex: endX, ey: endY,
        drift: (Math.random() - .5) * 46,
        delay: Math.random() * .34,
        size: i % 47 === 0 ? 2.8 + Math.random() * 1.8 : .65 + Math.random() * 1.5,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2
      };
    });
  }

  function drawTree(progress, now) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const p = easeOut(progress);
    for (const dot of particles) {
      const t = easeOut(Math.max(0, (p - dot.delay) / (1 - dot.delay)));
      const swirl = (1 - t) * Math.sin(now * .0014 + dot.phase) * dot.drift;
      const x = dot.sx + (dot.ex - dot.sx) * t + swirl;
      const y = dot.sy + (dot.ey - dot.sy) * t - Math.sin(t * Math.PI) * 42;
      const twinkle = .62 + .38 * Math.sin(now * .004 + dot.phase);
      ctx.globalAlpha = Math.min(1, .22 + t * .78) * twinkle;
      ctx.fillStyle = dot.color;
      ctx.shadowColor = dot.color;
      ctx.shadowBlur = dot.size * 5;
      ctx.beginPath();
      ctx.arc(x, y, dot.size * (.45 + .55 * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    // 树顶暖金星：粒子接近成形后缓缓亮起
    if (progress > .58) {
      const starAlpha = easeOut((progress - .58) / .3);
      const x = w * .5, y = h * .205;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(now * .0007) * .08);
      ctx.globalAlpha = starAlpha;
      ctx.fillStyle = '#fff0c5';
      ctx.shadowColor = '#f2d18c';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const r = k % 2 ? 4 : 14;
        const a = k * Math.PI / 4 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function finish() {
    cancelAnimationFrame(raf);
    timers.splice(0).forEach(window.clearTimeout);
    root.classList.add('is-finished');
    window.setTimeout(() => root.remove(), 1400);
  }

  function animate(now) {
    const progress = Math.min(1, (now - startAt) / timing.tree);
    drawTree(progress, now);
    if (progress < 1) raf = requestAnimationFrame(animate);
    else {
      // 粒子树完整停留片刻，再揭开下方的 3D 星钻圣诞树。
      later(finish, timing.hold);
    }
  }

  function begin() {
    if (started) return;
    started = true;
    root.classList.add('is-opening');
    prompt.textContent = '一封冬日来信，正在为你展开…';
    later(() => {
      root.classList.add('is-card');
      card.setAttribute('aria-hidden', 'false');
    }, timing.card);
    later(() => {
      root.classList.add('is-particles');
      seedParticles();
      startAt = performance.now();
      raf = requestAnimationFrame(animate);
    }, timing.particles);
  }

  envelope.addEventListener('click', begin);
  skip.addEventListener('click', () => {
    if (started) cancelAnimationFrame(raf);
    finish();
  });
}
