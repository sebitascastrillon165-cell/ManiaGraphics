import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const FOV = 34;
const MAX_DIM = 2.4;

const deg = (d) => THREE.MathUtils.degToRad(d);

function roundedRectShape(w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + w - radius, y);
  s.quadraticCurveTo(x + w, y, x + w, y + radius);
  s.lineTo(x + w, y + h - radius);
  s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  s.lineTo(x + radius, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function roundedPath(w, h, r) {
  const path = new THREE.Path();
  const radius = Math.min(r, w / 2, h / 2);
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + radius, y);
  path.lineTo(x + w - radius, y);
  path.quadraticCurveTo(x + w, y, x + w, y + radius);
  path.lineTo(x + w, y + h - radius);
  path.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  path.lineTo(x + radius, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - radius);
  path.lineTo(x, y + radius);
  path.quadraticCurveTo(x, y, x + radius, y);
  return path;
}

function roundedPlaneGeo(w, h, r) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 12);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + w / 2) / w, (y + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

function roundedExtrudeGeo(w, h, r, depth, bevel = 0.02) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function frameExtrudeGeo(w, h, r, holeW, holeH, depth, bevel = 0.014) {
  const shape = roundedRectShape(w, h, r);
  shape.holes.push(roundedPath(holeW, holeH, 0.02));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 12
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function add(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function fallbackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#7c3aed'); g.addColorStop(0.5, '#ec4899'); g.addColorStop(1, '#f59e0b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 92px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MANÍA', 256, 290);
  ctx.font = '700 28px Arial, sans-serif'; ctx.fillText('GRAPHICS', 256, 342);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMug(group, M, C) {
  const bodyMat = new THREE.MeshStandardMaterial({ color: C.base, roughness: 0.32, metalness: 0.06 });
  const innerMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(C.base).lerp(new THREE.Color('#2a170d'), 0.62), roughness: 0.75 });
  add(group, new THREE.CylinderGeometry(0.9, 0.8, 1.62, 64), bodyMat, [0, 0, 0]);
  add(group, new THREE.TorusGeometry(0.895, 0.052, 16, 64), bodyMat, [0, 0.81, 0], [Math.PI / 2, 0, 0]);
  add(group, new THREE.CircleGeometry(0.825, 48), innerMat, [0, 0.8, 0], [-Math.PI / 2, 0, 0]);
  add(group, new THREE.TorusGeometry(0.5, 0.105, 20, 48, Math.PI * 1.5), bodyMat, [1.14, 0.02, 0], [0, 0, deg(-135)]);
  add(group, new THREE.CylinderGeometry(0.899, 0.819, 1.3, 48, 1, true, -0.8, 1.6), M, [0, 0.02, 0]);
}

function buildFrame(group, M, C) {
  const frameMat = new THREE.MeshStandardMaterial({ color: C.base, roughness: 0.5, metalness: 0.1 });
  add(group, frameExtrudeGeo(2.2, 2.75, 0.05, 1.86, 2.41, 0.16), frameMat, [0, 0, 0]);
  add(group, roundedExtrudeGeo(2.14, 2.69, 0.03, 0.05, 0.01), new THREE.MeshStandardMaterial({ color: '#2a211b', roughness: 0.8 }), [0, 0, -0.075]);
  add(group, roundedPlaneGeo(1.9, 2.45, 0.02), new THREE.MeshStandardMaterial({ color: '#fbf8f2', roughness: 0.92 }), [0, 0, 0.078]);
  add(group, roundedPlaneGeo(1.62, 1.62, 0.02), M, [0, 0.02, 0.083]);
}

function buildPhoto(group, M, C) {
  const paperMat = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.62, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: C.base, roughness: 0.62, metalness: 0.04 });
  add(group, roundedExtrudeGeo(2.16, 2.16, 0.05, 0.08, 0.02), paperMat, [0, 0, 0]);
  add(group, roundedPlaneGeo(1.94, 1.94, 0.03), M, [0, 0, 0.067]);
  add(group, roundedExtrudeGeo(1.8, 0.15, 0.05, 0.36, 0.02), woodMat, [0, -1.09, 0.06]);
  add(group, new THREE.BoxGeometry(0.14, 1.45, 0.08), woodMat, [0, -0.42, -0.24], [-0.29, 0, 0]);
  add(group, roundedExtrudeGeo(1.8, 0.1, 0.04, 0.3, 0.02), woodMat, [0, 1.08, 0.0]);
}

function buildHoodie(group, M, C) {
  const baseColor = new THREE.Color(C.base);
  const cloth = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.93, metalness: 0.0 });
  const dark = new THREE.MeshStandardMaterial({ color: baseColor.clone().multiplyScalar(0.8), roughness: 0.95, metalness: 0.0 });
  const string = new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.8 });

  add(group, new THREE.CapsuleGeometry(0.62, 1.0, 8, 28), cloth, [0, 0.05, 0], [0, 0, 0], [1.1, 1, 0.54]);
  add(group, new THREE.CapsuleGeometry(0.25, 0.92, 6, 18), cloth, [-0.86, 0.3, 0], [0, 0, -0.68]);
  add(group, new THREE.CapsuleGeometry(0.25, 0.92, 6, 18), cloth, [0.86, 0.3, 0], [0, 0, 0.68]);
  add(group, new THREE.CylinderGeometry(0.262, 0.262, 0.16, 20), dark, [-1.25, -0.22, 0], [0, 0, -0.68]);
  add(group, new THREE.CylinderGeometry(0.262, 0.262, 0.16, 20), dark, [1.25, -0.22, 0], [0, 0, 0.68]);
  add(group, new THREE.CylinderGeometry(0.6, 0.62, 0.15, 28), dark, [0, -1.0, 0], [0, 0, 0], [1.1, 1, 0.54]);

  add(group, new THREE.SphereGeometry(0.5, 24, 16), cloth, [0, 0.98, -0.2], [0, 0, 0], [1.26, 0.74, 0.72]);
  add(group, new THREE.TorusGeometry(0.43, 0.085, 12, 36), dark, [0, 0.86, 0.04], [Math.PI / 2, 0, 0], [1.14, 1, 0.78]);
  add(group, new THREE.CylinderGeometry(0.017, 0.017, 0.46, 8), string, [-0.17, 0.52, 0.36], [0.06, 0, 0]);
  add(group, new THREE.CylinderGeometry(0.017, 0.017, 0.46, 8), string, [0.17, 0.52, 0.36], [0.06, 0, 0]);
  add(group, new THREE.CylinderGeometry(0.026, 0.026, 0.08, 8), new THREE.MeshStandardMaterial({ color: '#d4c9b8', metalness: 0.5, roughness: 0.3 }), [-0.17, 0.27, 0.375]);
  add(group, new THREE.CylinderGeometry(0.026, 0.026, 0.08, 8), new THREE.MeshStandardMaterial({ color: '#d4c9b8', metalness: 0.5, roughness: 0.3 }), [0.17, 0.27, 0.375]);

  add(group, roundedExtrudeGeo(0.84, 0.44, 0.11, 0.035, 0.012), dark, [0, -0.44, 0.33]);
  const decal = add(group, new THREE.CylinderGeometry(0.632, 0.632, 0.78, 36, 1, true, -0.62, 1.24), M, [0, 0.24, 0], [0, 0, 0], [1.1, 1, 0.54]);
  decal.castShadow = false;
}

function buildSticker(group, M, C) {
  const vinyl = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28, metalness: 0.03 });
  const artMat = M.clone();
  artMat.roughness = 0.3;

  const back = new THREE.Group();
  add(back, roundedExtrudeGeo(1.3, 1.3, 0.22, 0.035, 0.014), vinyl, [0, 0, 0]);
  add(back, roundedPlaneGeo(1.11, 1.11, 0.16), artMat, [0, 0, 0.034]);
  back.position.set(-0.68, -0.44, -0.18);
  back.rotation.set(0, 0.35, 0.26);
  group.add(back);

  add(group, roundedExtrudeGeo(2.08, 2.08, 0.34, 0.045, 0.018), vinyl, [0, 0, 0.1]);
  add(group, roundedPlaneGeo(1.82, 1.82, 0.27), artMat, [0, 0, 0.163]);
  add(group, new THREE.TorusGeometry(1.02, 0.022, 10, 64), new THREE.MeshStandardMaterial({ color: C.base, roughness: 0.3, metalness: 0.05, transparent: true, opacity: 0.55 }), [0, 0, 0.1]);
}

function buildMoto(group, M, C) {
  const base = new THREE.Color(C.base);
  const bodyMat = new THREE.MeshStandardMaterial({ color: base, roughness: 0.3, metalness: 0.45 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#272b36', roughness: 0.38, metalness: 0.65 });
  const black = new THREE.MeshStandardMaterial({ color: '#12141b', roughness: 0.85, metalness: 0.1 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d4a017', roughness: 0.3, metalness: 0.8 });
  const glow = new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#fde68a', emissiveIntensity: 1.4, roughness: 0.2 });
  const screen = new THREE.MeshStandardMaterial({ color: '#bfe3ff', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.5 });

  for (const x of [-0.9, 0.92]) {
    add(group, new THREE.TorusGeometry(0.42, 0.105, 16, 40), black, [x, -0.62, 0]);
    add(group, new THREE.TorusGeometry(0.27, 0.035, 12, 32), chrome, [x, -0.62, 0]);
    add(group, new THREE.CylinderGeometry(0.12, 0.12, 0.15, 20), darkMetal, [x, -0.62, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 5; i++) {
      add(group, new THREE.BoxGeometry(0.045, 0.5, 0.025), chrome, [x, -0.62, 0], [0, 0, (i * Math.PI) / 5]);
    }
  }

  add(group, new THREE.BoxGeometry(0.7, 0.42, 0.34), darkMetal, [-0.12, -0.2, 0]);
  add(group, new THREE.CylinderGeometry(0.17, 0.17, 0.42, 20), chrome, [-0.34, -0.25, 0.1], [Math.PI / 2, 0, 0]);
  add(group, new THREE.CylinderGeometry(0.08, 0.11, 0.58, 16), chrome, [-0.62, -0.32, 0.22], [0, 0, deg(78)]);

  add(group, new THREE.CylinderGeometry(0.04, 0.04, 1.02, 12), gold, [0.77, -0.1, 0.14], [0, 0, 0.28]);
  add(group, new THREE.CylinderGeometry(0.04, 0.04, 1.02, 12), gold, [0.77, -0.1, -0.14], [0, 0, 0.28]);
  add(group, new THREE.BoxGeometry(0.1, 0.16, 0.42), darkMetal, [0.63, 0.44, 0]);

  add(group, new THREE.SphereGeometry(0.46, 28, 18), bodyMat, [0.12, 0.42, 0], [0, 0, 0], [1.28, 0.74, 0.86]);
  add(group, new THREE.SphereGeometry(0.34, 24, 16), bodyMat, [-0.76, 0.5, 0], [0, 0, 0], [1.0, 0.55, 0.72]);
  add(group, new THREE.BoxGeometry(0.74, 0.13, 0.32), black, [-0.42, 0.46, 0], [0, 0, -0.07]);
  add(group, new THREE.BoxGeometry(0.8, 0.075, 0.2), darkMetal, [-0.48, 0.24, 0], [0, 0, 0.2]);
  add(group, new THREE.BoxGeometry(0.12, 0.5, 0.26), bodyMat, [0.52, 0.12, 0], [0, 0, 0.42]);

  add(group, new THREE.CylinderGeometry(0.028, 0.028, 0.58, 12), black, [0.56, 0.62, 0], [Math.PI / 2, 0, 0]);
  add(group, new THREE.CylinderGeometry(0.04, 0.04, 0.1, 12), darkMetal, [0.56, 0.62, 0.29], [Math.PI / 2, 0, 0]);
  add(group, new THREE.CylinderGeometry(0.04, 0.04, 0.1, 12), darkMetal, [0.56, 0.62, -0.29], [Math.PI / 2, 0, 0]);
  add(group, new THREE.SphereGeometry(0.17, 20, 14), glow, [0.94, 0.34, 0], [0, 0, 0], [0.6, 0.9, 1.05]);
  const shield = add(group, new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), screen, [0.68, 0.58, 0], [0, 0, -0.5], [1.25, 0.85, 0.86]);
  shield.castShadow = false;

  const artMat = M.clone();
  artMat.roughness = 0.36;
  add(group, roundedPlaneGeo(0.62, 0.5, 0.09), artMat, [0.12, 0.46, 0.407], [-0.1, 0, 0]);
  add(group, roundedPlaneGeo(0.62, 0.5, 0.09), artMat, [0.12, 0.46, -0.407], [0.1, Math.PI, 0]);
}

function buildRelief(group, M, C) {
  const baseMat = new THREE.MeshStandardMaterial({ color: C.base, roughness: 0.42, metalness: 0.14 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d7dce5', roughness: 0.25, metalness: 0.9 });
  add(group, roundedExtrudeGeo(1.72, 1.72, 0.36, 0.22, 0.045), baseMat, [0, -0.12, 0]);
  add(group, roundedPlaneGeo(1.46, 1.46, 0.28), M, [0, -0.12, 0.163]);
  add(group, new THREE.TorusGeometry(0.19, 0.05, 14, 36), chrome, [0, 1.02, 0]);
  add(group, new THREE.TorusGeometry(0.11, 0.025, 10, 28), baseMat, [0, 0.86, 0], [Math.PI / 2, 0, 0]);
}

/**
 * Crea un visor 3D interactivo con Three.js para un producto de Manía Graphics.
 * @param {HTMLElement} container contenedor visible con dimensiones
 * @param {object} product producto (image_url, model_type, model_color)
 * @param {{reducedMotion?: boolean}} options
 */
export async function createViewer(container, product, options = {}) {
  if (!container) throw new Error('Contenedor 3D no válido');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.classList.add('viewer-canvas');
  renderer.domElement.setAttribute('aria-label', `Modelo 3D de ${product.name}. Arrastra para girar y usa la rueda para acercar.`);
  renderer.domElement.setAttribute('role', 'img');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x9a8bbd, 1.25);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(4.5, 7.5, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 22;
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0006;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffd9f0, 1.0);
  fill.position.set(-5, 2.5, -3.5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xbfe0ff, 0.8);
  rim.position.set(-2, 4, 4.5);
  scene.add(rim);

  const loader = new THREE.TextureLoader();
  let texture;
  try {
    texture = await loader.loadAsync(product.image_url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  } catch (_) {
    texture = fallbackTexture();
  }

  const materials = {
    art: new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5, metalness: 0.02 })
  };
  const colors = { base: product.model_color || '#ffffff' };
  const model = new THREE.Group();
  const builders = {
    mug: buildMug, frame: buildFrame, photo: buildPhoto, hoodie: buildHoodie,
    sticker: buildSticker, moto: buildMoto, relief: buildRelief
  };
  const builder = builders[product.model_type] || buildFrame;
  builder(model, materials.art, colors);
  scene.add(model);

  // Normalizar tamaño y apoyar sobre la plataforma
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = MAX_DIM / Math.max(size.x, size.y, size.z, 0.001);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -minY(box) * scale, -center.z * scale);
  model.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(model);
  const finalSize = finalBox.getSize(new THREE.Vector3());
  const height = finalSize.y;

  const platformRadius = Math.max(1.25, Math.min(2.35, Math.max(finalSize.x, finalSize.z) * 0.62));
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(platformRadius, platformRadius * 1.02, 0.08, 64),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.04, transparent: true, opacity: 0.82 })
  );
  platform.position.y = -0.04;
  platform.receiveShadow = true;
  scene.add(platform);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(platformRadius * 0.93, 0.018, 12, 80),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(product.model_color || '#7c3aed').lerp(new THREE.Color('#ec4899'), 0.5), transparent: true, opacity: 0.35 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.006;
  scene.add(ring);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.085;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.rotateSpeed = 0.85;
  controls.zoomSpeed = 0.8;
  controls.minPolarAngle = deg(12);
  controls.maxPolarAngle = deg(96);

  const radius = Math.max(1.1, new THREE.Vector3(finalSize.x, height, finalSize.z).length() / 2);
  const distance = radius / Math.sin(deg(FOV / 2));
  const target = new THREE.Vector3(0, height * 0.48, 0);
  const homePosition = new THREE.Vector3(0.42, 0.34, 0.84).normalize().multiplyScalar(distance).add(target);
  camera.position.copy(homePosition);
  camera.near = Math.max(0.1, distance - radius * 3);
  camera.far = distance + radius * 8;
  camera.updateProjectionMatrix();
  controls.target.copy(target);
  controls.minDistance = radius * 1.2;
  controls.maxDistance = radius * 4.4;
  controls.autoRotate = !options.reducedMotion;
  controls.autoRotateSpeed = 2.4;
  controls.update();

  let raf = 0;
  let disposed = false;
  let frame = 0;
  const render = () => {
    if (disposed) return;
    raf = requestAnimationFrame(render);
    controls.update();
    renderer.render(scene, camera);
    frame += 1;
  };

  const resize = () => {
    if (disposed) return;
    const w = container.clientWidth || 320;
    const h = container.clientHeight || 320;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  render();

  return {
    get canvas() { return renderer.domElement; },
    get frames() { return frame; },
    get autoRotate() { return controls.autoRotate; },
    setAutoRotate(value) {
      controls.autoRotate = Boolean(value);
      return controls.autoRotate;
    },
    toggleAutoRotate() {
      controls.autoRotate = !controls.autoRotate;
      return controls.autoRotate;
    },
    resetView() {
      camera.position.copy(homePosition);
      controls.target.copy(target);
      controls.update();
    },
    zoom(factor) {
      const offset = camera.position.clone().sub(controls.target);
      const nextLength = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(offset.setLength(nextLength));
      controls.update();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            for (const value of Object.values(m)) {
              if (value && value.isTexture) value.dispose();
            }
            m.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.forceContextLoss) {
        try { renderer.forceContextLoss(); } catch (_) { /* sin contexto */ }
      }
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };
}

function minY(box) {
  return box.min.y;
}

export const MODEL_LABELS = {
  mug: 'Mug 3D',
  frame: 'Cuadro 3D',
  photo: 'Fotografía 3D',
  hoodie: 'Buzo 3D',
  sticker: 'Calcomanía 3D',
  moto: 'Diseño para moto 3D',
  relief: 'Diseño 3D'
};
