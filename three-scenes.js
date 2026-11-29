import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function getThemePalette() {
  const dark = document.documentElement.dataset.theme === 'dark';
  return dark
    ? { bg: 0x0f1216, floor: 0x161b21, fog: 0x0f1216, metal: 0x9aa4b0, darkMetal: 0x262c34, glass: 0x8fb8cc, amb: 0xd8e2ec, key: 0xfff5e4, rim: 0x6cb0c7 }
    : { bg: 0xf1efe9, floor: 0xe6e3da, fog: 0xf1efe9, metal: 0x5c646d, darkMetal: 0x2f353c, glass: 0x6a95ab, amb: 0xffffff, key: 0xfffaf0, rim: 0x3b7a57 };
}

function buildGreenhouseScene(scene, pal, quality) {
  const root = new THREE.Group();
  scene.add(root);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.8, 0.16, 48),
    new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.88, metalness: 0.08 })
  );
  floor.position.y = -0.08;
  floor.receiveShadow = true;
  root.add(floor);

  const frameMat = new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.35, metalness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: pal.glass,
    transparent: true,
    opacity: 0.19,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const W = 4.2, D = 3.2, H = 2.0, R = 1.15;
  const postGeo = new THREE.BoxGeometry(0.08, H, 0.08);
  [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [0, -D / 2], [0, D / 2]].forEach(([x, z]) => {
    const p = new THREE.Mesh(postGeo, frameMat);
    p.position.set(x, H / 2, z);
    p.castShadow = true;
    root.add(p);
  });

  const beamX = new THREE.BoxGeometry(W + 0.08, 0.07, 0.07);
  [[-D / 2, 0.04], [D / 2, 0.04], [-D / 2, H], [D / 2, H], [0, H + R]].forEach(([z, y]) => {
    const b = new THREE.Mesh(beamX, frameMat);
    b.position.set(0, y, z);
    root.add(b);
  });

  const beamZ = new THREE.BoxGeometry(0.07, 0.07, D + 0.08);
  [[-W / 2, 0.04], [W / 2, 0.04], [-W / 2, H], [W / 2, H]].forEach(([x, y]) => {
    const b = new THREE.Mesh(beamZ, frameMat);
    b.position.set(x, y, 0);
    root.add(b);
  });

  const rafterLen = Math.hypot(D / 2, R);
  const rafterAngle = Math.atan2(R, D / 2);
  const rafterGeo = new THREE.BoxGeometry(0.07, 0.07, rafterLen);
  [-W / 2, 0, W / 2].forEach((x) => {
    [-1, 1].forEach((dir) => {
      const rf = new THREE.Mesh(rafterGeo, frameMat);
      rf.position.set(x, H + R / 2, (dir * D) / 4);
      rf.rotation.x = dir * rafterAngle;
      root.add(rf);
    });
  });

  const wallFront = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glassMat);
  wallFront.position.set(0, H / 2, D / 2);
  root.add(wallFront);
  const wallBack = wallFront.clone();
  wallBack.position.z = -D / 2;
  root.add(wallBack);
  const wallSideGeo = new THREE.PlaneGeometry(D, H);
  [-W / 2, W / 2].forEach((x) => {
    const ws = new THREE.Mesh(wallSideGeo, glassMat);
    ws.position.set(x, H / 2, 0);
    ws.rotation.y = Math.PI / 2;
    root.add(ws);
  });

  const roofSlopeGeo = new THREE.PlaneGeometry(W, rafterLen);
  const roofBack = new THREE.Mesh(roofSlopeGeo, glassMat);
  roofBack.position.set(0, H + R / 2, -D / 4);
  roofBack.rotation.x = -(Math.PI / 2 - rafterAngle);
  root.add(roofBack);

  const roofFrontLeft = new THREE.Mesh(new THREE.PlaneGeometry(W / 2, rafterLen), glassMat);
  roofFrontLeft.position.set(-W / 4, H + R / 2, D / 4);
  roofFrontLeft.rotation.x = Math.PI / 2 - rafterAngle;
  root.add(roofFrontLeft);

  const ventPivot = new THREE.Group();
  ventPivot.position.set(W / 4, H + R, 0);
  root.add(ventPivot);
  const ventPanel = new THREE.Group();
  const ventGlass = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - 0.16, rafterLen - 0.14), new THREE.MeshPhysicalMaterial({ color: 0x74c698, transparent: true, opacity: 0.28, roughness: 0.1, side: THREE.DoubleSide }));
  ventGlass.position.set(0, -R / 2, D / 4);
  ventGlass.rotation.x = Math.PI / 2 - rafterAngle;
  ventPanel.add(ventGlass);
  const ventRim = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.12, 0.05, 0.05), frameMat);
  ventRim.position.set(0, -R + 0.05, D / 2 - 0.05);
  ventPanel.add(ventRim);
  ventPivot.add(ventPanel);

  const servoBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.12), new THREE.MeshStandardMaterial({ color: 0x2d6678, roughness: 0.4, metalness: 0.3 }));
  servoBody.position.set(W / 4 + 0.72, H + R - 0.28, 0.24);
  root.add(servoBody);

  const bedBox = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.38, 2.2), new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.6, metalness: 0.3 }));
  bedBox.position.set(-0.45, 0.19, 0);
  bedBox.castShadow = true;
  bedBox.receiveShadow = true;
  root.add(bedBox);

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.92, metalness: 0.02 });
  const soilMesh = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.12, 2.04), soilMat);
  soilMesh.position.set(-0.45, 0.39, 0);
  soilMesh.receiveShadow = true;
  root.add(soilMesh);

  const plants = [];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d52, roughness: 0.55, metalness: 0.04, side: THREE.DoubleSide });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b6e45, roughness: 0.7 });
  [[-1.2, -0.48], [-0.45, -0.45], [0.3, -0.48], [-1.2, 0.45], [-0.45, 0.48], [0.3, 0.45]].forEach(([px, pz], idx) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0.44, pz);
    const h = 0.48 + (idx % 3) * 0.12;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, h, 8), stemMat);
    stem.position.y = h / 2;
    stem.castShadow = true;
    pg.add(stem);
    for (let l = 0; l < 5; l++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), leafMat);
      leaf.scale.set(1.5, 0.2, 0.85);
      const ang = (l / 5) * Math.PI * 2 + idx;
      const ly = h * (0.45 + (l % 3) * 0.22);
      leaf.position.set(Math.cos(ang) * 0.15, ly, Math.sin(ang) * 0.15);
      leaf.rotation.set(0.32, -ang, 0.24);
      leaf.castShadow = true;
      pg.add(leaf);
    }
    root.add(pg);
    plants.push({ g: pg, phase: idx * 1.1 });
  });

  const soilProbe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.02), new THREE.MeshStandardMaterial({ color: 0x1e5c3e, roughness: 0.4, metalness: 0.5 }));
  soilProbe.position.set(0.55, 0.52, 0.65);
  root.add(soilProbe);

  const tankGroup = new THREE.Group();
  tankGroup.position.set(1.42, 0.02, 0.55);
  root.add(tankGroup);
  const tankWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.25, 28, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0x9ecae1, transparent: true, opacity: 0.24, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false })
  );
  tankWall.position.y = 0.625;
  tankGroup.add(tankWall);
  const tankRingGeo = new THREE.TorusGeometry(0.46, 0.022, 10, 28);
  [0.02, 1.25].forEach((y) => {
    const tr = new THREE.Mesh(tankRingGeo, frameMat);
    tr.rotation.x = Math.PI / 2;
    tr.position.y = y;
    tankGroup.add(tr);
  });

  const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x3b8ea5, transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.05 });
  const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 1.14, 24), waterMat);
  waterMesh.position.y = 0.57;
  tankGroup.add(waterMesh);

  const hcBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: 0x215575, roughness: 0.35, metalness: 0.4 }));
  hcBody.position.set(0, 1.32, 0);
  tankGroup.add(hcBody);

  const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 16), new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.4, metalness: 0.65 }));
  pumpBody.rotation.z = Math.PI / 2;
  pumpBody.position.set(1.42, 0.18, -0.35);
  root.add(pumpBody);

  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.42, 0.18, 0.15),
    new THREE.Vector3(1.42, 0.18, -0.35),
    new THREE.Vector3(1.25, 0.72, -0.35),
    new THREE.Vector3(0.75, 0.92, 0),
    new THREE.Vector3(-1.35, 0.92, 0),
  ]);
  const pipeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(pipeCurve, 32, 0.028, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x8ca2ad, transparent: true, opacity: 0.65, roughness: 0.2 })
  );
  root.add(pipeMesh);

  const dropCount = quality === 'low' ? 18 : 42;
  const dropGeo = new THREE.BufferGeometry();
  const dropPos = new Float32Array(dropCount * 3);
  const dropPhase = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPhase[i] = Math.random();
    dropPos[i * 3] = -1.2 + Math.random() * 1.6;
    dropPos[i * 3 + 1] = 0.45 + Math.random() * 0.45;
    dropPos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
  }
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropMat = new THREE.PointsMaterial({ color: 0x6cb0c7, size: 0.065, transparent: true, opacity: 0 });
  const drops = new THREE.Points(dropGeo, dropMat);
  root.add(drops);

  const fanGroup = new THREE.Group();
  fanGroup.position.set(-W / 2 + 0.06, 1.35, 0);
  fanGroup.rotation.y = Math.PI / 2;
  root.add(fanGroup);
  const fanHousing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 10, 24), frameMat);
  fanGroup.add(fanHousing);
  const fanRotor = new THREE.Group();
  fanGroup.add(fanRotor);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 14), frameMat);
  hub.rotation.x = Math.PI / 2;
  fanRotor.add(hub);
  const bladeGeo = new THREE.BoxGeometry(0.26, 0.075, 0.015);
  const bladeMat = new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.35, metalness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const bWrap = new THREE.Group();
    bWrap.rotation.z = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(bladeGeo, bladeMat);
    b.position.x = 0.18;
    b.rotation.x = 0.42;
    bWrap.add(b);
    fanRotor.add(bWrap);
  }

  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.45, H + R - 0.36, 0);
  root.add(lampGroup);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.24, 24, 1, true), frameMat);
  lampGroup.add(lampShade);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffb84d, emissiveIntensity: 0, roughness: 0.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), bulbMat);
  bulb.position.y = -0.1;
  lampGroup.add(bulb);
  const lampLight = new THREE.PointLight(0xffcb78, 0, 7.5, 1.5);
  lampLight.position.set(-0.45, H + R - 0.55, 0);
  root.add(lampLight);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffd280, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const lightCone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.2, 24, 1, true), coneMat);
  lightCone.position.y = -1.25;
  lampGroup.add(lightCone);

  const dhtNode = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.08), new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.45 }));
  dhtNode.position.set(0, 1.6, -D / 2 + 0.08);
  root.add(dhtNode);

  const moteCount = quality === 'low' ? 24 : 56;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  const moteSeed = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    moteSeed[i] = Math.random() * Math.PI * 2;
    motePos[i * 3] = (Math.random() - 0.5) * (W - 0.5);
    motePos[i * 3 + 1] = 0.5 + Math.random() * (H + 0.4);
    motePos[i * 3 + 2] = (Math.random() - 0.5) * (D - 0.5);
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0x9fd8b5, size: 0.042, transparent: true, opacity: 0.48 });
  const motes = new THREE.Points(moteGeo, moteMat);
  root.add(motes);

  const state = { water: 0, vent: 0, fanSpeed: 0, lamp: 0, soil: 0.4 };

  const presets = {
    all: { pos: [5.4, 3.6, 5.8], target: [0, 1.15, 0] },
    vent: { pos: [2.8, 3.8, 3.2], target: [0.8, 2.5, 0.2] },
    water: { pos: [3.4, 2.1, 3.0], target: [1.35, 0.7, 0.35] },
    lamp: { pos: [1.8, 2.6, 3.4], target: [-0.45, 2.0, 0] },
    soil: { pos: [-2.4, 2.2, 3.2], target: [-0.45, 0.65, 0] },
  };

  return {
    presets,
    update(dt, elapsed, data) {
      const targetWater = data.waterLevel >= 0 ? clamp(data.waterLevel / 100, 0.03, 1) : 0.03;
      state.water = lerp(state.water, targetWater, dt * 4.5);
      waterMesh.scale.y = state.water;
      waterMesh.position.y = (1.14 * state.water) / 2 + 0.03;

      const targetVent = data.servo ? 0.68 : 0;
      state.vent = lerp(state.vent, targetVent, dt * 4.8);
      ventPanel.rotation.x = -state.vent;

      const targetFan = data.fan ? 16 : 0;
      state.fanSpeed = lerp(state.fanSpeed, targetFan, dt * (data.fan ? 2.8 : 1.15));
      fanRotor.rotation.z -= state.fanSpeed * dt;

      const targetLamp = data.lamp ? 1 : 0;
      state.lamp = lerp(state.lamp, targetLamp, dt * 4.5);
      bulbMat.emissiveIntensity = state.lamp * 2.6;
      lampLight.intensity = state.lamp * 5.0;
      coneMat.opacity = state.lamp * 0.13;

      const targetSoil = data.soilMoisture >= 0 ? clamp(data.soilMoisture / 100, 0, 1) : 0.3;
      state.soil = lerp(state.soil, targetSoil, dt * 3.5);
      const dryC = new THREE.Color(0x9b7653);
      const wetC = new THREE.Color(0x3a2618);
      soilMat.color.lerpColors(dryC, wetC, state.soil);
      soilMat.roughness = lerp(0.95, 0.42, state.soil);

      const pumpActive = !!data.pump;
      dropMat.opacity = lerp(dropMat.opacity, pumpActive ? 0.88 : 0, dt * 5);
      if (dropMat.opacity > 0.02) {
        const pos = dropGeo.attributes.position;
        for (let i = 0; i < dropCount; i++) {
          dropPhase[i] = (dropPhase[i] + dt * 1.05) % 1;
          pos.setY(i, 0.9 - dropPhase[i] * 0.48);
        }
        pos.needsUpdate = true;
      }

      const windAmp = 0.018 + (state.fanSpeed / 16) * 0.075;
      plants.forEach((p) => {
        p.g.rotation.z = Math.sin(elapsed * (2.0 + state.fanSpeed * 0.28) + p.phase) * windAmp;
      });

      const mPos = moteGeo.attributes.position;
      const driftX = 0.08 + (state.fanSpeed / 16) * 0.95;
      moteMat.color.lerpColors(new THREE.Color(0x9fd8b5), new THREE.Color(0xffd78a), state.lamp);
      moteMat.opacity = 0.38 + state.lamp * 0.32;
      for (let i = 0; i < moteCount; i++) {
        let mx = mPos.getX(i) + dt * driftX;
        if (mx > W / 2 - 0.25) mx = -W / 2 + 0.25;
        const my = mPos.getY(i) + Math.sin(elapsed * 1.4 + moteSeed[i]) * dt * 0.14;
        mPos.setXY(i, mx, clamp(my, 0.5, H + 0.5));
      }
      mPos.needsUpdate = true;
    },
  };
}

function buildWaterScene(scene, pal, quality) {
  const root = new THREE.Group();
  scene.add(root);

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 3.0), new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.85 }));
  base.position.y = -0.09;
  base.receiveShadow = true;
  root.add(base);

  const frameMat = new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.35, metalness: 0.78 });
  const tankGroup = new THREE.Group();
  tankGroup.position.set(-0.9, 0, 0);
  root.add(tankGroup);

  const tankH = 2.4, tankR = 0.95;
  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(tankR, tankR, tankH, 40, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xa7d3e8, transparent: true, opacity: 0.22, roughness: 0.06, side: THREE.DoubleSide, depthWrite: false })
  );
  glassWall.position.y = tankH / 2;
  tankGroup.add(glassWall);

  [0.03, tankH].forEach((y) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(tankR, 0.038, 12, 40), frameMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    tankGroup.add(rim);
  });

  for (let i = 1; i <= 4; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.02), frameMat);
    tick.position.set(0, (i / 5) * tankH, tankR + 0.015);
    tankGroup.add(tick);
  }

  const waterBody = new THREE.Mesh(
    new THREE.CylinderGeometry(tankR - 0.05, tankR - 0.05, tankH - 0.14, 36),
    new THREE.MeshPhysicalMaterial({ color: 0x2f85a0, transparent: true, opacity: 0.74, roughness: 0.12, metalness: 0.05 })
  );
  tankGroup.add(waterBody);

  const segs = quality === 'low' ? 14 : 26;
  const surfGeo = new THREE.CircleGeometry(tankR - 0.05, segs);
  surfGeo.rotateX(-Math.PI / 2);
  const surfBaseY = new Float32Array(surfGeo.attributes.position.count);
  const surfMesh = new THREE.Mesh(
    surfGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x6cb0c7, transparent: true, opacity: 0.85, roughness: 0.08, side: THREE.DoubleSide })
  );
  tankGroup.add(surfMesh);

  const hcMount = new THREE.Group();
  hcMount.position.set(0, tankH + 0.14, 0);
  tankGroup.add(hcMount);
  hcMount.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.26, 0.14), new THREE.MeshStandardMaterial({ color: 0x1d4e6b, roughness: 0.4, metalness: 0.35 })));
  [-0.2, 0.2].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 20), new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.25, metalness: 0.85 }));
    eye.position.set(x, -0.14, 0);
    hcMount.add(eye);
  });

  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.12, 24),
    new THREE.MeshBasicMaterial({ color: 0x6cb0c7, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
  );
  pulseRing.rotation.x = Math.PI / 2;
  pulseRing.position.set(0, tankH - 0.15, 0);
  tankGroup.add(pulseRing);

  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(1.25, 0.38, 0);
  root.add(pumpGroup);
  const pumpShell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.72, 24), frameMat);
  pumpShell.rotation.z = Math.PI / 2;
  pumpShell.castShadow = true;
  pumpGroup.add(pumpShell);
  const pumpHead = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 24), new THREE.MeshStandardMaterial({ color: 0x2d6678, roughness: 0.35, metalness: 0.5 }));
  pumpHead.rotation.z = Math.PI / 2;
  pumpHead.position.x = -0.34;
  pumpGroup.add(pumpHead);
  const pumpLedMat = new THREE.MeshStandardMaterial({ color: 0x74c698, emissive: 0x74c698, emissiveIntensity: 0 });
  const pumpLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), pumpLedMat);
  pumpLed.position.set(0.1, 0.36, 0.18);
  pumpGroup.add(pumpLed);

  const inCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.38, 0),
    new THREE.Vector3(0.45, 0.38, 0),
    new THREE.Vector3(0.85, 0.38, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(inCurve, 20, 0.08, 12, false), new THREE.MeshPhysicalMaterial({ color: 0x90b4c4, transparent: true, opacity: 0.5, roughness: 0.15 })));

  const outCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.25, 0.72, 0),
    new THREE.Vector3(1.25, 1.85, 0),
    new THREE.Vector3(2.15, 2.0, 0),
    new THREE.Vector3(2.25, 1.55, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(outCurve, 28, 0.075, 12, false), new THREE.MeshPhysicalMaterial({ color: 0x90b4c4, transparent: true, opacity: 0.55, roughness: 0.15 })));

  const flowCount = quality === 'low' ? 28 : 64;
  const flowGeo = new THREE.BufferGeometry();
  const flowPos = new Float32Array(flowCount * 3);
  const flowT = new Float32Array(flowCount);
  for (let i = 0; i < flowCount; i++) flowT[i] = i / flowCount;
  flowGeo.setAttribute('position', new THREE.BufferAttribute(flowPos, 3));
  const flowMat = new THREE.PointsMaterial({ color: 0x74d4f2, size: 0.1, transparent: true, opacity: 0 });
  root.add(new THREE.Points(flowGeo, flowMat));

  const sprayCount = quality === 'low' ? 24 : 52;
  const sprayGeo = new THREE.BufferGeometry();
  const sprayPos = new Float32Array(sprayCount * 3);
  const sprayPh = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) sprayPh[i] = Math.random();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({ color: 0x6cb0c7, size: 0.075, transparent: true, opacity: 0 });
  root.add(new THREE.Points(sprayGeo, sprayMat));

  const st = { level: 0.05, active: 0 };
  return {
    presets: { all: { pos: [3.8, 2.5, 4.6], target: [0.3, 1.1, 0] } },
    update(dt, elapsed, data) {
      const tgt = data.waterLevel >= 0 ? clamp(data.waterLevel / 100, 0.04, 1) : 0.04;
      st.level = lerp(st.level, tgt, dt * 3);
      const h = (tankH - 0.16) * st.level;
      waterBody.scale.y = st.level;
      waterBody.position.y = h / 2 + 0.04;
      surfMesh.position.y = h + 0.04;

      const sp = surfGeo.attributes.position;
      const amp = data.pump ? 0.036 : 0.015;
      for (let i = 0; i < sp.count; i++) {
        const x = sp.getX(i), z = sp.getZ(i);
        sp.setY(i, surfBaseY[i] + Math.sin(x * 5 + elapsed * 3.5) * amp + Math.cos(z * 5 + elapsed * 2.8) * amp);
      }
      sp.needsUpdate = true;

      const pr = (elapsed * 0.85) % 1;
      pulseRing.position.y = lerp(tankH - 0.1, h + 0.1, pr);
      pulseRing.scale.setScalar(1 + pr * 2.4);
      pulseRing.material.opacity = (1 - pr) * 0.35;

      st.active = lerp(st.active, data.pump ? 1 : 0, dt * 4);
      pumpLedMat.emissiveIntensity = st.active * 2.5;
      flowMat.opacity = st.active * 0.9;
      sprayMat.opacity = st.active * 0.85;
      if (st.active > 0.02) {
        pumpGroup.position.x = 1.25 + Math.sin(elapsed * 45) * 0.008 * st.active;
        const fp = flowGeo.attributes.position;
        for (let i = 0; i < flowCount; i++) {
          flowT[i] = (flowT[i] + dt * 0.75) % 1;
          const pt = outCurve.getPoint(flowT[i]);
          fp.setXYZ(i, pt.x, pt.y, pt.z);
        }
        fp.needsUpdate = true;

        const dr = sprayGeo.attributes.position;
        for (let i = 0; i < sprayCount; i++) {
          sprayPh[i] = (sprayPh[i] + dt * 1.15) % 1;
          const ang = i * 2.399;
          const r = sprayPh[i] * 0.42;
          dr.setXYZ(i, 2.25 + Math.cos(ang) * r, 1.52 - sprayPh[i] * sprayPh[i] * 1.48, Math.sin(ang) * r);
        }
        dr.needsUpdate = true;
      }
    },
  };
}

function buildServoScene(scene, pal) {
  const root = new THREE.Group();
  scene.add(root);

  const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 3.0), new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.88 }));
  base.position.y = -0.08;
  base.receiveShadow = true;
  root.add(base);

  const metalMat = new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.3, metalness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.42, metalness: 0.65 });
  const servoBlue = new THREE.MeshPhysicalMaterial({ color: 0x26658c, transparent: true, opacity: 0.86, roughness: 0.2, metalness: 0.1 });

  const mount = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.8), darkMat);
  mount.position.set(-0.95, 0.45, 0);
  mount.castShadow = true;
  root.add(mount);

  const servoCase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.56), servoBlue);
  servoCase.position.set(-0.95, 1.2, 0);
  servoCase.castShadow = true;
  root.add(servoCase);

  const flange = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.1, 0.56), servoBlue);
  flange.position.set(-0.95, 1.45, 0);
  root.add(flange);

  const gearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.24, 24), servoBlue);
  gearCap.position.set(-0.72, 1.82, 0);
  root.add(gearCap);

  const gearVis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14), metalMat);
  gearVis.position.set(-0.72, 1.82, 0);
  root.add(gearVis);

  const hornPivot = new THREE.Group();
  hornPivot.position.set(-0.72, 1.98, 0);
  root.add(hornPivot);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.35 }));
  hornPivot.add(shaft);

  const hornArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.18), new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.35 }));
  hornArm.position.set(0.42, 0.04, 0);
  hornArm.castShadow = true;
  hornPivot.add(hornArm);

  const arcRing = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1.01, 36, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x74c698, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  arcRing.rotation.x = -Math.PI / 2;
  arcRing.position.set(-0.72, 1.96, 0);
  root.add(arcRing);

  const ventFrame = new THREE.Group();
  ventFrame.position.set(1.05, 1.15, 0);
  root.add(ventFrame);
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.5), darkMat);
  fTop.position.y = -0.65;
  ventFrame.add(fTop);

  const hinge = new THREE.Group();
  hinge.position.set(0.25, 1.2, 0);
  root.add(hinge);

  const louvreFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 1.38), metalMat);
  louvreFrame.position.set(0.82, 0, 0);
  louvreFrame.castShadow = true;
  hinge.add(louvreFrame);

  const louvreGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.03, 1.2),
    new THREE.MeshPhysicalMaterial({ color: 0x74c698, transparent: true, opacity: 0.32, roughness: 0.08 })
  );
  louvreGlass.position.set(0.82, 0, 0);
  hinge.add(louvreGlass);

  const rodMat = new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.25, metalness: 0.85 });
  const pushRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 10), rodMat);
  root.add(pushRod);

  const st = { ang: 0 };
  return {
    presets: { all: { pos: [3.2, 3.0, 4.1], target: [0.15, 1.25, 0] } },
    update(dt, _el, data) {
      const deg = typeof data.servoAngle === 'number' && data.servoAngle >= 0 ? clamp(data.servoAngle, 0, 180) : (data.servo ? 90 : 0);
      const target = (deg * Math.PI) / 180;
      st.ang = lerp(st.ang, target, dt * 6.5);
      hornPivot.rotation.y = st.ang;
      gearVis.rotation.y = st.ang * 3;
      hinge.rotation.z = clamp(st.ang / Math.PI, 0, 1) * 1.1;

      const p1 = new THREE.Vector3(-0.72 + Math.cos(st.ang) * 0.82, 2.02, -Math.sin(st.ang) * 0.82);
      const p2 = new THREE.Vector3(0.25 + Math.cos(hinge.rotation.z) * 0.9, 1.2 + Math.sin(hinge.rotation.z) * 0.9, 0);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const dist = p1.distanceTo(p2);
      pushRod.position.copy(mid);
      pushRod.scale.set(1, dist, 1);
      pushRod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    },
  };
}

function buildFanScene(scene, pal, quality) {
  const root = new THREE.Group();
  scene.add(root);

  const frameMat = new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.38, metalness: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.28, metalness: 0.82 });

  const stand = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.2), new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.88 }));
  stand.position.y = -1.55;
  stand.receiveShadow = true;
  root.add(stand);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.14, 16, 48), frameMat);
  outerRing.castShadow = true;
  root.add(outerRing);

  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.52, 40, 1, true), frameMat);
  shroud.rotation.x = Math.PI / 2;
  root.add(shroud);

  [[-1.18, -1.18], [1.18, -1.18], [-1.18, 1.18], [1.18, 1.18]].forEach(([x, y]) => {
    const corner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 16), frameMat);
    corner.rotation.x = Math.PI / 2;
    corner.position.set(x, y, 0);
    root.add(corner);
  });

  [0.45, 0.82, 1.14].forEach((r) => {
    const grill = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 40), metalMat);
    grill.position.z = 0.27;
    root.add(grill);
  });
  for (let i = 0; i < 4; i++) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.025, 0.025), metalMat);
    strut.rotation.z = (i * Math.PI) / 4;
    strut.position.z = 0.27;
    root.add(strut);
  }

  const rotor = new THREE.Group();
  root.add(rotor);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.34, 24), metalMat);
  hub.rotation.x = Math.PI / 2;
  hub.castShadow = true;
  rotor.add(hub);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 18), new THREE.MeshStandardMaterial({ color: 0x74c698, roughness: 0.3, metalness: 0.6 }));
  cap.rotation.x = Math.PI / 2;
  rotor.add(cap);

  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.32, metalness: 0.55 });
  const bladeGeo = new THREE.BoxGeometry(0.95, 0.3, 0.035);
  for (let i = 0; i < 7; i++) {
    const bw = new THREE.Group();
    bw.rotation.z = (i / 7) * Math.PI * 2;
    const bl = new THREE.Mesh(bladeGeo, bladeMat);
    bl.position.set(0.66, 0, 0);
    bl.rotation.x = 0.48;
    bl.castShadow = true;
    bw.add(bl);
    rotor.add(bw);
  }

  const airCount = quality === 'low' ? 28 : 68;
  const airGeo = new THREE.BufferGeometry();
  const airPos = new Float32Array(airCount * 3);
  const airPh = new Float32Array(airCount);
  for (let i = 0; i < airCount; i++) {
    airPh[i] = Math.random();
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.25 + Math.random() * 0.95;
    airPos[i * 3] = Math.cos(ang) * rad;
    airPos[i * 3 + 1] = Math.sin(ang) * rad;
    airPos[i * 3 + 2] = -0.6 + airPh[i] * 3.0;
  }
  airGeo.setAttribute('position', new THREE.BufferAttribute(airPos, 3));
  const airMat = new THREE.PointsMaterial({ color: 0x74c698, size: 0.055, transparent: true, opacity: 0 });
  root.add(new THREE.Points(airGeo, airMat));

  const st = { speed: 0 };
  return {
    presets: { all: { pos: [2.6, 1.3, 3.8], target: [0, 0, 0.2] } },
    update(dt, _el, data) {
      const target = data.fan ? 18.0 : 0;
      const accel = data.fan ? 1.85 : 0.85;
      st.speed = lerp(st.speed, target, dt * accel);
      if (!data.fan && st.speed < 0.05) st.speed = 0;
      rotor.rotation.z -= st.speed * dt;

      const norm = clamp(st.speed / 18.0, 0, 1);
      airMat.opacity = norm * 0.65;
      if (norm > 0.02) {
        const pos = airGeo.attributes.position;
        for (let i = 0; i < airCount; i++) {
          airPh[i] = (airPh[i] + dt * (0.35 + norm * 1.35)) % 1;
          pos.setZ(i, -0.4 + airPh[i] * 2.8);
        }
        pos.needsUpdate = true;
      }
    },
  };
}

function buildLightingScene(scene, pal) {
  const root = new THREE.Group();
  scene.add(root);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.2, 40), new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.82 }));
  base.position.y = -0.1;
  base.receiveShadow = true;
  root.add(base);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.55, 24), new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.85 }));
  pot.position.y = 0.28;
  pot.castShadow = true;
  pot.receiveShadow = true;
  root.add(pot);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d52, roughness: 0.55, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), leafMat);
    l.scale.set(1.6, 0.2, 0.9);
    const a = (i / 6) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.28, 0.68 + (i % 2) * 0.14, Math.sin(a) * 0.28);
    l.rotation.set(0.35, -a, 0.25);
    l.castShadow = true;
    root.add(l);
  }

  const darkMat = new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.35, metalness: 0.78 });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 12), darkMat);
  cord.position.y = 3.2;
  root.add(cord);

  const housing = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.56, 32, 1, true), darkMat);
  housing.position.y = 2.38;
  housing.castShadow = true;
  root.add(housing);

  const innerShade = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.53, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.25, metalness: 0.4, side: THREE.BackSide }));
  innerShade.position.y = 2.37;
  root.add(innerShade);

  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffb84d, emissiveIntensity: 0, roughness: 0.15 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), bulbMat);
  bulb.position.y = 2.18;
  root.add(bulb);

  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.2, 32, 1, true), beamMat);
  beam.position.y = 1.08;
  root.add(beam);

  const spot = new THREE.SpotLight(0xffcf82, 0, 10, Math.PI / 3.4, 0.55, 1.2);
  spot.position.set(0, 2.15, 0);
  spot.castShadow = true;
  root.add(spot);

  const glow = new THREE.PointLight(0xffb84d, 0, 6, 1.6);
  glow.position.set(0, 2.05, 0);
  root.add(glow);

  const st = { level: 0 };
  return {
    presets: { all: { pos: [3.4, 2.4, 4.0], target: [0, 1.25, 0] } },
    update(dt, _el, data) {
      const target = data.lamp ? 1 : 0;
      st.level = lerp(st.level, target, dt * 3.4);
      bulbMat.emissiveIntensity = st.level * 3.2;
      spot.intensity = st.level * 12;
      glow.intensity = st.level * 3.5;
      beamMat.opacity = st.level * 0.14;
    },
  };
}

function buildTemperatureScene(scene, pal, quality) {
  const root = new THREE.Group();
  scene.add(root);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.95, 0.18, 36), new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.85 }));
  base.position.y = -0.09;
  base.receiveShadow = true;
  root.add(base);

  const metalMat = new THREE.MeshStandardMaterial({ color: pal.metal, roughness: 0.25, metalness: 0.82 });
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.0, 0.12), new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.45, metalness: 0.65 }));
  backPlate.position.set(0, 1.65, -0.18);
  backPlate.castShadow = true;
  root.add(backPlate);

  for (let i = 0; i <= 10; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(i % 5 === 0 ? 0.24 : 0.14, 0.02, 0.03), metalMat);
    tick.position.set(0.28, 0.65 + (i / 10) * 2.15, -0.1);
    root.add(tick);
  }

  const glassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 2.55, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xeaf4f8, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false })
  );
  glassTube.position.set(0, 1.75, 0.06);
  root.add(glassTube);

  const mercMat = new THREE.MeshStandardMaterial({ color: 0xe5ab4c, emissive: 0xd97a2b, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), mercMat);
  bulb.position.set(0, 0.48, 0.06);
  bulb.castShadow = true;
  root.add(bulb);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 2.2, 20), mercMat);
  column.position.set(0, 1.58, 0.06);
  root.add(column);

  const pCount = quality === 'low' ? 28 : 64;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(pCount * 3);
  const pPh = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPh[i] = Math.random();
    const a = Math.random() * Math.PI * 2;
    const r = 0.55 + Math.random() * 0.95;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = pPh[i] * 3.1;
    pPos[i * 3 + 2] = Math.sin(a) * r;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: 0xe5ab4c, size: 0.065, transparent: true, opacity: 0.55 });
  root.add(new THREE.Points(pGeo, pMat));

  const st = { norm: 0.4 };
  return {
    presets: { all: { pos: [2.8, 2.1, 4.2], target: [0, 1.55, 0] } },
    update(dt, elapsed, data) {
      const hasT = typeof data.temperature === 'number' && data.temperature > -90;
      const tgt = hasT ? clamp(data.temperature / 50, 0.05, 1) : 0.05;
      st.norm = lerp(st.norm, tgt, dt * 3);
      column.scale.y = st.norm;
      column.position.y = 0.52 + (2.2 * st.norm) / 2;

      const cool = new THREE.Color(0x6cb0c7);
      const warm = new THREE.Color(0xe5ab4c);
      const hot = new THREE.Color(0xe45e45);
      const col = st.norm < 0.55 ? cool.clone().lerp(warm, st.norm / 0.55) : warm.clone().lerp(hot, (st.norm - 0.55) / 0.45);
      mercMat.color.copy(col);
      mercMat.emissive.copy(col);
      mercMat.emissiveIntensity = 0.25 + st.norm * 0.7;
      pMat.color.copy(col);

      const speed = 0.22 + st.norm * 0.85;
      const pos = pGeo.attributes.position;
      for (let i = 0; i < pCount; i++) {
        pPh[i] = (pPh[i] + dt * speed) % 1;
        pos.setY(i, 0.2 + pPh[i] * 3.0);
        pos.setX(i, pos.getX(i) + Math.sin(elapsed * 2 + i) * 0.002);
      }
      pos.needsUpdate = true;
    },
  };
}

function buildSoilScene(scene, pal, quality) {
  const root = new THREE.Group();
  scene.add(root);

  const gravel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 2.4), new THREE.MeshStandardMaterial({ color: 0x585c62, roughness: 0.92 }));
  gravel.position.y = 0.18;
  gravel.receiveShadow = true;
  root.add(gravel);

  const subSoilMat = new THREE.MeshStandardMaterial({ color: 0x6b4b35, roughness: 0.9 });
  const subSoil = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 2.4), subSoilMat);
  subSoil.position.y = 0.68;
  subSoil.castShadow = true;
  subSoil.receiveShadow = true;
  root.add(subSoil);

  const topSoilMat = new THREE.MeshStandardMaterial({ color: 0x8a6448, roughness: 0.94 });
  const topSoil = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.28, 2.44), topSoilMat);
  topSoil.position.y = 1.14;
  topSoil.receiveShadow = true;
  root.add(topSoil);

  const probe = new THREE.Group();
  probe.position.set(0.88, 1.38, 0.2);
  root.add(probe);
  probe.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.06), new THREE.MeshStandardMaterial({ color: 0x1a2822, roughness: 0.4, metalness: 0.45 })));
  const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.07), new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.3, metalness: 0.85 }));
  goldStrip.position.y = -0.14;
  probe.add(goldStrip);

  const plant = new THREE.Group();
  plant.position.set(-0.35, 1.26, 0);
  root.add(plant);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0x3a6f45, roughness: 0.65 }));
  stem.position.y = 0.55;
  stem.castShadow = true;
  plant.add(stem);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f8255, roughness: 0.52, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), leafMat);
    leaf.scale.set(1.6, 0.2, 0.9);
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.3, 0.45 + (i % 3) * 0.26, Math.sin(a) * 0.3);
    leaf.rotation.set(0.32, -a, 0.25);
    leaf.castShadow = true;
    plant.add(leaf);
  }

  const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.28, 14), new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.4, metalness: 0.7 }));
  emitter.position.set(-0.35, 2.55, 0.4);
  root.add(emitter);

  const dCount = quality === 'low' ? 18 : 42;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(dCount * 3);
  const dPh = new Float32Array(dCount);
  for (let i = 0; i < dCount; i++) dPh[i] = Math.random();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dMat = new THREE.PointsMaterial({ color: 0x6cb0c7, size: 0.08, transparent: true, opacity: 0 });
  root.add(new THREE.Points(dGeo, dMat));

  const st = { moist: 0.3 };
  return {
    presets: { all: { pos: [3.6, 2.6, 4.2], target: [0, 1.15, 0] } },
    update(dt, elapsed, data) {
      const tgt = data.soilMoisture >= 0 ? clamp(data.soilMoisture / 100, 0, 1) : 0.25;
      st.moist = lerp(st.moist, tgt, dt * 2.8);
      const dryTop = new THREE.Color(0xa67e56);
      const wetTop = new THREE.Color(0x362417);
      topSoilMat.color.lerpColors(dryTop, wetTop, st.moist);
      topSoilMat.roughness = lerp(0.96, 0.38, st.moist);
      subSoilMat.color.lerpColors(new THREE.Color(0x826043), new THREE.Color(0x2d1e13), st.moist);

      dMat.opacity = lerp(dMat.opacity, data.pump ? 0.9 : 0, dt * 4);
      if (dMat.opacity > 0.02) {
        const pos = dGeo.attributes.position;
        for (let i = 0; i < dCount; i++) {
          dPh[i] = (dPh[i] + dt * 1.1) % 1;
          const a = i * 2.1;
          const r = dPh[i] * 0.32;
          pos.setXYZ(i, -0.35 + Math.cos(a) * r, 2.42 - dPh[i] * 1.15, 0.4 + Math.sin(a) * r);
        }
        pos.needsUpdate = true;
      }
      plant.rotation.z = Math.sin(elapsed * 1.6) * 0.025;
    },
  };
}

function buildCircuitScene(scene, pal, quality) {
  const root = new THREE.Group();
  scene.add(root);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(6.4, 6.7, 0.14, 48),
    new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.9, metalness: 0.05 })
  );
  floor.position.y = -0.07;
  floor.receiveShadow = true;
  root.add(floor);

  const frameMat = new THREE.MeshStandardMaterial({ color: pal.darkMetal, roughness: 0.38, metalness: 0.78, transparent: true, opacity: 0.62 });
  const ghostGlassMat = new THREE.MeshPhysicalMaterial({
    color: pal.glass,
    transparent: true,
    opacity: 0.075,
    roughness: 0.12,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wireEdgeMat = new THREE.LineBasicMaterial({ color: pal.metal, transparent: true, opacity: 0.24 });

  const W = 4.2, D = 3.2, H = 2.0, R = 1.15;
  const postGeo = new THREE.BoxGeometry(0.06, H, 0.06);
  [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [0, -D / 2], [0, D / 2]].forEach(([x, z]) => {
    const p = new THREE.Mesh(postGeo, frameMat);
    p.position.set(x, H / 2, z);
    root.add(p);
  });

  const beamX = new THREE.BoxGeometry(W + 0.06, 0.055, 0.055);
  [[-D / 2, 0.03], [D / 2, 0.03], [-D / 2, H], [D / 2, H], [0, H + R]].forEach(([z, y]) => {
    const b = new THREE.Mesh(beamX, frameMat);
    b.position.set(0, y, z);
    root.add(b);
  });

  const beamZ = new THREE.BoxGeometry(0.055, 0.055, D + 0.06);
  [[-W / 2, 0.03], [W / 2, 0.03], [-W / 2, H], [W / 2, H]].forEach(([x, y]) => {
    const b = new THREE.Mesh(beamZ, frameMat);
    b.position.set(x, y, 0);
    root.add(b);
  });

  const rafterLen = Math.hypot(D / 2, R);
  const rafterAngle = Math.atan2(R, D / 2);
  const rafterGeo = new THREE.BoxGeometry(0.055, 0.055, rafterLen);
  [-W / 2, 0, W / 2].forEach((x) => {
    [-1, 1].forEach((dir) => {
      const rf = new THREE.Mesh(rafterGeo, frameMat);
      rf.position.set(x, H + R / 2, (dir * D) / 4);
      rf.rotation.x = dir * rafterAngle;
      root.add(rf);
    });
  });

  const addGhostPane = (geo, pos, rot) => {
    const m = new THREE.Mesh(geo, ghostGlassMat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    root.add(m);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireEdgeMat);
    edges.position.copy(m.position);
    edges.rotation.copy(m.rotation);
    root.add(edges);
  };
  addGhostPane(new THREE.PlaneGeometry(W, H), [0, H / 2, D / 2]);
  addGhostPane(new THREE.PlaneGeometry(W, H), [0, H / 2, -D / 2]);
  addGhostPane(new THREE.PlaneGeometry(D, H), [-W / 2, H / 2, 0], [0, Math.PI / 2, 0]);
  addGhostPane(new THREE.PlaneGeometry(D, H), [W / 2, H / 2, 0], [0, Math.PI / 2, 0]);
  addGhostPane(new THREE.PlaneGeometry(W, rafterLen), [0, H + R / 2, -D / 4], [-(Math.PI / 2 - rafterAngle), 0, 0]);
  addGhostPane(new THREE.PlaneGeometry(W / 2, rafterLen), [-W / 4, H + R / 2, D / 4], [Math.PI / 2 - rafterAngle, 0, 0]);

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.4, metalness: 0.65 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd6, roughness: 0.24, metalness: 0.88 });
  const greenTerm = new THREE.MeshStandardMaterial({ color: 0x1f8a52, roughness: 0.42, metalness: 0.15 });
  const relayBlue = new THREE.MeshStandardMaterial({ color: 0x1a68a6, roughness: 0.34, metalness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.88 });

  const bedBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.36, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x252b33, roughness: 0.72, metalness: 0.25 })
  );
  bedBox.position.set(-0.48, 0.18, 0.12);
  bedBox.receiveShadow = true;
  root.add(bedBox);

  const soilDryColor = new THREE.Color(0x8e6645);
  const soilWetColor = new THREE.Color(0x3a2314);
  const soilMat = new THREE.MeshStandardMaterial({ color: soilDryColor.clone(), roughness: 0.94, metalness: 0.02 });
  const soilBed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.74), soilMat);
  soilBed.position.set(-0.48, 0.35, 0.12);
  soilBed.receiveShadow = true;
  root.add(soilBed);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8f5c, roughness: 0.55, metalness: 0.05 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f6b43, roughness: 0.7 });
  [[-1.1, -0.25], [-0.45, -0.25], [0.15, -0.25], [-1.1, 0.48], [-0.45, 0.48], [0.15, 0.48]].forEach(([px, pz], idx) => {
    const plant = new THREE.Group();
    plant.position.set(px, 0.4, pz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.32, 8), stemMat);
    stem.position.y = 0.16;
    plant.add(stem);
    for (let li = 0; li < 4; li++) {
      const a = (li * Math.PI) / 2 + idx * 0.5;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), leafMat);
      leaf.scale.set(1.3, 0.25, 0.7);
      leaf.position.set(Math.cos(a) * 0.11, 0.22 + (li % 2) * 0.08, Math.sin(a) * 0.11);
      leaf.rotation.set(0.3, -a, 0.25);
      plant.add(leaf);
    }
    root.add(plant);
  });

  const soilProbe = new THREE.Group();
  soilProbe.position.set(-0.82, 0.4, 0.55);
  const probeHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.03), new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.4 }));
  probeHead.position.y = 0.11;
  soilProbe.add(probeHead);
  const probeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.015), goldMat);
  probeBlade.position.y = 0.02;
  soilProbe.add(probeBlade);
  root.add(soilProbe);

  const boxGroup = new THREE.Group();
  boxGroup.position.set(-2.48, 0.92, 0.12);
  root.add(boxGroup);

  const boxShellMat = new THREE.MeshStandardMaterial({ color: 0x1b212a, roughness: 0.48, metalness: 0.5 });
  const boxBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 1.24), boxShellMat);
  boxBack.position.x = 0.22;
  boxGroup.add(boxBack);
  const boxTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 1.24), boxShellMat);
  boxTop.position.set(0.04, 0.66, 0);
  boxGroup.add(boxTop);
  const boxBot = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 1.24), boxShellMat);
  boxBot.position.set(0.04, -0.66, 0);
  boxGroup.add(boxBot);
  const boxSideL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.32, 0.06), boxShellMat);
  boxSideL.position.set(0.04, 0, -0.59);
  boxGroup.add(boxSideL);
  const boxSideR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.32, 0.06), boxShellMat);
  boxSideR.position.set(0.04, 0, 0.59);
  boxGroup.add(boxSideR);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.18, 0, -0.59);
  doorPivot.rotation.y = -1.78;
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 1.28, 1.18),
    new THREE.MeshPhysicalMaterial({ color: 0xd0ebf7, transparent: true, opacity: 0.16, roughness: 0.08, depthWrite: false })
  );
  doorGlass.position.set(0, 0, 0.59);
  doorPivot.add(doorGlass);
  const doorFrame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.04, 1.3, 1.2)), new THREE.LineBasicMaterial({ color: 0x74c698, transparent: true, opacity: 0.65 }));
  doorFrame.position.set(0, 0, 0.59);
  doorPivot.add(doorFrame);
  boxGroup.add(doorPivot);

  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.12, 1.02), new THREE.MeshStandardMaterial({ color: 0x0c4230, roughness: 0.36, metalness: 0.22 }));
  pcb.position.set(0.11, 0, 0);
  boxGroup.add(pcb);

  [[-0.48, -0.44], [-0.48, 0.44], [0.48, -0.44], [0.48, 0.44]].forEach(([y, z]) => {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), goldMat);
    hole.rotation.z = Math.PI / 2;
    hole.position.set(0.11, y, z);
    boxGroup.add(hole);
  });

  const j1Term = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.22), greenTerm);
  j1Term.position.set(0.02, 0.4, -0.34);
  boxGroup.add(j1Term);
  const fuseGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), new THREE.MeshPhysicalMaterial({ color: 0xe2f3ff, transparent: true, opacity: 0.65 }));
  fuseGlass.rotation.x = Math.PI / 2;
  fuseGlass.position.set(0.04, 0.42, -0.05);
  boxGroup.add(fuseGlass);
  const c1Elco = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 16), new THREE.MeshStandardMaterial({ color: 0x202731, roughness: 0.32, metalness: 0.55 }));
  c1Elco.rotation.z = Math.PI / 2;
  c1Elco.position.set(0.0, 0.4, 0.18);
  boxGroup.add(c1Elco);
  const c2Cer = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshStandardMaterial({ color: 0x2b7fff, roughness: 0.3 }));
  c2Cer.scale.set(0.55, 1, 1);
  c2Cer.position.set(0.03, 0.4, 0.34);
  boxGroup.add(c2Cer);

  const espPcb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.28), new THREE.MeshStandardMaterial({ color: 0x152740, roughness: 0.35, metalness: 0.38 }));
  espPcb.position.set(0.01, 0.04, -0.04);
  boxGroup.add(espPcb);
  const espChip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.18), metalMat);
  espChip.position.set(-0.03, 0.04, -0.04);
  boxGroup.add(espChip);
  const espUsb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.12), metalMat);
  espUsb.position.set(-0.02, 0.24, -0.04);
  boxGroup.add(espUsb);
  [-0.14, 0.06].forEach((z) => {
    const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.035), darkMat);
    hdr.position.set(0.06, 0.04, z);
    boxGroup.add(hdr);
  });

  const mcuLedMat = new THREE.MeshStandardMaterial({ color: 0x74c698, emissive: 0x74c698, emissiveIntensity: 0.3, roughness: 0.2 });
  const mcuLed = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), mcuLedMat);
  mcuLed.position.set(-0.05, 0.17, -0.1);
  boxGroup.add(mcuLed);

  const resMats = [];
  [-0.18, -0.08, 0.02, 0.12].forEach((y, ri) => {
    const rMat = new THREE.MeshStandardMaterial({ color: ri < 2 ? 0xd9a86c : 0x6ba8d4, emissive: 0xe5ab4c, emissiveIntensity: 0, roughness: 0.45 });
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10), rMat);
    res.rotation.x = Math.PI / 2;
    res.position.set(0.05, y, 0.3);
    boxGroup.add(res);
    resMats.push(rMat);
  });

  const servoPinMat = new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0xa78bfa, emissiveIntensity: 0.05, roughness: 0.25 });
  const servoPinHalo = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 20), servoPinMat);
  servoPinHalo.rotation.y = Math.PI / 2;
  servoPinHalo.position.set(-0.04, -0.1, -0.14);
  boxGroup.add(servoPinHalo);

  const relayLeds = [];
  const relayCubeMats = [];
  const relayHalos = [];
  const relayCols = [0x38bdf8, 0x34d399, 0xfbbf24];
  [-0.28, 0.0, 0.28].forEach((z, idx) => {
    const cMat = new THREE.MeshStandardMaterial({ color: 0x1a68a6, emissive: relayCols[idx], emissiveIntensity: 0, roughness: 0.34, metalness: 0.22 });
    const rCube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.18), cMat);
    rCube.position.set(0.0, -0.34, z);
    boxGroup.add(rCube);
    relayCubeMats.push(cMat);

    const hMat = new THREE.MeshBasicMaterial({ color: relayCols[idx], transparent: true, opacity: 0 });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.016, 10, 22), hMat);
    halo.rotation.y = Math.PI / 2;
    halo.position.set(-0.09, -0.34, z);
    boxGroup.add(halo);
    relayHalos.push({ mesh: halo, mat: hMat });

    const lMat = new THREE.MeshStandardMaterial({ color: relayCols[idx], emissive: relayCols[idx], emissiveIntensity: 0.08 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), lMat);
    led.position.set(-0.08, -0.22, z);
    boxGroup.add(led);
    relayLeds.push(lMat);
  });

  const pcbFocusLight = new THREE.PointLight(0xffffff, 0, 1.4, 2);
  pcbFocusLight.position.set(-0.18, -0.34, 0);
  boxGroup.add(pcbFocusLight);

  const boxLight = new THREE.PointLight(0xffffff, 0.65, 2.6, 1.8);
  boxLight.position.set(-3.1, 1.05, 0.15);
  root.add(boxLight);

  const ventPivot = new THREE.Group();
  ventPivot.position.set(W / 4, H + R, 0);
  root.add(ventPivot);
  const ventGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(W / 2 - 0.16, rafterLen - 0.14),
    new THREE.MeshPhysicalMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.22, roughness: 0.1, side: THREE.DoubleSide })
  );
  ventGlass.position.set(0, -R / 2, D / 4);
  ventGlass.rotation.x = Math.PI / 2 - rafterAngle;
  ventPivot.add(ventGlass);
  const ventRim = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.12, 0.045, 0.045), darkMat);
  ventRim.position.set(0, -R + 0.05, D / 2 - 0.05);
  ventPivot.add(ventRim);

  const servoUnit = new THREE.Group();
  servoUnit.position.set(W / 4 + 0.52, H + R - 0.24, 0.2);
  root.add(servoUnit);
  const servoBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.14), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.25 }));
  servoUnit.add(servoBody);
  const servoHorn = new THREE.Group();
  servoHorn.position.set(0, 0.12, 0.04);
  const hornArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.05), new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.3 }));
  hornArm.position.x = 0.08;
  servoHorn.add(hornArm);
  servoUnit.add(servoHorn);

  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 10), darkMat);
  lampCord.position.set(-0.35, H + R - 0.26, 0);
  root.add(lampCord);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.24, 24, 1, true), darkMat);
  lampShade.position.set(-0.35, H + R - 0.56, 0);
  root.add(lampShade);
  const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xfbbf24, emissiveIntensity: 0.06, roughness: 0.15 });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), lampBulbMat);
  lampBulb.position.set(-0.35, H + R - 0.65, 0);
  root.add(lampBulb);
  const lampConeMat = new THREE.MeshBasicMaterial({ color: 0xffd580, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const lampCone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.05, 24, 1, true), lampConeMat);
  lampCone.position.set(-0.35, H + R - 1.68, 0);
  root.add(lampCone);
  const lampLight = new THREE.PointLight(0xfbbf24, 0, 5.2, 1.4);
  lampLight.position.set(-0.35, H + R - 0.72, 0);
  root.add(lampLight);

  const fanGroup = new THREE.Group();
  fanGroup.position.set(W / 2 - 0.08, 1.32, -0.42);
  root.add(fanGroup);
  const fanHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.62), darkMat);
  fanGroup.add(fanHousing);
  const fanRotor = new THREE.Group();
  fanRotor.position.x = -0.07;
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 16), metalMat);
  fanHub.rotation.z = Math.PI / 2;
  fanRotor.add(fanHub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.22, 0.1), new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.35, metalness: 0.25 }));
    const a = (i * Math.PI) / 2;
    blade.position.set(0, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
    blade.rotation.x = a + 0.38;
    fanRotor.add(blade);
  }
  fanGroup.add(fanRotor);

  const airCount = quality === 'low' ? 16 : 32;
  const airGeo = new THREE.BufferGeometry();
  const airPos = new Float32Array(airCount * 3);
  const airPh = new Float32Array(airCount);
  for (let i = 0; i < airCount; i++) {
    airPh[i] = Math.random();
    airPos[i * 3] = 1.6;
    airPos[i * 3 + 1] = 1.32 + (Math.random() - 0.5) * 0.44;
    airPos[i * 3 + 2] = -0.42 + (Math.random() - 0.5) * 0.44;
  }
  airGeo.setAttribute('position', new THREE.BufferAttribute(airPos, 3));
  const airMat = new THREE.PointsMaterial({ color: 0x6ee7b7, size: 0.055, transparent: true, opacity: 0 });
  root.add(new THREE.Points(airGeo, airMat));

  const tankGroup = new THREE.Group();
  tankGroup.position.set(1.42, 0.58, 0.78);
  root.add(tankGroup);
  const tankGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 1.12, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x8fb8cc, transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false })
  );
  tankGroup.add(tankGlass);
  const tankWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.68, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48, roughness: 0.15 })
  );
  tankWater.position.y = -0.2;
  tankGroup.add(tankWater);
  const tankLid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24), darkMat);
  tankLid.position.y = 0.58;
  tankGroup.add(tankLid);

  const hcsrGroup = new THREE.Group();
  hcsrGroup.position.set(1.42, 1.24, 0.78);
  const hcsrBoard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }));
  hcsrGroup.add(hcsrBoard);
  [-0.07, 0.07].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 16), metalMat);
    eye.rotation.x = Math.PI / 2;
    eye.position.set(x, 0, 0.04);
    hcsrGroup.add(eye);
  });
  root.add(hcsrGroup);

  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(1.02, 0.22, 1.15);
  root.add(pumpGroup);
  const pumpMat = new THREE.MeshStandardMaterial({ color: 0x1b4d63, emissive: 0x38bdf8, emissiveIntensity: 0, roughness: 0.35, metalness: 0.42 });
  const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 20), pumpMat);
  pumpGroup.add(pumpBody);
  const pumpPipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.02, 0.38, 1.15),
    new THREE.Vector3(0.95, 0.72, 0.88),
    new THREE.Vector3(0.42, 0.78, 0.35),
    new THREE.Vector3(0.08, 0.72, 0.15),
  ]);
  const pumpPipeMat = new THREE.MeshStandardMaterial({ color: 0x627c8c, emissive: 0x38bdf8, emissiveIntensity: 0, roughness: 0.25, metalness: 0.3 });
  root.add(new THREE.Mesh(new THREE.TubeGeometry(pumpPipeCurve, 28, 0.025, 8, false), pumpPipeMat));

  const sprayCount = quality === 'low' ? 28 : 56;
  const sprayGeo = new THREE.BufferGeometry();
  const sprayPos = new Float32Array(sprayCount * 3);
  const sprayPh = new Float32Array(sprayCount);
  const sprayAng = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) {
    sprayPh[i] = Math.random();
    sprayAng[i] = (Math.random() - 0.5) * Math.PI * 1.4;
    sprayPos[i * 3] = 0.08;
    sprayPos[i * 3 + 1] = 0.72;
    sprayPos[i * 3 + 2] = 0.15;
  }
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({ color: 0x5cd3ff, size: 0.052, transparent: true, opacity: 0 });
  root.add(new THREE.Points(sprayGeo, sprayMat));

  const dhtGroup = new THREE.Group();
  dhtGroup.position.set(-0.48, 1.48, -1.5);
  const dhtBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
  dhtGroup.add(dhtBody);
  const dhtGrille = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.09), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }));
  dhtGrille.position.y = 0.02;
  dhtGroup.add(dhtGrille);
  root.add(dhtGroup);

  const ldrGroup = new THREE.Group();
  ldrGroup.position.set(0.38, 1.48, -1.5);
  const ldrPcb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.05), new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.4 }));
  ldrGroup.add(ldrPcb);
  const ldrDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 }));
  ldrDisc.rotation.x = Math.PI / 2;
  ldrDisc.position.set(0, 0.04, 0.03);
  ldrGroup.add(ldrDisc);
  root.add(ldrGroup);

  const pulseCountPerWire = quality === 'low' ? 4 : 7;
  const wiresByKey = {};
  const flows = [];
  const clipMat = new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.5, metalness: 0.5 });

  const makeOrthoPath = (pts) => {
    const path = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) {
      path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]), new THREE.Vector3(...pts[i + 1])));
    }
    return path;
  };

  const addProCable = (pts, hex, radius, key) => {
    const curve = makeOrthoPath(pts);
    const wireMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.08, roughness: 0.38, metalness: 0.35 });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 10, radius, 8, false), wireMat);
    root.add(tube);

    for (let i = 1; i < pts.length - 1; i++) {
      const clip = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.45, 8, 8), clipMat);
      clip.position.set(...pts[i]);
      root.add(clip);
    }

    const pulses = [];
    const pGeo = new THREE.SphereGeometry(radius * 2.35, 10, 10);
    for (let i = 0; i < pulseCountPerWire; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0 });
      const orb = new THREE.Mesh(pGeo, pMat);
      orb.visible = false;
      root.add(orb);
      pulses.push({ mesh: orb, mat: pMat, offset: i / pulseCountPerWire });
    }
    const leadMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    const leadOrb = new THREE.Mesh(new THREE.SphereGeometry(radius * 3.4, 14, 14), leadMat);
    leadOrb.visible = false;
    root.add(leadOrb);

    const entry = { curve, wireMat, pulses, leadOrb, leadMat, key, phase: 0, level: 0 };
    flows.push(entry);
    if (!wiresByKey[key]) wiresByKey[key] = entry;
  };

  addProCable([
    [-2.26, 1.32, 0.0],
    [-2.1, 1.32, 0.0],
    [-2.1, 2.0, 0.0],
    [-2.1, 2.0, -0.02],
    [-2.1, 3.14, 0.0],
    [-0.35, 3.14, 0.0],
    [-0.35, 2.58, 0.0],
  ], 0xfbbf24, 0.024, 'lamp');

  addProCable([
    [-2.26, 1.2, 0.14],
    [-2.1, 1.2, 0.14],
    [-2.1, 2.0, 0.14],
    [-2.1, 3.08, 0.14],
    [1.57, 3.08, 0.14],
    [1.57, 2.91, 0.2],
  ], 0xa78bfa, 0.023, 'servo');

  addProCable([
    [-2.26, 0.96, -0.22],
    [-2.1, 0.96, -0.22],
    [-2.1, 1.98, -0.22],
    [-2.1, 1.98, -1.58],
    [2.08, 1.98, -1.58],
    [2.08, 1.98, -0.42],
    [2.02, 1.32, -0.42],
  ], 0x34d399, 0.024, 'fan');

  addProCable([
    [-2.26, 0.44, 0.3],
    [-2.1, 0.44, 0.3],
    [-2.1, 0.07, 0.3],
    [-2.1, 0.07, 1.56],
    [1.02, 0.07, 1.56],
    [1.02, 0.07, 1.15],
    [1.02, 0.22, 1.15],
  ], 0x38bdf8, 0.026, 'pump');

  addProCable([
    [-2.26, 0.72, 0.08],
    [-2.1, 0.72, 0.08],
    [-2.1, 0.38, 0.08],
    [-2.1, 0.38, 0.55],
    [-0.82, 0.38, 0.55],
    [-0.82, 0.48, 0.55],
  ], 0xc8916f, 0.017, 'sensor');

  addProCable([
    [-2.26, 1.06, -0.34],
    [-2.1, 1.06, -0.34],
    [-2.1, 1.48, -0.34],
    [-2.1, 1.48, -1.52],
    [-0.48, 1.48, -1.52],
    [0.38, 1.48, -1.52],
  ], 0xe5ab4c, 0.017, 'sensor');

  addProCable([
    [-2.1, 1.48, -1.52],
    [1.42, 1.48, -1.52],
    [1.42, 1.48, 0.78],
    [1.42, 1.24, 0.78],
  ], 0x6cb0c7, 0.016, 'sensor');

  const TOUR_STEPS = {
    lamp: {
      key: 'lamp',
      pin: 'Relay CH3 · GPIO10',
      boxTitle: 'Kotak PCB → Relay CH3 (Lampu AC)',
      boxDesc: 'ESP32-C3 memicu Relay CH3 di dalam panel untuk menyalurkan arus AC 220V.',
      cableTitle: 'Arus Mengalir ke Atap Greenhouse',
      cableDesc: 'Kabel jalur atas mengikuti tiang & balok rangka menuju fitting lampu di dalam.',
      destTitle: 'Lampu AC 220V Menyala (Interior)',
      destDesc: 'Lampu menerangi tanaman di dalam greenhouse saat cahaya LDR < 30%.',
      destPos: [0.65, 1.65, 1.15],
      destTarget: [-0.35, 2.38, 0.0],
    },
    servo: {
      key: 'servo',
      pin: 'PWM LEDC · GPIO20',
      boxTitle: 'Kotak PCB → Jalur Servo SG90',
      boxDesc: 'ESP32-C3 mengirim sinyal PWM 50Hz dari GPIO20 menuju atap ventilasi.',
      cableTitle: 'Sinyal PWM Mengikuti Rangka Atas',
      cableDesc: 'Jalur kendali rapi menyusuri balok puncak menuju aktuator mikro-servo.',
      destTitle: 'Servo SG90 Membuka Atap 90°',
      destDesc: 'Horn servo berputar membuka panel ventilasi untuk membuang panas > 30°C.',
      destPos: [2.45, 3.25, 2.1],
      destTarget: [1.3, 2.75, 0.25],
    },
    fan: {
      key: 'fan',
      pin: 'Relay CH2 · GPIO7',
      boxTitle: 'Kotak PCB → Relay CH2 (Kipas DC)',
      boxDesc: 'ESP32-C3 mengaktifkan Relay CH2 (GPIO7) untuk menyalakan kipas sirkulasi.',
      cableTitle: 'Arus DC Menyusuri Rangka Belakang',
      cableDesc: 'Kabel daya DC terpasang rapi sepanjang balok belakang ke dinding kanan.',
      destTitle: 'Kipas DC Berputar & Sirkulasi Udara',
      destDesc: 'Baling-baling menarik udara panas keluar dari dalam greenhouse.',
      destPos: [0.45, 1.45, 0.65],
      destTarget: [2.02, 1.32, -0.42],
    },
    pump: {
      key: 'pump',
      pin: 'Relay CH1 · GPIO6',
      boxTitle: 'Kotak PCB → Relay CH1 (Pompa Air)',
      boxDesc: 'Saat tanah kering (< 35%), ESP32-C3 menyalakan Relay CH1 di dalam panel.',
      cableTitle: 'Arus DC Menyusuri Rangka Bawah',
      cableDesc: 'Kabel daya 5V mengalir rapi di sepanjang sisi bawah menuju unit pompa.',
      destTitle: 'Pompa Menyiram & Tanah Menjadi Basah',
      destDesc: 'Air dipompa dari tangki ke media tanam hingga kelembapan tanah mencapai ≥ 55%.',
      destPos: [-0.95, 1.25, 1.25],
      destTarget: [0.35, 0.42, 0.45],
    },
    sensor: {
      key: 'sensor',
      pin: 'DHT22 · LDR · Soil · HC-SR04',
      boxTitle: 'Kotak PCB → Bus Sensor 3,3V',
      boxDesc: 'ESP32-C3 membaca data real-time dari sensor tanah, DHT22, LDR, dan HC-SR04.',
      cableTitle: 'Jalur Data Sensor di Dalam Greenhouse',
      cableDesc: 'Kabel sensor tersusun rapi menuju probe tanah, dinding belakang, dan tangki.',
      destTitle: 'Sensor DHT22, LDR & Ultrasonik Aktif',
      destDesc: 'Memantau suhu, kelembapan udara, cahaya, dan tinggi air tangki terus-menerus.',
      destPos: [-0.25, 1.45, 0.45],
      destTarget: [0.15, 1.35, -1.2],
    },
  };

  const BOX_CAM = { pos: [-4.2, 1.28, 1.1], target: [-2.35, 0.92, 0.12] };
  const ORDER_ALL = ['lamp', 'servo', 'fan', 'pump', 'sensor'];
  const STEP_DUR = 5.6;

  const st = {
    fanSpeed: 0,
    servoDeg: 0,
    soilWetness: 0,
    pumpFlow: 0,
    tourTime: 0,
    lastTargetMode: '',
    lastNotifiedKey: '',
  };

  return {
    presets: {
      all: { pos: [-4.1, 3.1, 5.1], target: [-0.25, 1.15, 0.1] },
      box: { pos: [-4.15, 1.22, 0.95], target: [-2.35, 0.92, 0.12] },
      lamp: { pos: [0.65, 1.65, 1.15], target: [-0.35, 2.38, 0.0] },
      servo: { pos: [2.45, 3.25, 2.1], target: [1.3, 2.75, 0.25] },
      fan: { pos: [0.45, 1.45, 0.65], target: [2.02, 1.32, -0.42] },
      pump: { pos: [-0.95, 1.25, 1.25], target: [0.35, 0.42, 0.45] },
      sensor: { pos: [-0.25, 1.45, 0.45], target: [0.15, 1.35, -1.2] },
    },
    update(dt, elapsed, data) {
      const tour = data.circuitTour || { active: false, target: 'all' };
      const freePrev = data.freePreview || {};
      const status = data.connStatus || 'offline';
      const isOnline = status === 'online';
      const isProv = status === 'provisioning';

      if (tour.target !== st.lastTargetMode) {
        st.lastTargetMode = tour.target;
        st.tourTime = 0;
      }

      let cameraOverride = null;
      let tourActiveKey = null;
      let tourPhase = 'idle';
      let tourLeadU = -1;

      if (tour.active) {
        st.tourTime += dt;
        const list = tour.target === 'all' ? ORDER_ALL : [TOUR_STEPS[tour.target] ? tour.target : 'lamp'];
        const totalIdx = Math.floor(st.tourTime / STEP_DUR) % list.length;
        const localT = (st.tourTime % STEP_DUR) / STEP_DUR;
        const step = TOUR_STEPS[list[totalIdx]];
        tourActiveKey = step.key;

        const wire = wiresByKey[step.key];
        let hudTitle = step.boxTitle;
        let hudDesc = step.boxDesc;

        if (localT < 0.26) {
          tourPhase = 'box';
          tourLeadU = 0.02;
          cameraOverride = { pos: BOX_CAM.pos, target: BOX_CAM.target };
        } else if (localT < 0.64) {
          tourPhase = 'cable';
          const u = (localT - 0.26) / 0.38;
          tourLeadU = clamp(u, 0, 1);
          const pt = wire.curve.getPointAt(tourLeadU);
          cameraOverride = {
            pos: [lerp(BOX_CAM.pos[0], step.destPos[0], u), lerp(BOX_CAM.pos[1], step.destPos[1], u) + Math.sin(u * Math.PI) * 0.45, lerp(BOX_CAM.pos[2], step.destPos[2], u)],
            target: [pt.x, pt.y, pt.z],
          };
          hudTitle = step.cableTitle;
          hudDesc = step.cableDesc;
        } else {
          tourPhase = 'dest';
          tourLeadU = 1;
          cameraOverride = { pos: step.destPos, target: step.destTarget };
          hudTitle = step.destTitle;
          hudDesc = step.destDesc;
        }

        const sig = `${step.key}:${tourPhase}`;
        if (sig !== st.lastNotifiedKey && typeof data.onTourStep === 'function') {
          st.lastNotifiedKey = sig;
          data.onTourStep({ key: step.key, phase: tourPhase, pin: step.pin, title: hudTitle, desc: hudDesc });
        }
      } else {
        st.tourTime = 0;
        if (st.lastNotifiedKey !== '') {
          st.lastNotifiedKey = '';
          if (typeof data.onTourStep === 'function') data.onTourStep(null);
        }
      }

      const tourArrived = (k) => tour.active && tourActiveKey === k && tourPhase === 'dest';
      const tourFlowing = (k) => tour.active && tourActiveKey === k && tourPhase !== 'box';

      const pumpOn = (isOnline && !!data.pump) || (!tour.active && !!freePrev.pump) || tourFlowing('pump');
      const fanOn = (isOnline && !!data.fan) || (!tour.active && !!freePrev.fan) || tourFlowing('fan');
      const lampOn = (isOnline && !!data.lamp) || (!tour.active && !!freePrev.lamp) || tourFlowing('lamp');
      const servoOn = (isOnline && (!!data.servo || (typeof data.servoAngle === 'number' && data.servoAngle > 2))) || (!tour.active && !!freePrev.servo) || tourFlowing('servo');
      const sensorOn = isOnline || (!tour.active && !!freePrev.sensor) || tourFlowing('sensor');

      const pumpAct = (isOnline && !!data.pump) || (!tour.active && !!freePrev.pump) || tourArrived('pump');
      const fanAct = (isOnline && !!data.fan) || (!tour.active && !!freePrev.fan) || tourArrived('fan');
      const lampAct = (isOnline && !!data.lamp) || (!tour.active && !!freePrev.lamp) || tourArrived('lamp');
      const servoDegTgt = tourArrived('servo') || (!tour.active && !!freePrev.servo)
        ? 90
        : isOnline
          ? (typeof data.servoAngle === 'number' && data.servoAngle >= 0 ? data.servoAngle : (data.servo ? 90 : 0))
          : 0;

      const anyActive = isOnline || tour.active || pumpOn || fanOn || lampOn || servoOn || sensorOn;
      if (anyActive) {
        mcuLedMat.color.setHex(0x74c698);
        mcuLedMat.emissive.setHex(0x74c698);
        mcuLedMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 5) * 0.4;
      } else if (isProv) {
        mcuLedMat.color.setHex(0xf59e0b);
        mcuLedMat.emissive.setHex(0xf59e0b);
        mcuLedMat.emissiveIntensity = 1.5 + Math.sin(elapsed * 7) * 0.5;
      } else {
        mcuLedMat.color.setHex(0x64748b);
        mcuLedMat.emissive.setHex(0x64748b);
        mcuLedMat.emissiveIntensity = 0.1;
      }

      const pulseBeat = 0.72 + Math.sin(elapsed * 8) * 0.28;
      const pcbPumpGlow = pumpOn || (tour.active && tourActiveKey === 'pump');
      const pcbFanGlow = fanOn || (tour.active && tourActiveKey === 'fan');
      const pcbLampGlow = lampOn || (tour.active && tourActiveKey === 'lamp');
      const pcbServoGlow = servoOn || (tour.active && tourActiveKey === 'servo');
      const pcbSensorGlow = (tour.active && tourActiveKey === 'sensor') || (!tour.active && !!freePrev.sensor);

      [pcbPumpGlow, pcbFanGlow, pcbLampGlow].forEach((on, idx) => {
        relayLeds[idx].emissiveIntensity = lerp(relayLeds[idx].emissiveIntensity, on ? 3.0 * pulseBeat : 0.08, dt * 8);
        relayCubeMats[idx].emissiveIntensity = lerp(relayCubeMats[idx].emissiveIntensity, on ? 0.65 * pulseBeat : 0, dt * 8);
        relayHalos[idx].mat.opacity = lerp(relayHalos[idx].mat.opacity, on ? 0.92 * pulseBeat : 0, dt * 8);
        const s = on ? 1 + Math.sin(elapsed * 8) * 0.08 : 0.85;
        relayHalos[idx].mesh.scale.set(s, s, s);
      });

      servoPinMat.emissiveIntensity = lerp(servoPinMat.emissiveIntensity, pcbServoGlow ? 2.4 * pulseBeat : 0.05, dt * 8);
      const sScale = pcbServoGlow ? 1 + Math.sin(elapsed * 8) * 0.1 : 0.85;
      servoPinHalo.scale.set(sScale, sScale, sScale);
      resMats.forEach((rm) => {
        rm.emissiveIntensity = lerp(rm.emissiveIntensity, pcbSensorGlow ? 0.85 * pulseBeat : 0, dt * 7);
      });

      if (tour.active && tourPhase === 'box') {
        const lightMap = {
          pump: { z: -0.28, y: -0.34, col: 0x38bdf8 },
          fan: { z: 0.0, y: -0.34, col: 0x34d399 },
          lamp: { z: 0.28, y: -0.34, col: 0xfbbf24 },
          servo: { z: -0.14, y: -0.1, col: 0xa78bfa },
          sensor: { z: 0.3, y: 0.0, col: 0xe5ab4c },
        };
        const lm = lightMap[tourActiveKey] || lightMap.lamp;
        pcbFocusLight.color.setHex(lm.col);
        pcbFocusLight.position.set(-0.22, lm.y, lm.z);
        pcbFocusLight.intensity = lerp(pcbFocusLight.intensity, 2.2 * pulseBeat, dt * 8);
      } else {
        pcbFocusLight.intensity = lerp(pcbFocusLight.intensity, 0, dt * 6);
      }

      st.pumpFlow = lerp(st.pumpFlow, pumpAct ? 1 : 0, dt * 5);
      pumpMat.emissiveIntensity = st.pumpFlow * 0.95;
      pumpPipeMat.emissiveIntensity = st.pumpFlow * 0.9;
      sprayMat.opacity = st.pumpFlow * 0.92;
      if (st.pumpFlow > 0.04) {
        const sPos = sprayGeo.attributes.position;
        for (let i = 0; i < sprayCount; i++) {
          sprayPh[i] = (sprayPh[i] + dt * 1.45) % 1;
          const t = sprayPh[i];
          const spread = 0.58 * t;
          sPos.setXYZ(
            i,
            0.08 - t * 0.65 + Math.cos(sprayAng[i]) * spread * 0.45,
            0.72 + t * 0.12 - t * t * 0.48,
            0.15 + Math.sin(sprayAng[i]) * spread * 0.55
          );
        }
        sPos.needsUpdate = true;
      }

      const tgtWet = pumpAct ? 1 : (isOnline && typeof data.soilMoisture === 'number' && data.soilMoisture >= 0 ? clamp(data.soilMoisture / 100, 0, 1) : 0);
      st.soilWetness = lerp(st.soilWetness, tgtWet, dt * 1.6);
      soilMat.color.copy(soilDryColor).lerp(soilWetColor, st.soilWetness);

      st.fanSpeed = lerp(st.fanSpeed, fanAct ? 16 : 0, dt * 3.5);
      fanRotor.rotation.x += st.fanSpeed * dt;
      airMat.opacity = clamp(st.fanSpeed / 16, 0, 1) * 0.8;
      if (st.fanSpeed > 0.5) {
        const aPos = airGeo.attributes.position;
        for (let i = 0; i < airCount; i++) {
          airPh[i] = (airPh[i] + dt * 1.2) % 1;
          aPos.setX(i, 1.15 + airPh[i] * 1.05);
        }
        aPos.needsUpdate = true;
      }

      lampBulbMat.emissiveIntensity = lerp(lampBulbMat.emissiveIntensity, lampAct ? 3.4 : 0.06, dt * 5.5);
      lampLight.intensity = lerp(lampLight.intensity, lampAct ? 6.2 : 0, dt * 5.5);
      lampConeMat.opacity = lerp(lampConeMat.opacity, lampAct ? 0.13 : 0, dt * 5.5);

      st.servoDeg = lerp(st.servoDeg, servoDegTgt, dt * 5.5);
      servoHorn.rotation.z = -(st.servoDeg * Math.PI) / 180;
      ventPivot.rotation.x = -(st.servoDeg / 90) * 0.58;

      const activeMap = {
        pump: pumpOn,
        fan: fanOn,
        lamp: lampOn,
        servo: servoOn,
        sensor: sensorOn,
      };

      flows.forEach((f) => {
        const on = !!activeMap[f.key];
        f.level = lerp(f.level, on ? 1 : 0, dt * 6);
        f.wireMat.emissiveIntensity = 0.06 + f.level * (f.key === 'sensor' ? 0.65 : 1.15);
        const spd = f.key === 'sensor' ? 0.36 : 0.56;
        f.phase = (f.phase + dt * spd) % 1;
        f.pulses.forEach((p) => {
          if (f.level < 0.05) {
            p.mesh.visible = false;
            return;
          }
          p.mesh.visible = true;
          const u = (f.phase + p.offset) % 1;
          p.mesh.position.copy(f.curve.getPointAt(u));
          p.mat.opacity = f.level * 0.94;
        });

        if (tour.active && tourActiveKey === f.key && tourLeadU >= 0 && tourLeadU <= 1 && tourPhase === 'cable') {
          f.leadOrb.visible = true;
          f.leadOrb.position.copy(f.curve.getPointAt(tourLeadU));
          f.leadMat.opacity = 1;
        } else {
          f.leadOrb.visible = false;
        }
      });

      return cameraOverride;
    },
  };
}

const BUILDERS = {
  greenhouse: buildGreenhouseScene,
  water: buildWaterScene,
  servo: buildServoScene,
  fan: buildFanScene,
  lighting: buildLightingScene,
  temperature: buildTemperatureScene,
  soil: buildSoilScene,
  circuit: buildCircuitScene,
};

function createSceneInstance(container, type, getState) {
  if (!container || !BUILDERS[type]) return null;
  const quality = document.documentElement.dataset.quality || 'high';
  const pal = getThemePalette();
  const w = Math.max(container.clientWidth, 240);
  const h = Math.max(container.clientHeight, 200);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: quality !== 'low', alpha: true, powerPreference: 'high-performance' });
  } catch {
    container.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:var(--mut);font-family:var(--font-mono);font-size:12px">WebGL tidak tersedia</div>';
    return null;
  }

  const dprCap = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = document.documentElement.dataset.theme === 'dark' ? 1.08 : 1.02;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(pal.fog, 0.042);

  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
  const hemi = new THREE.HemisphereLight(pal.amb, pal.floor, document.documentElement.dataset.theme === 'dark' ? 0.65 : 1.05);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(pal.key, document.documentElement.dataset.theme === 'dark' ? 1.15 : 1.35);
  keyLight.position.set(6, 9, 6);
  keyLight.castShadow = quality !== 'low';
  keyLight.shadow.mapSize.set(quality === 'high' ? 1024 : 512, quality === 'high' ? 1024 : 512);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(pal.rim, 0.55);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  const model = BUILDERS[type](scene, pal, quality);
  const initial = model.presets.all;
  const target = new THREE.Vector3(...initial.target);
  const desiredTarget = target.clone();
  const desiredPos = new THREE.Vector3(...initial.pos);
  camera.position.copy(desiredPos);

  let yaw = Math.atan2(desiredPos.x - target.x, desiredPos.z - target.z);
  let pitch = Math.atan2(desiredPos.y - target.y, Math.hypot(desiredPos.x - target.x, desiredPos.z - target.z));
  let radius = desiredPos.distanceTo(target);
  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetRadius = radius;
  let dragging = false;
  let lastX = 0, lastY = 0;
  let hoverX = 0, hoverY = 0;

  const onDown = (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetYaw -= dx * 0.008;
    targetPitch = clamp(targetPitch + dy * 0.006, 0.08, 1.32);
  };
  const onLeave = () => { hoverX = 0; hoverY = 0; };
  const onUp = () => { dragging = false; };
  const onWheel = (e) => {
    e.preventDefault();
    targetRadius = clamp(targetRadius + e.deltaY * 0.004, 2.4, 11);
  };

  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerleave', onLeave);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointercancel', onUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

  const onResize = () => {
    const nw = Math.max(container.clientWidth, 220);
    const nh = Math.max(container.clientHeight, 180);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  const clock = new THREE.Clock();
  let rafId = 0;
  let visible = true;
  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
  }, { threshold: 0.05 });
  io.observe(container);

  const tick = () => {
    rafId = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    const motionOn = document.documentElement.dataset.motion !== 'off';

    const camOvr = model.update(dt, elapsed, getState());
    if (camOvr && !dragging) {
      desiredTarget.set(...camOvr.target);
      const dp = new THREE.Vector3(...camOvr.pos);
      const oYaw = Math.atan2(dp.x - desiredTarget.x, dp.z - desiredTarget.z);
      const oPitch = clamp(Math.atan2(dp.y - desiredTarget.y, Math.hypot(dp.x - desiredTarget.x, dp.z - desiredTarget.z)), 0.08, 1.32);
      const oRad = clamp(dp.distanceTo(desiredTarget), 2.0, 11);
      let dYaw = oYaw - targetYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      targetYaw += dYaw * Math.min(1, dt * 4.2);
      targetPitch = lerp(targetPitch, oPitch, dt * 4.2);
      targetRadius = lerp(targetRadius, oRad, dt * 4.2);
    } else if (!dragging && motionOn) {
      targetYaw += dt * (type === 'circuit' ? 0.035 : 0.085);
    }
    const pYaw = targetYaw + (motionOn && !dragging && !camOvr ? hoverX * 0.14 : 0);
    const pPitch = clamp(targetPitch + (motionOn && !dragging && !camOvr ? hoverY * 0.08 : 0), 0.08, 1.32);
    yaw = lerp(yaw, pYaw, dt * 6.0);
    pitch = lerp(pitch, pPitch, dt * 6.0);
    radius = lerp(radius, targetRadius, dt * 6.0);
    target.lerp(desiredTarget, dt * 4.5);

    camera.position.set(
      target.x + Math.cos(pitch) * Math.sin(yaw) * radius,
      target.y + Math.sin(pitch) * radius,
      target.z + Math.cos(pitch) * Math.cos(yaw) * radius
    );
    camera.lookAt(target);

    renderer.render(scene, camera);
  };
  tick();

  return {
    type,
    container,
    focusPreset(name) {
      const p = model.presets[name];
      if (!p) return;
      desiredTarget.set(...p.target);
      const dp = new THREE.Vector3(...p.pos);
      targetYaw = Math.atan2(dp.x - desiredTarget.x, dp.z - desiredTarget.z);
      targetPitch = Math.atan2(dp.y - desiredTarget.y, Math.hypot(dp.x - desiredTarget.x, dp.z - desiredTarget.z));
      targetRadius = dp.distanceTo(desiredTarget);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}

export const SceneManager = {
  active: null,
  aux: {},
  stateData: { temperature: -99, humidity: -99, soilMoisture: -1, light: -1, waterLevel: -1, pump: false, fan: false, lamp: false, servo: false, servoAngle: -1, connStatus: 'offline', simCircuit: null },

  setData(d) {
    Object.assign(this.stateData, d);
  },

  mount(container, type) {
    this.unmount();
    this.active = createSceneInstance(container, type, () => this.stateData);
  },

  mountAux(slot, container, type) {
    this.unmountAux(slot);
    this.aux[slot] = createSceneInstance(container, type, () => this.stateData);
  },

  focusAux(slot, preset) {
    if (this.aux[slot]) this.aux[slot].focusPreset(preset);
  },

  unmountAux(slot) {
    if (this.aux[slot]) {
      this.aux[slot].dispose();
      delete this.aux[slot];
    }
  },

  focus(preset) {
    if (this.active) this.active.focusPreset(preset);
  },

  refreshTheme() {
    if (this.active) {
      const { container, type } = this.active;
      this.mount(container, type);
    }
    Object.keys(this.aux).forEach((slot) => {
      const inst = this.aux[slot];
      if (inst) this.mountAux(slot, inst.container, inst.type);
    });
  },

  unmount() {
    if (this.active) {
      this.active.dispose();
      this.active = null;
    }
  },
};
