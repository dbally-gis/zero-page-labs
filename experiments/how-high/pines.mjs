// Decorative layer only. The SVG owns the flight, scales and controls.
import * as T from '../maritime/vendor/three-0.160.1.module.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const foliage = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });

// One mesh per fir. A tapered leader carries irregular whorls of branches.
// Each branch has a shaded core and separate sun-catching sprays at its edges.
function fir(seed) {
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const positions = [], colors = [];
  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  for (let i = 0; i < 9; i++) {
    const base = angle => [.012 * Math.cos(angle), 0, .012 * Math.sin(angle)];
    triangle(base(i * 2 * Math.PI / 9), [0, 1, 0], base((i+1) * 2 * Math.PI / 9), new T.Color(0x74503a));
  }
  for (let i = 0; i < 170; i++) {
    const h = .16 + .84 * i / 170;
    const a = i * 2.4 + rand() * .45;
    const length = (.014 + .21 * (1-h)) * (.62 + .48 * rand());
    const slope = rand() * .45 - .16;
    const green = new T.Color().setHSL(.23 + rand() * .075, .35 + rand() * .25, .052 + rand() * .075 + h * .044);
    function point(t, side, rise) {
      const x = length * t, z = length * side;
      return [x * Math.cos(a) - z * Math.sin(a), h + length * (rise - t * slope), x * Math.sin(a) + z * Math.cos(a)];
    }
    const root = point(0, 0, 0), tip = point(1, 0, .06);
    for (const side of [-1, 1]) {
      const edge = point(.46, side * .22, -.09);
      triangle(root, tip, edge, green);
      for (let j = 0; j < 12; j++) {
        const t = j / 14, reach = (.14 + rand() * .28) * (1 - t);
        const bud = point(t + .22, side * reach, rand() * .24 - .12);
        triangle(point(t, 0, .02), point(t + .29, side * .08, -.05), bud,
          green.clone().multiplyScalar(.6 + rand() * 1.15));
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function forest(canvas, gl) {
  const svg = canvas.nextElementSibling;
  const tall = svg.id === 'sky';
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera();
  camera.position.set(0, 180, 1000);
  camera.lookAt(0, 0, 0);
  camera.far = 2500;
  const sun = new T.DirectionalLight(0xffe5a3, 3.3);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -520, right: 520, top: 550, bottom: -550, far: 1900 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = .9;
  scene.add(sun, new T.HemisphereLight(0xcde8ff, 0x988049, 1.65));
  const meadow = new T.Mesh(new T.PlaneGeometry(1400, 1600), new T.ShadowMaterial({ opacity: .34, color: 0x13291b }));
  meadow.rotation.x = -Math.PI / 2;
  meadow.receiveShadow = true;
  scene.add(meadow);

  // Distance from the nearest frame edge, height, depth. Keep the flight lane open.
  const layout = tall
    ? [[95,148,-46], [55,256,-23], [14,432,12], [-12,136,-35]]
    : [[52,92,-18], [18,175,6], [-49,114,-24], [-8,202,14]];
  const trees = layout.map(([edge, height, depth], i) => {
    const tree = new T.Mesh(fir(73 + i), foliage.clone());
    // Bend the crown more than the trunk. Use the same deformation in the
    // depth pass so the shadow follows each gust.
    const bend = { value: 0 };
    tree.userData.bend = bend;
    tree.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    for (const material of [tree.material, tree.customDepthMaterial]) {
      material.onBeforeCompile = shader => {
        shader.uniforms.bend = bend;
        shader.vertexShader = 'uniform float bend;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.x += bend * position.y * position.y;'
        );
      };
    }
    tree.scale.setScalar(height);
    tree.castShadow = tree.receiveShadow = true;
    tree.position.z = depth;
    scene.add(tree);
    return tree;
  });

  let active = false, frame = 0, last = -Infinity, breeze = 0;
  function draw(now) {
    frame = 0;
    if (!active || document.hidden || gl.isContextLost()) return;
    const still = reduced.matches;
    if (!still) frame = requestAnimationFrame(draw);
    if (!still && now - last < 40) return;
    last = now;
    const { width, height } = svg.viewBox.baseVal;
    const ground = tall ? 780 : 372;
    const scale = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    Object.assign(camera, { left: 0, right: width, top: ground, bottom: ground - height });
    camera.updateProjectionMatrix();
    const t = still ? 0 : now / 1000;
    const wind = Number(svg.dataset.breeze ?? 7);
    breeze += (wind - breeze) * (still ? 1 : .1);
    const light = Math.sin(t * .49);
    sun.position.set(-540, 760 + 55 * light, -175 + 85 * light);
    sun.intensity = 3.35 + .4 * light;
    trees.forEach((tree, i) => {
      const edge = layout[i][0];
      tree.position.x = edge < 0 ? width + edge : edge;
      const phase = t * 1.85 - tree.position.x * .009 + i * .37;
      const gust = .65 + .56 * Math.sin(phase) + .25 * Math.sin(phase * 2.31);
      tree.userData.bend.value = breeze * .0065 * gust;
      tree.rotation.y = .035 * Math.sin(phase);
    });
    renderer.render(scene, camera);
    canvas.parentElement.classList.add('live');
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = -Infinity;
    if (active && !document.hidden) frame = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  new ResizeObserver(refresh).observe(canvas);
  new MutationObserver(refresh).observe(svg, { attributes: true, attributeFilter: ['data-breeze', 'viewBox'] });
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  canvas.addEventListener('webglcontextlost', () => canvas.parentElement.classList.remove('live'));
  canvas.addEventListener('webglcontextrestored', refresh);
}

for (const canvas of document.querySelectorAll('.woodland canvas')) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (gl) forest(canvas, gl);
}
