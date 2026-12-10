// 圣诞来信开场动画：连续拆封、信纸牵引、贺卡展开与纵深粒子树。
// 本实现为原创代码；只借鉴镜头节奏，不复制 Dear You 的代码或美术素材。
const root = document.getElementById('letterIntro');
const envelope = document.getElementById('letterEnvelope');
const card = document.getElementById('letterCard');
const prompt = document.getElementById('letterPrompt');
const skip = document.getElementById('letterSkip');
const canvas = document.getElementById('letterParticleCanvas');
const ctx = canvas?.getContext('2d', { alpha: true });

if (root && envelope && card && prompt && skip && canvas && ctx) {
  let started = false;
  let finished = false;
  let raf = 0;
  let particles = [];
  let startAt = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = new Set();
  const duration = reduced ? 900 : 4300;
  const after = (fn, ms) => {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, reduced ? Math.min(ms, 80) : ms);
    timers.add(id);
  };
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function makeParticles() {
    const w = innerWidth, h = innerHeight;
    const count = Math.min(1500, Math.max(780, Math.floor(w * h / 390)));
    const palette = ['#f5e7c5', '#d9bd82', '#fff5dc', '#b5c9a8', '#d99b78'];
    particles = Array.from({ length: count }, (_, i) => {
      // 在圆锥表面与内部取样，形成有厚度的三维树体。
      const v = Math.pow(Math.random(), .72);
      const angle = Math.random() * Math.PI * 2;
      const radius = (1 - v) * (.48 + Math.random() * .48);
      const strand = i % 5 === 0;
      return {
        angle, radius, v,
        phase: Math.random() * Math.PI * 2,
        speed: .35 + Math.random() * .8,
        delay: Math.random() * .23,
        size: strand ? 1.15 + Math.random() * 1.2 : .45 + Math.random() * 1.05,
        color: palette[i % palette.length],
        twinkle: Math.random() * Math.PI * 2
      };
    });
  }

  function draw(now) {
    const w = innerWidth, h = innerHeight;
    const elapsed = (now - startAt) / duration;
    const progress = smooth(elapsed);
    const settle = smooth((elapsed - .68) / .32);
    ctx.clearRect(0, 0, w, h);

    // 轻微的镜头推进：粒子从贺卡中心向外旋出，再在空间中汇成树。
    const centerX = w * .5;
    const centerY = h * .535;
    const treeH = Math.min(h * .58, 470);
    const baseY = centerY + treeH * .48;
    const rot = elapsed * 1.15;
    const perspective = Math.min(w, h) * 1.9;

    for (const p of particles) {
      const local = smooth((elapsed - p.delay * .45) / .76);
      const orbit = (1 - local) * (1.7 + p.radius * 2.1);
      const a = p.angle + rot * p.speed + orbit * 2.2;
      const x3 = Math.cos(a) * p.radius * (1 - p.v) * 2.25;
      const z3 = Math.sin(a) * p.radius * (1 - p.v) * 2.25;
      const y3 = (p.v - .5) * 2;
      const spiralA = p.angle + p.v * Math.PI * 11 + rot * .25;
      const spiralR = (1 - p.v) * .98;
      const tx = Math.cos(spiralA) * spiralR;
      const tz = Math.sin(spiralA) * spiralR;
      const treeX = x3 * (1 - settle) + tx * settle;
      const treeZ = z3 * (1 - settle) + tz * settle;
      const treeY = y3;
      const depth = perspective / (perspective + treeZ * 85);
      const spread = (1 - local) * Math.min(w * .34, 175);
      const sourceX = centerX + Math.cos(a * .8 + p.phase) * spread;
      const sourceY = centerY + Math.sin(a + p.phase) * spread * .56;
      const targetX = centerX + treeX * treeH * .43 * depth;
      const targetY = baseY - (treeY + 1) * treeH * .5;
      const x = sourceX * (1 - local) + targetX * local;
      const y = sourceY * (1 - local) + targetY * local - Math.sin(local * Math.PI) * 58;
      const twinkle = .55 + .45 * Math.sin(now * .0032 + p.twinkle);
      const alpha = (.2 + .8 * local) * twinkle;
      const size = p.size * (.65 + depth * .55) * (.7 + local * .3);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 3 + size * 4;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // 螺旋光带在树体外围绕行，逐渐收束成树身的流光纹理。
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let strand = 0; strand < 3; strand++) {
      ctx.beginPath();
      for (let j = 0; j <= 150; j++) {
        const v = j / 150;
        const a = v * Math.PI * 10 + rot * (strand % 2 ? -.18 : .18) + strand * 2.1;
        const r = (1 - v) * treeH * .43 * (1 + .035 * Math.sin(now * .001 + v * 30));
        const x = centerX + Math.cos(a) * r * settle;
        const y = baseY - v * treeH;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strand === 1 ? 'rgba(244,220,166,.17)' : 'rgba(211,190,139,.11)';
      ctx.lineWidth = strand === 1 ? 1.2 : .8;
      ctx.shadowColor = '#e9d29c';
      ctx.shadowBlur = 10;
      ctx.stroke();
    }
    ctx.restore();

    // 树顶星在粒子树收束后点亮。
    const star = smooth((elapsed - .72) / .2);
    if (star > 0) {
      ctx.save();
      ctx.globalAlpha = star;
      ctx.translate(centerX, baseY - treeH - 13);
      ctx.rotate(Math.sin(now * .00065) * .06);
      ctx.fillStyle = '#fff0c8';
      ctx.shadowColor = '#f3d28c';
      ctx.shadowBlur = 26;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5;
        const r = k % 2 ? 4 : 13;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    if (elapsed < 1) raf = requestAnimationFrame(draw);
    else after(finish, reduced ? 180 : 1150);
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    for (const id of timers) clearTimeout(id);
    timers.clear();
    root.classList.add('is-finished');
    after(() => root.remove(), 1450);
  }

  function begin() {
    if (started || finished) return;
    started = true;
    root.classList.add('is-opening');
    prompt.textContent = '信笺正在从冬日的光里醒来…';
    // 第一镜头：翻盖打开，信纸从信封中缓缓抽出。
    after(() => root.classList.add('is-lifting'), 260);
    // 同一张信纸持续上升并放大，视觉上接续为展开的贺卡。
    after(() => {
      root.classList.add('is-card');
      card.setAttribute('aria-hidden', 'false');
    }, reduced ? 120 : 1420);
    // 贺卡停留后，卡面光点向外逸散并在纵深空间中盘旋成树。
    after(() => {
      root.classList.add('is-particles');
      makeParticles();
      startAt = performance.now();
      raf = requestAnimationFrame(draw);
    }, reduced ? 220 : 3150);
  }

  envelope.addEventListener('click', begin);
  envelope.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); begin(); }
  });
  skip.addEventListener('click', finish);
}
