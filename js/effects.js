// 星钻圣诞树 · 领航星碎钻火花与圣诞愿望星
import * as THREE from 'three';
import { TREE_BASE_Y, TREE_HEIGHT, TREE_BASE_R, THEMES } from './config.js';

const GEM_SPARK_VERT = `
  attribute float aLife;
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vLife;
  varying float vTwinkle;
  void main() {
    vColor = color;
    vLife = clamp(aLife, 0.0, 1.0);
    vTwinkle = 0.5 + 0.5 * sin(uTime * 9.0 + aPhase);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float pop = sin(min(1.0, vLife * 1.45) * 1.5707);
    gl_PointSize = vLife > 0.01 ? clamp(aSize * (0.68 + 0.56 * vTwinkle) * pop * uPixelRatio * (26.0 / max(1.0, -mv.z)), 1.3, 18.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }
`;

const GEM_SPARK_FRAG = `
  varying vec3 vColor;
  varying float vLife;
  varying float vTwinkle;
  void main() {
    if (vLife < 0.01) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 40.0);
    float cH = exp(-abs(uv.y) * 42.0) * exp(-abs(uv.x) * 6.4);
    float cV = exp(-abs(uv.x) * 42.0) * exp(-abs(uv.y) * 6.4);
    float shape = clamp(core + (cH + cV) * (0.58 + 0.52 * vTwinkle), 0.0, 1.0);
    vec3 col = mix(vColor, vec3(1.0), clamp(core * 0.55 + vTwinkle * 0.22, 0.0, 0.92));
    gl_FragColor = vec4(col, shape * pow(vLife, 0.72));
  }
`;

function createSparkPool(parent, maxCount, dpr) {
  const pos = new Float32Array(maxCount * 3);
  const vel = new Float32Array(maxCount * 3);
  const col = new Float32Array(maxCount * 3);
  const life = new Float32Array(maxCount);
  const maxLife = new Float32Array(maxCount);
  const size = new Float32Array(maxCount);
  const phase = Float32Array.from({ length: maxCount }, () => Math.random() * Math.PI * 2);
  let cursor = 0;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: GEM_SPARK_VERT, fragmentShader: GEM_SPARK_FRAG,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: dpr } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
  });
  parent.add(new THREE.Points(geo, mat));

  const tmpC = new THREE.Color();
  function spawnOne(x, y, z, vx, vy, vz, hex, sz, dur) {
    const idx = cursor;
    cursor = (cursor + 1) % maxCount;
    const i3 = idx * 3;
    pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
    vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
    tmpC.set(hex);
    col[i3] = tmpC.r; col[i3 + 1] = tmpC.g; col[i3 + 2] = tmpC.b;
    size[idx] = sz; maxLife[idx] = dur; life[idx] = 1.0;
  }

  function step(dt, elapsed, gravity, drag) {
    mat.uniforms.uTime.value = elapsed;
    let active = false;
    for (let i = 0; i < maxCount; i++) {
      if (life[i] <= 0) continue;
      active = true;
      life[i] -= dt / (maxLife[i] || 1);
      if (life[i] < 0) life[i] = 0;
      const i3 = i * 3;
      vel[i3] *= drag;
      vel[i3 + 1] = vel[i3 + 1] * drag - dt * gravity;
      vel[i3 + 2] *= drag;
      pos[i3] += vel[i3] * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      pos[i3 + 2] += vel[i3 + 2] * dt;
    }
    if (active) {
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      geo.attributes.aLife.needsUpdate = true;
      geo.attributes.aSize.needsUpdate = true;
    }
  }

  function clear() { life.fill(0); geo.attributes.aLife.needsUpdate = true; }
  return { spawnOne, step, clear };
}

export function createStarEffects(root, scene, starTex) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let activeThemeKey = 'silver';

  // 1. 领航星主体 + 碎钻炸裂火花池
  const leadSpriteMat = new THREE.SpriteMaterial({
    map: starTex, color: 0xffffff, transparent: true, opacity: 1,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const leadSprite = new THREE.Sprite(leadSpriteMat);
  leadSprite.scale.set(2.4, 2.4, 1);
  root.add(leadSprite);

  const leadPool = createSparkPool(root, 900, dpr);

  function emitSparkBurst(x, y, z, count, speedMul = 1.0, upward = 0.0) {
    const palette = THEMES[activeThemeKey].treeColors;
    for (let k = 0; k < count; k++) {
      const u = Math.random() * Math.PI * 2, v = Math.acos(2 * Math.random() - 1);
      const sp = (0.45 + Math.random() * 1.85) * speedMul;
      leadPool.spawnOne(
        x + (Math.random() - 0.5) * 0.14, y + (Math.random() - 0.5) * 0.14, z + (Math.random() - 0.5) * 0.14,
        Math.sin(v) * Math.cos(u) * sp, Math.cos(v) * sp * 0.85 + upward, Math.sin(v) * Math.sin(u) * sp,
        palette[Math.floor(Math.random() * palette.length)], 2.4 + Math.random() * 4.8, 0.65 + Math.random() * 0.9
      );
    }
  }

  function resetTrail() { leadPool.clear(); leadSprite.visible = false; }

  function updateLeadStar(p, visible, fadeOut, emitNow) {
    leadSprite.visible = visible;
    if (!visible) return;
    const h = Math.max(0, Math.min(1, p));
    const y = TREE_BASE_Y + h * (TREE_HEIGHT + 0.52);
    const r = Math.max(0, (1 - h) * (TREE_BASE_R * 1.07));
    const angle = h * Math.PI * 2 * 5.5;
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
    leadSprite.position.set(x, y, z);
    leadSpriteMat.opacity = fadeOut;
    leadSprite.scale.setScalar(2.0 + 0.9 * Math.sin(h * Math.PI));
    if (emitNow) emitSparkBurst(x, y, z, 11, 1.05, 0.25);
  }


  // 2. 许愿流星
  const wishMeteors = [];
  function launchWishStar(themeKey) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: starTex, color: THEMES[themeKey].starTint, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sp.scale.set(1.5, 1.5, 1);
    root.add(sp);
    wishMeteors.push({ mesh: sp, t: 0 });
  }

  function updateTransients(dt, elapsed) {
    leadPool.step(dt, elapsed, 1.45, 0.975);

    // 推动许愿流星
    for (let i = wishMeteors.length - 1; i >= 0; i--) {
      const w = wishMeteors[i];
      w.t += dt * 0.48;
      const rad = (1 - w.t) * (TREE_BASE_R * 1.25), ang = w.t * Math.PI * 2 * 3.5;
      const wx = Math.cos(ang) * rad, wy = TREE_BASE_Y + w.t * (TREE_HEIGHT + 0.55), wz = Math.sin(ang) * rad;
      w.mesh.position.set(wx, wy, wz);
      if (Math.random() < 0.65) emitSparkBurst(wx, wy, wz, 3, 0.65, 0.15);
      if (w.t >= 1) {
        emitSparkBurst(0, TREE_BASE_Y + TREE_HEIGHT + 0.52, 0, 95, 1.65, 0.35);
        root.remove(w.mesh); w.mesh.material.dispose(); wishMeteors.splice(i, 1);
      }
    }
  }

  function setEffectTheme(key, th) {
    activeThemeKey = key;
    leadSpriteMat.color.set(th.starTint);
  }

  return {
    resetTrail, updateLeadStar, emitSparkBurst, launchWishStar,
    updateTransients, setEffectTheme,
  };
}
