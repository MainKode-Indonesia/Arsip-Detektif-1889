import * as THREE from 'three';
import { Artifact3DId } from '../types/game';

export interface BuiltArtifact {
  group: THREE.Group;
  hotspotLocalPos: THREE.Vector3;
  hotspotLocalNormal: THREE.Vector3;
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function collectDisposable(root: THREE.Object3D, textures: THREE.Texture[]): () => void {
  return () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    textures.forEach((t) => t.dispose());
  };
}

function createBrassMaterial(roughness = 0.24, color = 0xc59a45): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.9,
    roughness,
  });
}

function createDarkBrassMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x6f5322,
    metalness: 0.85,
    roughness: 0.52,
  });
}

function buildPocketWatch(maxAniso: number, isSoftwareGl: boolean): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const brass = createBrassMaterial(0.22, 0xd0a44b);
  const brassAged = createDarkBrassMaterial();
  const steelBlue = new THREE.MeshStandardMaterial({
    color: 0x1a3154,
    metalness: 0.92,
    roughness: 0.2,
  });

  // Main body drum
  const bodyGeo = new THREE.CylinderGeometry(1.12, 1.12, 0.34, 48);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, brass);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Outer stepped bezel rim (front)
  const bezelGeo = new THREE.TorusGeometry(1.06, 0.085, 20, 48);
  const bezel = new THREE.Mesh(bezelGeo, brass);
  bezel.position.z = 0.16;
  group.add(bezel);

  // Rear bezel rim
  const rearBezel = new THREE.Mesh(bezelGeo.clone(), brassAged);
  rearBezel.position.z = -0.16;
  group.add(rearBezel);

  // Watch dial texture stopped at 23:17
  const dialTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, w * 0.5);
      grad.addColorStop(0, '#f4e7c8');
      grad.addColorStop(0.78, '#e3cea1');
      grad.addColorStop(1, '#bfa16c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle hairline crack across glass dial
      ctx.strokeStyle = 'rgba(40, 28, 12, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 140, cy - 190);
      ctx.lineTo(cx - 28, cy - 22);
      ctx.lineTo(cx + 12, cy + 56);
      ctx.lineTo(cx + 115, cy + 180);
      ctx.stroke();

      // Minute ticks
      ctx.strokeStyle = '#241a0d';
      for (let i = 0; i < 60; i++) {
        const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const r1 = i % 5 === 0 ? 202 : 216;
        const r2 = 230;
        ctx.lineWidth = i % 5 === 0 ? 4.5 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }

      // Roman numerals
      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#1f160a';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      romans.forEach((r, i) => {
        const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(r, cx + Math.cos(ang) * 165, cy + Math.sin(ang) * 165);
      });

      ctx.font = 'italic 20px Georgia, serif';
      ctx.fillStyle = '#5a4320';
      ctx.fillText('VANCE · 1889', cx, cy + 68);
      ctx.font = 'bold 20px monospace';
      ctx.fillStyle = '#7c1f16';
      ctx.fillText('23:17', cx, cy - 62);
    },
    maxAniso,
  );
  textures.push(dialTex);

  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    roughness: 0.72,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const dialGeo = new THREE.CircleGeometry(0.99, 48);
  const dial = new THREE.Mesh(dialGeo, dialMat);
  dial.position.z = 0.172;
  group.add(dial);

  // Blued steel hands frozen at 23:17 (hour slightly past 11, minute at 17)
  const hourAngle = -(((11 + 17 / 60) / 12) * Math.PI * 2);
  const minAngle = -((17 / 60) * Math.PI * 2);

  const hourHandGeo = new THREE.BoxGeometry(0.065, 0.56, 0.025);
  hourHandGeo.translate(0, 0.24, 0);
  const hourHand = new THREE.Mesh(hourHandGeo, steelBlue);
  hourHand.position.set(0, 0, 0.195);
  hourHand.rotation.z = hourAngle;
  group.add(hourHand);

  const minHandGeo = new THREE.BoxGeometry(0.042, 0.84, 0.025);
  minHandGeo.translate(0, 0.36, 0);
  const minHand = new THREE.Mesh(minHandGeo, steelBlue);
  minHand.position.set(0, 0, 0.21);
  minHand.rotation.z = minAngle;
  group.add(minHand);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 20), brass);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.21;
  group.add(pin);

  // Domed glass crystal
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    metalness: 0,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 1,
    ior: 1.5,
    thickness: 0.2,
    clearcoat: 1,
    depthWrite: false,
  });
  const crystalGeo = new THREE.SphereGeometry(2.0, 42, 18, 0, Math.PI * 2, 0, 0.535);
  crystalGeo.rotateX(Math.PI / 2);
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.z = -1.54;
  crystal.renderOrder = 3;
  group.add(crystal);

  // Crown stem + fluted winding crown + bow loop
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.26, 20), brass);
  neck.position.set(0, 1.24, 0);
  group.add(neck);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 24), brassAged);
  crown.position.set(0, 1.4, 0);
  group.add(crown);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 14, 32), brass);
  bow.position.set(0, 1.66, 0);
  bow.scale.set(1.15, 0.88, 1);
  group.add(bow);

  // Hinge block
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 16), brassAged);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, -1.14, 0);
  group.add(hinge);

  // Hidden engraved backplate clue!
  const backTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, w * 0.5);
      grad.addColorStop(0, '#c69e50');
      grad.addColorStop(0.85, '#9d7630');
      grad.addColorStop(1, '#71511a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(42, 26, 4, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 208, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(42, 26, 4, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 186, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#2d1c05';
      ctx.textAlign = 'center';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText('A. VANCE · B.M.', cx, cy - 92);

      ctx.fillStyle = '#5a160e';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('STASIUN = JAM - 12m', cx, cy + 2);

      ctx.fillStyle = '#261704';
      ctx.font = 'bold 28px monospace';
      ctx.fillText('23:17  -->  23:05', cx, cy + 68);

      ctx.font = 'italic 20px Georgia, serif';
      ctx.fillStyle = '#3a2508';
      ctx.fillText('(goresan di balik pelat)', cx, cy + 122);
    },
    maxAniso,
  );
  textures.push(backTex);

  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    metalness: 0.72,
    roughness: 0.34,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const backPlate = new THREE.Mesh(new THREE.CircleGeometry(0.99, 48), backMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -0.172;
  group.add(backPlate);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, 0, -0.2),
    hotspotLocalNormal: new THREE.Vector3(0, 0, -1),
    dispose: collectDisposable(group, textures),
  };
}

function buildApothecaryBottle(maxAniso: number, isSoftwareGl: boolean): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  // Fluted amber apothecary glass silhouette via LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, -1.25),
    new THREE.Vector2(0.56, -1.25),
    new THREE.Vector2(0.66, -1.12),
    new THREE.Vector2(0.68, -0.1),
    new THREE.Vector2(0.62, 0.35),
    new THREE.Vector2(0.32, 0.62),
    new THREE.Vector2(0.28, 1.02),
    new THREE.Vector2(0.36, 1.1),
    new THREE.Vector2(0.35, 1.18),
    new THREE.Vector2(0.24, 1.18),
  ];
  const bottleGeo = new THREE.LatheGeometry(pts, 36);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb86d24,
    metalness: 0.04,
    roughness: 0.14,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.66 : 0.94,
    ior: 1.54,
    thickness: 0.6,
    clearcoat: 0.9,
    depthWrite: false,
  });
  const bottle = new THREE.Mesh(bottleGeo, glassMat);
  bottle.renderOrder = 2;
  bottle.castShadow = true;
  group.add(bottle);

  // Dark viscous Aconitum residue inside bottom
  const liquidGeo = new THREE.CylinderGeometry(0.56, 0.54, 0.42, 32);
  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c3f,
    emissive: 0x0f2538,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.1,
  });
  const liquid = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.position.y = -0.95;
  group.add(liquid);

  // Cork stopper
  const corkMat = new THREE.MeshStandardMaterial({
    color: 0x9c784e,
    roughness: 0.92,
    metalness: 0.0,
  });
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.46, 24), corkMat);
  cork.position.y = 1.24;
  cork.rotation.z = 0.05;
  group.add(cork);

  // Curved parchment front label
  const labelTex = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e7d7b4';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#3b2814';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, w - 56, h - 56);

      ctx.fillStyle = '#261708';
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px Georgia, serif';
      ctx.fillText('LAUDANUM', w / 2, 118);
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillStyle = '#6d2318';
      ctx.fillText('POISON · TINCTURA', w / 2, 168);
      ctx.font = '18px monospace';
      ctx.fillStyle = '#4a351c';
      ctx.fillText('ST. JUDE APOTHECARY', w / 2, 208);
    },
    maxAniso,
  );
  textures.push(labelTex);

  const labelGeo = new THREE.CylinderGeometry(0.695, 0.695, 0.72, 32, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = -0.35;
  group.add(label);

  // Hidden underside glass etching clue
  const baseTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#6d3e14';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffd58f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 195, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffe1a8';
      ctx.textAlign = 'center';
      ctx.font = 'bold 56px monospace';
      ctx.fillText('C-409', cx, cy - 18);
      ctx.font = 'bold 48px Georgia, serif';
      ctx.fillText('J. C.', cx, cy + 56);
      ctx.font = '20px monospace';
      ctx.fillStyle = '#e5b970';
      ctx.fillText('LOT APOTEK KLINIK', cx, cy + 122);
    },
    maxAniso,
  );
  textures.push(baseTex);

  const baseDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 36),
    new THREE.MeshStandardMaterial({
      map: baseTex,
      roughness: 0.45,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  baseDisc.rotation.x = Math.PI / 2;
  baseDisc.position.y = -1.258;
  group.add(baseDisc);

  // Subtle decorative brass collar band
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 12, 32), createBrassMaterial(0.35));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.65;
  group.add(collar);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, -1.26, 0),
    hotspotLocalNormal: new THREE.Vector3(0, -1, 0),
    dispose: collectDisposable(group, textures),
  };
}

function buildSkeletonKey(maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const brass = createBrassMaterial(0.28, 0xc3943c);
  const darkBrass = createDarkBrassMaterial();

  // Ornate bow ring
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.085, 16, 40), brass);
  bow.position.set(0, 1.12, 0);
  group.add(bow);

  // Inner trefoil loops
  const innerL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 12, 24), darkBrass);
  innerL.position.set(-0.14, 1.16, 0);
  group.add(innerL);
  const innerR = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 12, 24), darkBrass);
  innerR.position.set(0.14, 1.16, 0);
  group.add(innerR);

  // Collars
  const collarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 20), darkBrass);
  collarTop.position.y = 0.62;
  group.add(collarTop);

  const collarMid = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 20), darkBrass);
  collarMid.position.y = 0.08;
  group.add(collarMid);

  // Main shaft (slightly bent to hint force manipulation)
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.62, 0),
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(0.05, -1.2, 0),
  ]);
  const shaft = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 24, 0.078, 16, false), brass);
  group.add(shaft);

  // Tip finial
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 16), darkBrass);
  finial.position.set(0.05, -1.24, 0);
  group.add(finial);

  // Stepped key bit via ExtrudeGeometry
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.68, 0);
  shape.lineTo(0.68, -0.18);
  shape.lineTo(0.46, -0.18);
  shape.lineTo(0.46, -0.32);
  shape.lineTo(0.68, -0.32);
  shape.lineTo(0.68, -0.58);
  shape.lineTo(0.32, -0.58);
  shape.lineTo(0.32, -0.4);
  shape.lineTo(0.18, -0.4);
  shape.lineTo(0.18, -0.58);
  shape.lineTo(0, -0.58);
  shape.closePath();

  const bitGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const bit = new THREE.Mesh(bitGeo, brass);
  bit.position.set(0.04, -0.52, -0.06);
  group.add(bit);

  // Hidden crimson wax residue + engraved inspection tag on side of bit
  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xa61e1a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const waxBlob1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), waxMat);
  waxBlob1.scale.set(0.65, 1.4, 1.2);
  waxBlob1.position.set(0.73, -0.78, 0.02);
  group.add(waxBlob1);

  const waxBlob2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), waxMat);
  waxBlob2.scale.set(0.55, 1.1, 1.1);
  waxBlob2.position.set(0.72, -0.96, -0.01);
  group.add(waxBlob2);

  // Bright metallic scratch plate on the right edge
  const scratchTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8b1f1a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffdf9a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(40, 20);
      ctx.lineTo(220, 230);
      ctx.moveTo(70, 10);
      ctx.lineTo(240, 200);
      ctx.stroke();
      ctx.fillStyle = '#ffe5b4';
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LILIN &', w / 2, 118);
      ctx.fillText('KAWAT', w / 2, 152);
    },
    maxAniso,
  );
  textures.push(scratchTex);
  const sideLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.44),
    new THREE.MeshStandardMaterial({
      map: scratchTex,
      roughness: 0.45,
      metalness: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  sideLabel.rotation.y = Math.PI / 2;
  sideLabel.position.set(0.76, -0.82, 0);
  group.add(sideLabel);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0.76, -0.82, 0),
    hotspotLocalNormal: new THREE.Vector3(1, 0, 0),
    dispose: collectDisposable(group, textures),
  };
}

function buildCipherCylinder(maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const brass = createBrassMaterial(0.24, 0xd1a348);
  const darkBrass = createDarkBrassMaterial();

  // Inner dark steel axle
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 2.3, 32),
    new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.85, roughness: 0.42 }),
  );
  core.rotation.z = Math.PI / 2;
  group.add(core);

  // Two knurled end caps
  [-1.08, 1.08].forEach((x) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.26, 28), darkBrass);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = x;
    group.add(cap);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 12, 32), brass);
    trim.rotation.y = Math.PI / 2;
    trim.position.x = x > 0 ? x - 0.12 : x + 0.12;
    group.add(trim);
  });

  // 4 rotating cipher letter rings
  const ringLetters = ['N R G H   A B C D', 'E U D Q   K O D E', 'W X M U   7  3  8', 'C A E S A R  - 3 '];
  ringLetters.forEach((letters, idx) => {
    const tex = makeCanvasTexture(
      512,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = idx % 2 === 0 ? '#d8b263' : '#c09746';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#3b2809';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(w, 6);
        ctx.moveTo(0, h - 6);
        ctx.lineTo(w, h - 6);
        ctx.stroke();

        ctx.fillStyle = '#241705';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 42px monospace';
        ctx.fillText(letters, w / 2, h / 2 + 2);
      },
      maxAniso,
    );
    textures.push(tex);
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.42, 36),
      new THREE.MeshStandardMaterial({
        map: tex,
        metalness: 0.68,
        roughness: 0.34,
      }),
    );
    ring.rotation.z = Math.PI / 2;
    ring.position.x = -0.69 + idx * 0.46;
    ring.rotation.x = idx * 0.6;
    group.add(ring);
  });

  // Hidden rear engraving bar ("CAESAR: -3")
  const barTex = makeCanvasTexture(
    512,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#4e3512';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffda88';
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#ffe39c';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 44px monospace';
      ctx.fillText('CAESAR: -3', w / 2, h / 2 + 2);
    },
    maxAniso,
  );
  textures.push(barTex);
  const rearBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.36, 0.16),
    new THREE.MeshStandardMaterial({
      map: barTex,
      roughness: 0.4,
      metalness: 0.35,
    }),
  );
  rearBar.position.set(0, 0, -0.58);
  group.add(rearBar);

  // Tilt slightly for sculptural balance
  group.rotation.z = 0.18;

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, 0, -0.68),
    hotspotLocalNormal: new THREE.Vector3(0, 0, -1),
    dispose: collectDisposable(group, textures),
  };
}

function buildCufflink(maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const silver = new THREE.MeshStandardMaterial({
    color: 0xd8dde3,
    metalness: 0.94,
    roughness: 0.18,
  });
  const silverDark = new THREE.MeshStandardMaterial({
    color: 0x626b75,
    metalness: 0.85,
    roughness: 0.5,
  });

  // Octagonal beveled face
  const octShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(ang) * 0.92;
    const y = Math.sin(ang) * 0.92;
    if (i === 0) octShape.moveTo(x, y);
    else octShape.lineTo(x, y);
  }
  octShape.closePath();

  const headGeo = new THREE.ExtrudeGeometry(octShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  headGeo.center();
  const head = new THREE.Mesh(headGeo, silver);
  head.position.y = 0.4;
  head.rotation.x = Math.PI / 2;
  group.add(head);

  // Engraved front crest face
  const crestTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#c5cbd2';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#333b42';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 180, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#20262c';
      ctx.textAlign = 'center';
      ctx.font = 'bold 120px Georgia, serif';
      ctx.fillText('V', cx, cy + 36);
      ctx.font = '24px monospace';
      ctx.fillText('SERPENT CREST', cx, cy + 125);
    },
    maxAniso,
  );
  textures.push(crestTex);
  const crest = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 32),
    new THREE.MeshStandardMaterial({
      map: crestTex,
      metalness: 0.72,
      roughness: 0.32,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  crest.rotation.x = -Math.PI / 2;
  crest.position.y = 0.61;
  group.add(crest);

  // Curved shank post
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.85, 20), silverDark);
  post.position.y = -0.1;
  group.add(post);

  // Toggle bar underneath
  const toggle = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.05, 8, 16), silver);
  toggle.rotation.z = Math.PI / 2;
  toggle.position.y = -0.58;
  group.add(toggle);

  // White chalk mud speck near edge
  const chalkMat = new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.96, metalness: 0.0 });
  const mud = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), chalkMat);
  mud.scale.set(1.4, 0.45, 1.1);
  mud.position.set(0.55, 0.25, 0.35);
  group.add(mud);

  // Hidden stamp plaque on underside of octagonal head
  const stampTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#aeb6bf';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#252a30';
      ctx.textAlign = 'center';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillText('J. C.', cx, cy - 12);
      ctx.font = 'bold 46px monospace';
      ctx.fillText('1885', cx, cy + 56);
      ctx.font = '24px monospace';
      ctx.fillStyle = '#4e463a';
      ctx.fillText('KAPUR PUTIH', cx, cy + 122);
    },
    maxAniso,
  );
  textures.push(stampTex);
  const underStamp = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 32),
    new THREE.MeshStandardMaterial({
      map: stampTex,
      roughness: 0.45,
      metalness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  underStamp.rotation.x = Math.PI / 2;
  underStamp.position.y = -0.73;
  group.add(underStamp);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, -0.74, 0),
    hotspotLocalNormal: new THREE.Vector3(0, -1, 0),
    dispose: collectDisposable(group, textures),
  };
}

function buildTrainTicket(maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const frontTex = makeCanvasTexture(
    512,
    300,
    (ctx, w, h) => {
      ctx.fillStyle = '#dfc99b';
      ctx.fillRect(0, 0, w, h);
      // Water stain corner
      const stain = ctx.createRadialGradient(w * 0.8, h * 0.78, 12, w * 0.8, h * 0.78, 145);
      stain.addColorStop(0, 'rgba(65, 52, 34, 0.46)');
      stain.addColorStop(1, 'rgba(65, 52, 34, 0)');
      ctx.fillStyle = stain;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#3c2912';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, w - 28, h - 28);

      ctx.fillStyle = '#251708';
      ctx.textAlign = 'center';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText('GREAT NORTHERN RAIL', w / 2, 62);
      ctx.font = 'bold 42px monospace';
      ctx.fillText('BLACKWOOD', w / 2, 132);
      ctx.font = '24px monospace';
      ctx.fillText('KELAS I · 14 NOV 1889', w / 2, 185);

      // Red punch stamp
      ctx.strokeStyle = '#99241b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w - 92, 92, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#99241b';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('BATAL', w - 92, 98);
    },
    maxAniso,
  );
  textures.push(frontTex);

  const backTex = makeCanvasTexture(
    512,
    300,
    (ctx, w, h) => {
      ctx.fillStyle = '#d3bc8e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#5c4424';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, w - 36, h - 36);

      ctx.fillStyle = '#1b2640';
      ctx.textAlign = 'center';
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillText('Catatan Tinta Tergesa:', w / 2, 74);

      ctx.font = 'bold 54px monospace';
      ctx.fillStyle = '#6f1811';
      ctx.fillText('22:45', w / 2, 152);

      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillStyle = '#1c243b';
      ctx.fillText('Peron 2 (Bukan 23:25!)', w / 2, 222);
    },
    maxAniso,
  );
  textures.push(backTex);

  const cardEdge = new THREE.MeshStandardMaterial({ color: 0xa68f61, roughness: 0.92, metalness: 0.0 });
  const card = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.4, 0.08),
    [
      cardEdge,
      cardEdge,
      cardEdge,
      cardEdge,
      new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.88, metalness: 0 }),
      new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.88, metalness: 0 }),
    ],
  );
  group.add(card);

  // Brass clip corner accent
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.14), createBrassMaterial(0.3));
  clip.position.set(-0.92, 0.56, 0);
  group.add(clip);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, 0, -0.08),
    hotspotLocalNormal: new THREE.Vector3(0, 0, -1),
    dispose: collectDisposable(group, textures),
  };
}

function buildTeacup(maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const porcelain = new THREE.MeshPhysicalMaterial({
    color: 0xf2eee3,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.85,
  });
  const gold = createBrassMaterial(0.2, 0xd8b154);

  // Saucer
  const saucerPts = [
    new THREE.Vector2(0, -0.56),
    new THREE.Vector2(0.55, -0.56),
    new THREE.Vector2(1.08, -0.34),
    new THREE.Vector2(1.12, -0.31),
    new THREE.Vector2(0.52, -0.46),
    new THREE.Vector2(0, -0.46),
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 40), porcelain);
  group.add(saucer);

  // Teacup body
  const cupPts = [
    new THREE.Vector2(0.0, -0.45),
    new THREE.Vector2(0.38, -0.45),
    new THREE.Vector2(0.46, -0.25),
    new THREE.Vector2(0.68, 0.28),
    new THREE.Vector2(0.72, 0.48),
    new THREE.Vector2(0.65, 0.48),
    new THREE.Vector2(0.58, 0.15),
    new THREE.Vector2(0.36, -0.34),
    new THREE.Vector2(0.0, -0.34),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 40), porcelain);
  group.add(cup);

  // Gilded rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.685, 0.024, 12, 48), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48;
  group.add(rim);

  // Curved handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 0.34, 0),
    new THREE.Vector3(1.05, 0.38, 0),
    new THREE.Vector3(1.02, -0.1, 0),
    new THREE.Vector3(0.48, -0.2, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 24, 0.055, 12, false), porcelain);
  group.add(handle);

  // Tea surface with faint iridescent blue Aconitum crystal sheen
  const teaTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
      g.addColorStop(0, '#5a3214');
      g.addColorStop(0.74, '#3a1f0b');
      g.addColorStop(1, '#263f57');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(130, 205, 255, 0.72)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 224, 0, Math.PI * 2);
      ctx.stroke();
    },
    maxAniso,
  );
  textures.push(teaTex);
  const teaSurface = new THREE.Mesh(
    new THREE.CircleGeometry(0.61, 40),
    new THREE.MeshStandardMaterial({
      map: teaTex,
      roughness: 0.14,
      metalness: 0.08,
    }),
  );
  teaSurface.rotation.x = -Math.PI / 2;
  teaSurface.position.y = 0.24;
  group.add(teaSurface);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, 0.28, 0),
    hotspotLocalNormal: new THREE.Vector3(0, 1, 0),
    dispose: collectDisposable(group, textures),
  };
}

function buildWaxSeal(maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const waxTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#8b1915';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d35046';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 185, 0, Math.PI * 2);
      ctx.stroke();

      // Wire groove impression cutting diagonally
      ctx.strokeStyle = '#330806';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(40, 140);
      ctx.lineTo(470, 380);
      ctx.stroke();

      ctx.fillStyle = '#f2b8a8';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.fillText('VANCE', cx, cy + 16);
    },
    maxAniso,
  );
  textures.push(waxTex);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.12, 0.26, 40),
    new THREE.MeshStandardMaterial({
      color: 0x8a1b16,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  group.add(disc);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 40),
    new THREE.MeshStandardMaterial({
      map: waxTex,
      roughness: 0.56,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.135;
  group.add(face);

  // Brass wire resting alongside groove
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.1, 0.2, -0.45),
    new THREE.Vector3(0, 0.17, 0.05),
    new THREE.Vector3(1.12, 0.22, 0.52),
  ]);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 24, 0.032, 10, false), createBrassMaterial(0.28));
  group.add(wire);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, 0.18, 0),
    hotspotLocalNormal: new THREE.Vector3(0, 1, 0),
    dispose: collectDisposable(group, textures),
  };
}

function buildDossierPlaque(title: string, maxAniso: number): BuiltArtifact {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const tex = makeCanvasTexture(
    512,
    360,
    (ctx, w, h) => {
      ctx.fillStyle = '#e2cfa8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#3e2912';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.fillStyle = '#241608';
      ctx.textAlign = 'center';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('ARSIP BUKTI 1889', w / 2, 72);
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(title.slice(0, 22), w / 2, 180);
      ctx.font = 'italic 22px Georgia, serif';
      ctx.fillStyle = '#6c2017';
      ctx.fillText('Periksa analisis di terminal', w / 2, 260);
    },
    maxAniso,
  );
  textures.push(tex);

  const edge = new THREE.MeshStandardMaterial({ color: 0x6b532c, roughness: 0.72, metalness: 0.25 });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.55, 0.12),
    [
      edge,
      edge,
      edge,
      edge,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 }),
      edge,
    ],
  );
  group.add(plaque);

  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x9b221a, roughness: 0.58, metalness: 0.05 }),
  );
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0.68, -0.46, 0.08);
  group.add(seal);

  return {
    group,
    hotspotLocalPos: new THREE.Vector3(0, 0, 0.1),
    hotspotLocalNormal: new THREE.Vector3(0, 0, 1),
    dispose: collectDisposable(group, textures),
  };
}

export function buildEvidenceArtifact(
  kind: Artifact3DId,
  title: string,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltArtifact {
  switch (kind) {
    case 'jam_saku':
      return buildPocketWatch(maxAnisotropy, isSoftwareGl);
    case 'botol_kaca':
      return buildApothecaryBottle(maxAnisotropy, isSoftwareGl);
    case 'kunci_kerangka':
      return buildSkeletonKey(maxAnisotropy);
    case 'silinder_sandi':
      return buildCipherCylinder(maxAnisotropy);
    case 'cufflink_perak':
      return buildCufflink(maxAnisotropy);
    case 'tiket_kereta':
      return buildTrainTicket(maxAnisotropy);
    case 'cangkir_teh':
      return buildTeacup(maxAnisotropy);
    case 'lilin_segel':
      return buildWaxSeal(maxAnisotropy);
    default:
      return buildDossierPlaque(title, maxAnisotropy);
  }
}
