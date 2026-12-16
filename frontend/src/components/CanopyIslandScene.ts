import * as THREE from "three";

export interface CanopySceneController {
  render: (
    sp: number,
    vp: number,
    sx: number,
    sy: number,
    timeSec: number,
    landscapeAmt: number
  ) => void;
  resize: () => void;
  dispose: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function rockNoise(x: number, y: number, z: number): number {
  return (
    Math.sin(x * 1.9 + y * 1.3) * 0.36 +
    Math.cos(z * 2.1 - x * 1.4) * 0.28 +
    Math.sin((x + z) * 3.7 + y * 2.5) * 0.16 +
    Math.cos(x * 5.2 + z * 4.8) * 0.08
  );
}

/**
 * Procedural fine granite & mossy crevice bump/albedo texture.
 */
function createRockBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 14;
    const h = 1 + rand() * 6;
    const shade = Math.floor(70 + rand() * 130);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Procedural botanical Rain Tree leaf-sprig alpha texture.
 * Paints dozens of small oval leaflets along branching twigs so canopy cards look crisp and airy.
 */
function createLeafClusterTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Subtle inner twigs
  ctx.strokeStyle = "rgba(42, 34, 24, 0.7)";
  ctx.lineWidth = 2.5;
  for (let t = 0; t < 6; t++) {
    const ang = (t / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.quadraticCurveTo(
      128 + Math.cos(ang + 0.3) * 45,
      128 + Math.sin(ang + 0.3) * 45,
      128 + Math.cos(ang) * 88,
      128 + Math.sin(ang) * 88
    );
    ctx.stroke();
  }

  // Dense overlapping botanical leaflets
  for (let i = 0; i < 95; i++) {
    const r = Math.pow(rand(), 0.65) * 96;
    const a = rand() * Math.PI * 2;
    const cx = 128 + Math.cos(a) * r;
    const cy = 128 + Math.sin(a) * r;
    const lx = 11 + rand() * 14;
    const ly = 5.5 + rand() * 6.5;
    const rot = a + (rand() - 0.5) * 0.9;

    const luma = Math.floor(185 + rand() * 70);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${Math.floor(luma * 0.85)}, ${luma}, ${Math.floor(luma * 0.82)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lx, ly, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft pinnate fern frond alpha texture so ground/rim ferns look feathery, not spiky.
 */
function createFernFrondTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  // Central rachis stem
  ctx.strokeStyle = "#9ab88f";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(64, 250);
  ctx.quadraticCurveTo(66, 130, 64, 14);
  ctx.stroke();

  // Paired pinnate leaflets tapering toward tip
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const y = 236 - t * 214;
    const span = Math.sin(Math.pow(1 - t * 0.85, 0.7) * Math.PI * 0.85) * 34 + 6;
    const luma = Math.floor(175 + (1 - t) * 55);
    ctx.fillStyle = `rgb(${Math.floor(luma * 0.82)}, ${luma}, ${Math.floor(luma * 0.8)})`;

    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.translate(64 + dir * 2, y);
      ctx.rotate(dir * (0.35 - t * 0.12));
      ctx.beginPath();
      ctx.ellipse(dir * span * 0.5, 0, span * 0.52, 4.8 - t * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft Gaussian radial cloud/mist puff texture.
 */
function createMistSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, "rgba(246, 248, 247, 0.72)");
  grad.addColorStop(0.45, "rgba(232, 236, 233, 0.34)");
  grad.addColorStop(1, "rgba(223, 227, 224, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCanopyIslandScene(
  canvas: HTMLCanvasElement
): CanopySceneController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const mistColor = new THREE.Color("#dfe3e0");
  scene.background = mistColor;
  const fog = new THREE.FogExp2("#dfe3e0", 0.026);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 90);
  camera.position.set(0, 1.45, 14.4);

  // --- Lighting ---
  const ambientLight = new THREE.AmbientLight("#dfe5e1", 0.45);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight("#f7f9f7", "#32523a", 1.45);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight("#fffcf2", 1.75);
  sunLight.position.set(9, 15, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 40;
  sunLight.shadow.camera.left = -7;
  sunLight.shadow.camera.right = 7;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight("#d6e4dc", 0.72);
  rimLight.position.set(-8, 4, -8);
  scene.add(rimLight);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTex.push(t);
    return t;
  };

  const rockBump = trackTex(createRockBumpTexture());
  const leafClusterTex = trackTex(createLeafClusterTexture());
  const fernFrondTex = trackTex(createFernFrondTexture());
  const mistTex = trackTex(createMistSpriteTexture());

  // --- 1. Main Floating Granite & Moss Island ---
  const islandGroup = new THREE.Group();
  islandGroup.position.set(0, -0.58, 0);
  scene.add(islandGroup);

  const sculptRock = (radius: number, detail: number, flatTop: boolean) => {
    const geo = trackGeo(new THREE.IcosahedronGeometry(radius, detail));
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);

    const cGranite = new THREE.Color("#5a605b");
    const cDarkSlate = new THREE.Color("#313733");
    const cMossCrevice = new THREE.Color("#29472d");
    const cTopMoss = new THREE.Color("#376338");
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const n = rockNoise(x * 0.65, y * 0.65, z * 0.65);

      if (flatTop && y > 0.2) {
        y = 0.24 + Math.sin(x * 0.75) * 0.08 + Math.cos(z * 0.7) * 0.07 + n * 0.06;
        x *= 1.05 + n * 0.05;
        z *= 0.94 + n * 0.05;
      } else if (flatTop) {
        const depth = clamp01(-y / radius);
        const taper = lerp(1.06, 0.16, Math.pow(depth, 1.25));
        const strata = Math.sin(y * 4.4) * 0.14;
        x = x * taper * (1 + n * 0.26 + strata * 0.12);
        z = z * taper * (0.92 + n * 0.24 - strata * 0.1);
        y = y * 0.92 + n * 0.34;
      } else {
        const mossCap = y > 0.15;
        x *= 1 + n * 0.22;
        z *= 0.88 + n * 0.22;
        y = mossCap ? y * 0.65 + n * 0.12 : y * 1.15 + n * 0.22;
      }

      pos.setXYZ(i, x, y, z);

      if (y > 0.12) {
        tmp.copy(cTopMoss).lerp(cMossCrevice, clamp01(0.35 + n * 0.45));
      } else if (y > -0.45) {
        tmp.copy(cMossCrevice).lerp(cGranite, clamp01((-y + 0.1) / 0.6));
      } else {
        tmp.copy(cGranite).lerp(cDarkSlate, clamp01((-y - 0.35) / (radius * 0.75) + n * 0.2));
      }
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  };

  const mainRockGeo = sculptRock(3.35, 5, true);
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      bumpMap: rockBump,
      bumpScale: 0.08,
      roughness: 0.93,
      metalness: 0.03,
    })
  );
  const rockMesh = new THREE.Mesh(mainRockGeo, rockMat);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  islandGroup.add(rockMesh);

  // Smooth organic mossy knolls carpeting the plateau
  const mossCushionGeo = trackGeo(new THREE.SphereGeometry(0.75, 16, 12));
  const mossCushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: rockBump,
      bumpScale: 0.04,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const mossHills = new THREE.InstancedMesh(mossCushionGeo, mossCushionMat, 26);
  mossHills.receiveShadow = true;
  mossHills.castShadow = true;
  const dummy = new THREE.Object3D();
  const mossShades = ["#29512e", "#356539", "#427343", "#234326"];

  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.22;
    const rad = i < 7 ? 0.55 + (i % 3) * 0.45 : 1.45 + (i % 4) * 0.42;
    const px = Math.cos(angle) * rad;
    const pz = Math.sin(angle) * rad * 0.86;
    dummy.position.set(px, 0.16 + (i % 3) * 0.04, pz);
    dummy.scale.set(1.15 + (i % 3) * 0.28, 0.26 + (i % 2) * 0.1, 1.05 + (i % 4) * 0.2);
    dummy.rotation.set(0, angle, 0);
    dummy.updateMatrix();
    mossHills.setMatrixAt(i, dummy.matrix);
    mossHills.setColorAt(i, new THREE.Color(mossShades[i % mossShades.length]));
  }
  mossHills.instanceMatrix.needsUpdate = true;
  if (mossHills.instanceColor) mossHills.instanceColor.needsUpdate = true;
  islandGroup.add(mossHills);

  // --- 2. Heritage Rain Tree (Samanea saman) with Airy Botanical Leaf Cards ---
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-1.05, 0.2, -0.62);
  islandGroup.add(treeGroup);

  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#3b2e24",
      bumpMap: rockBump,
      bumpScale: 0.04,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const boughCurves = [
    [new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.16, 0.78, 0.1), new THREE.Vector3(0.42, 1.45, 0.2)],
    [new THREE.Vector3(0.14, 0.65, 0.06), new THREE.Vector3(0.88, 1.25, 0.36), new THREE.Vector3(1.62, 1.55, 0.48)],
    [new THREE.Vector3(0.12, 0.72, 0.08), new THREE.Vector3(-0.58, 1.25, 0.44), new THREE.Vector3(-1.18, 1.56, 0.68)],
    [new THREE.Vector3(0.14, 0.8, 0.08), new THREE.Vector3(0.56, 1.38, -0.58), new THREE.Vector3(1.22, 1.66, -0.98)],
    [new THREE.Vector3(0.1, 0.75, 0.04), new THREE.Vector3(-0.42, 1.32, -0.6), new THREE.Vector3(-0.92, 1.62, -0.95)],
  ];

  boughCurves.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const radius = idx === 0 ? 0.16 : 0.08;
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 14, radius, 8, false));
    const tPos = tubeGeo.attributes.position;
    for (let k = 0; k < tPos.count; k++) {
      const vx = tPos.getX(k);
      const vy = tPos.getY(k);
      const vz = tPos.getZ(k);
      const along = clamp01(vy / 1.66);
      const cPt = curve.getPoint(along);
      const taperScale = lerp(1.26, 0.38, along);
      tPos.setXYZ(
        k,
        cPt.x + (vx - cPt.x) * taperScale,
        cPt.y + (vy - cPt.y) * taperScale,
        cPt.z + (vz - cPt.z) * taperScale
      );
    }
    tubeGeo.computeVertexNormals();
    const bough = new THREE.Mesh(tubeGeo, barkMat);
    bough.castShadow = true;
    bough.receiveShadow = true;
    treeGroup.add(bough);
  });

  // Soft interior foliage volume (subtle inner mass, non-faceted)
  const innerMassGeo = trackGeo(new THREE.SphereGeometry(0.42, 12, 10));
  const innerMassMat = trackMat(
    new THREE.MeshStandardMaterial({
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const canopyCenters = [
    new THREE.Vector3(0.48, 1.72, 0.18),
    new THREE.Vector3(1.56, 1.64, 0.48),
    new THREE.Vector3(-1.05, 1.66, 0.6),
    new THREE.Vector3(1.22, 1.75, -0.92),
    new THREE.Vector3(-0.85, 1.7, -0.88),
    new THREE.Vector3(0.35, 1.98, -0.18),
    new THREE.Vector3(1.98, 1.54, -0.12),
  ];
  const leafPalette = ["#1a3b23", "#234e2c", "#2e6237", "#3f7642", "#558a4b"];

  const INNER_COUNT = 56;
  const innerMesh = new THREE.InstancedMesh(innerMassGeo, innerMassMat, INNER_COUNT);
  innerMesh.castShadow = true;
  innerMesh.receiveShadow = true;

  for (let i = 0; i < INNER_COUNT; i++) {
    const center = canopyCenters[i % canopyCenters.length];
    const u = ((i * 73) % 100) / 100;
    const v = ((i * 137) % 100) / 100;
    const theta = u * Math.PI * 2;
    const rad = Math.sqrt(v) * 0.62;
    dummy.position.set(
      center.x + Math.cos(theta) * rad,
      center.y + (v - 0.5) * 0.22,
      center.z + Math.sin(theta) * rad * 0.9
    );
    const s = 0.72 + (i % 4) * 0.14;
    dummy.scale.set(s * 1.45, s * 0.58, s * 1.35);
    dummy.rotation.set(0, theta, 0);
    dummy.updateMatrix();
    innerMesh.setMatrixAt(i, dummy.matrix);
    innerMesh.setColorAt(i, new THREE.Color(leafPalette[i % 3]));
  }
  innerMesh.instanceMatrix.needsUpdate = true;
  if (innerMesh.instanceColor) innerMesh.instanceColor.needsUpdate = true;
  treeGroup.add(innerMesh);

  // 420 Crisp Botanical Leaf-Card Sprigs wrapping the crown
  const cardGeo = trackGeo(new THREE.PlaneGeometry(0.72, 0.72));
  const cardMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: leafClusterTex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
    })
  );
  const LEAF_CARD_COUNT = 420;
  const leafCards = new THREE.InstancedMesh(cardGeo, cardMat, LEAF_CARD_COUNT);
  leafCards.castShadow = true;
  leafCards.receiveShadow = true;

  for (let i = 0; i < LEAF_CARD_COUNT; i++) {
    const center = canopyCenters[i % canopyCenters.length];
    const u = ((i * 53 + 17) % 100) / 100;
    const v = ((i * 97 + 31) % 100) / 100;
    const w = ((i * 149 + 7) % 100) / 100;
    const theta = u * Math.PI * 2;
    const rad = 0.18 + Math.sqrt(v) * 1.05;
    const px = center.x + Math.cos(theta) * rad;
    const pz = center.z + Math.sin(theta) * rad * 0.92;
    const py = center.y + (w - 0.35) * 0.58 - rad * 0.12;

    dummy.position.set(px, py, pz);
    const s = 0.78 + (i % 5) * 0.15;
    dummy.scale.setScalar(s);
    dummy.rotation.set(
      (w - 0.5) * 1.2,
      theta + w * 2.1,
      (u - 0.5) * 1.1
    );
    dummy.updateMatrix();
    leafCards.setMatrixAt(i, dummy.matrix);
    leafCards.setColorAt(i, new THREE.Color(leafPalette[i % leafPalette.length]));
  }
  leafCards.instanceMatrix.needsUpdate = true;
  if (leafCards.instanceColor) leafCards.instanceColor.needsUpdate = true;
  treeGroup.add(leafCards);

  // --- 3. Fine Curved Pinnate Rim & Grove Ferns ---
  const fernGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.78, 1, 5));
  const fPos = fernGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i) + 0.39;
    const t = fy / 0.78;
    fPos.setY(i, fy);
    fPos.setZ(i, Math.pow(t, 1.8) * 0.26);
  }
  fernGeo.computeVertexNormals();

  const fernMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fernFrondTex,
      alphaTest: 0.35,
      roughness: 0.84,
      side: THREE.DoubleSide,
    })
  );

  const FERN_COUNT = 120;
  const fernMesh = new THREE.InstancedMesh(fernGeo, fernMat, FERN_COUNT);
  fernMesh.castShadow = true;
  const fernBaseTransforms: Array<{
    x: number;
    y: number;
    z: number;
    rotY: number;
    tiltX: number;
    scale: number;
    phase: number;
  }> = [];

  for (let i = 0; i < FERN_COUNT; i++) {
    const isRim = i < 72;
    const angle = (i / (isRim ? 72 : 48)) * Math.PI * 2 + (i % 5) * 0.19;
    const rad = isRim ? 2.15 + (i % 4) * 0.22 : 0.65 + (i % 5) * 0.35;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad * 0.88;
    const y = 0.2 + (i % 3) * 0.03;
    const rotY = -angle + Math.PI * 0.5 + ((i % 3) - 1) * 0.4;
    const tiltX = 0.36 + (i % 4) * 0.14;
    const scale = 0.7 + (i % 5) * 0.13;

    fernBaseTransforms.push({ x, y, z, rotY, tiltX, scale, phase: i * 0.43 });
    fernMesh.setColorAt(
      i,
      new THREE.Color(i % 2 === 0 ? "#356c3b" : "#508a4c")
    );
  }
  if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
  islandGroup.add(fernMesh);

  // --- 4. Slim Ecological Monitoring Mast ---
  const mastGroup = new THREE.Group();
  mastGroup.position.set(0.38, 0.24, -0.45);
  islandGroup.add(mastGroup);

  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#b7bfba",
      roughness: 0.38,
      metalness: 0.58,
    })
  );
  const louverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f2f5f2",
      roughness: 0.5,
      metalness: 0.05,
    })
  );
  const solarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#1a2832",
      roughness: 0.28,
      metalness: 0.45,
    })
  );
  const limeLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#c6f35c",
      emissive: "#a9dd3a",
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );

  const plinth = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.14, 16)),
    rockMat
  );
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  mastGroup.add(plinth);

  const pole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.04, 2.05, 16)),
    metalMat
  );
  pole.position.y = 1.05;
  pole.castShadow = true;
  mastGroup.add(pole);

  for (let l = 0; l < 4; l++) {
    const fin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.036, 18)),
      louverMat
    );
    fin.position.set(0.095, 1.42 + l * 0.05, 0.02);
    fin.castShadow = true;
    mastGroup.add(fin);
  }
  const bracket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.022, 0.028)),
    metalMat
  );
  bracket.position.set(0.048, 1.48, 0.02);
  mastGroup.add(bracket);

  const solar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.02, 0.26)),
    solarMat
  );
  solar.position.set(-0.07, 1.82, 0.05);
  solar.rotation.set(0.42, -0.25, 0.12);
  solar.castShadow = true;
  mastGroup.add(solar);

  const beacon = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.024, 12, 12)),
    limeLedMat
  );
  beacon.position.set(0, 2.08, 0);
  mastGroup.add(beacon);

  // --- 5. Geospatial Survey Rings (Beat 3) ---
  const ringGroup = new THREE.Group();
  ringGroup.position.set(0.35, 0.28, -0.45);
  ringGroup.rotation.x = -Math.PI / 2;
  islandGroup.add(ringGroup);

  const ringMat1 = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#c6f35c",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    })
  );
  const ringMat2 = trackMat(
    new THREE.MeshBasicMaterial({
      color: "#4c9a5e",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    })
  );
  ringGroup.add(
    new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.78, 0.81, 64)), ringMat1),
    new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.5, 1.53, 64)), ringMat2)
  );

  // --- 6. Two Real 3D Mossy Floating Satellite Rocks (fly past in Beat 2) ---
  const satRockGeo1 = sculptRock(0.46, 3, true);
  const satRockGeo2 = sculptRock(0.52, 3, true);
  const satTuftMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: leafClusterTex,
      color: "#2e5f34",
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.86,
    })
  );

  const buildSatRock = (geo: THREE.BufferGeometry, scale: number) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, rockMat);
    m.castShadow = true;
    m.scale.set(0.95, 1.08, 0.9);
    g.add(m);
    for (let f = 0; f < 4; f++) {
      const tuft = new THREE.Mesh(cardGeo, satTuftMat);
      const ang = (f / 4) * Math.PI * 2;
      tuft.position.set(Math.cos(ang) * 0.14, 0.28, Math.sin(ang) * 0.12);
      tuft.rotation.set(0.35, ang, 0.2);
      tuft.scale.setScalar(0.56);
      g.add(tuft);
    }
    g.scale.setScalar(scale);
    scene.add(g);
    return g;
  };

  const satRockLeft = buildSatRock(satRockGeo1, 0.92);
  const satRockRight = buildSatRock(satRockGeo2, 1.0);

  // --- 7. Soft Cloud/Mist Sprites Around Island Base ---
  const mistMat = trackMat(
    new THREE.SpriteMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const mistPuffs: Array<{ sprite: THREE.Sprite; baseX: number; baseY: number; phase: number }> = [];
  const puffOffsets = [
    [-2.4, -2.15, 2.2, 6.2],
    [2.5, -2.05, 1.8, 6.8],
    [0.2, -2.55, 2.6, 8.2],
    [-3.8, -1.1, -1.8, 7.5],
    [4.1, -0.8, -2.2, 7.2],
  ];
  puffOffsets.forEach(([x, y, z, scale], idx) => {
    const spSprite = new THREE.Sprite(mistMat);
    spSprite.position.set(x, y, z);
    spSprite.scale.set(scale, scale * 0.46, 1);
    scene.add(spSprite);
    mistPuffs.push({ sprite: spSprite, baseX: x, baseY: y, phase: idx * 1.4 });
  });

  // --- 8. Distant Floating Islets in the Pale Haze ---
  const distantIslets: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  const isletConfigs = [
    { pos: [-5.8, 1.05, -10.5] as [number, number, number], scale: 0.36 },
    { pos: [5.4, 1.45, -12.0] as [number, number, number], scale: 0.32 },
    { pos: [-0.9, 1.95, -15.2] as [number, number, number], scale: 0.26 },
  ];

  isletConfigs.forEach((cfg, idx) => {
    const g = new THREE.Group();
    g.position.set(...cfg.pos);
    g.scale.setScalar(cfg.scale);
    g.add(new THREE.Mesh(mainRockGeo, rockMat));
    const miniCrown = new THREE.Mesh(
      innerMassGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: "#2d5934", roughness: 0.9 }))
    );
    miniCrown.position.set(0, 0.42, 0);
    miniCrown.scale.set(2.8, 0.9, 2.6);
    g.add(miniCrown);
    scene.add(g);
    distantIslets.push({ mesh: g, baseY: cfg.pos[1], phase: idx * 1.9 });
  });

  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };

  resize();

  const render = (
    sp: number,
    vp: number,
    sx: number,
    sy: number,
    timeSec: number,
    landscapeAmt: number
  ) => {
    const arcT = smoothstep(0.05, 0.65, vp);
    const landT = smoothstep(0.45, 1.0, vp);

    const baseX = lerp(0, 0.14, landT);
    const baseY = lerp(1.38, 2.25, arcT) * (1 - landT) + lerp(0.0, 0.56, landT);
    const baseZ = lerp(14.4, 2.95, Math.pow(vp, 0.88));

    camPos.set(baseX + sx * 0.34, baseY - sy * 0.22, baseZ);

    const lookX = lerp(0, 0.2, landT) + sx * 0.12;
    const lookY = lerp(0.35, 0.45, landT) - sy * 0.08;
    const lookZ = lerp(0, -0.58, landT);
    camTarget.set(lookX, lookY, lookZ);

    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    const midMist = Math.sin(clamp01(vp) * Math.PI);
    fog.density = 0.025 + midMist * 0.032;

    // Satellite floating rocks fly past camera during sp 0.02 -> 0.20
    const fp = clamp01((sp - 0.02) / 0.18);
    const fe = fp * fp;
    satRockLeft.visible = fp < 0.99;
    satRockRight.visible = fp < 0.99;

    satRockLeft.position.set(
      lerp(-3.55, -7.2, fp) + sx * -0.5,
      lerp(1.45, 2.75, fp) + Math.sin(timeSec * 0.9) * 0.08 + sy * 0.35,
      lerp(4.2, 15.6, fe)
    );
    satRockLeft.rotation.y = timeSec * 0.18;

    satRockRight.position.set(
      lerp(3.85, 7.4, fp) + sx * -0.7,
      lerp(0.68, -1.6, fp) + Math.sin(timeSec * 0.75 + 2.1) * 0.09 + sy * 0.45,
      lerp(3.8, 16.2, fe)
    );
    satRockRight.rotation.y = -timeSec * 0.14;

    // Mist drift
    mistPuffs.forEach((p) => {
      p.sprite.position.x = p.baseX + Math.sin(timeSec * 0.35 + p.phase) * 0.35;
      p.sprite.position.y = p.baseY + Math.cos(timeSec * 0.28 + p.phase) * 0.08;
    });

    // Fern breeze
    for (let i = 0; i < FERN_COUNT; i++) {
      const f = fernBaseTransforms[i];
      const sway = Math.sin(timeSec * 1.45 + f.phase) * 0.06;
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(f.tiltX + sway, f.rotY, sway * 0.4);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      fernMesh.setMatrixAt(i, dummy.matrix);
    }
    fernMesh.instanceMatrix.needsUpdate = true;

    distantIslets.forEach((d) => {
      d.mesh.position.y = d.baseY + Math.sin(timeSec * 0.6 + d.phase) * 0.12;
    });

    islandGroup.position.y = -0.58 + Math.sin(timeSec * 0.75) * 0.045 * (1 - landT);

    ringMat1.opacity = landscapeAmt * 0.65;
    ringMat2.opacity = landscapeAmt * 0.38;
    ringGroup.scale.setScalar(1 + Math.sin(timeSec * 1.8) * 0.025);

    renderer.render(scene, camera);
  };

  const dispose = () => {
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTex.forEach((t) => t.dispose());
    renderer.dispose();
  };

  return { render, resize, dispose };
}
