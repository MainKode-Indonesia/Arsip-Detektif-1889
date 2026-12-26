import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CASES } from '../data/cases';
import { audioEngine } from '../engine/audio';
import { buildEvidenceArtifact, BuiltArtifact } from '../three/evidenceArtifacts';
import { CaseId, PlayerNotesState } from '../types/game';

interface EvidenceViewer3DProps {
  activeCaseId: CaseId;
  activeItemId: string;
  inventoryIds: string[];
  unlockedHiddenClues: string[];
  onSelectItem: (itemId: string) => void;
  onDiscoverHiddenClue: (itemId: string) => void;
  onClose: () => void;
  notes?: PlayerNotesState;
}

const _camDir = new THREE.Vector3();
const _worldNormal = new THREE.Vector3();
const _origin = new THREE.Vector3(0, 0, 0);

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function EvidenceViewer3D({
  activeCaseId,
  activeItemId,
  inventoryIds,
  unlockedHiddenClues,
  onSelectItem,
  onDiscoverHiddenClue,
  onClose,
}: EvidenceViewer3DProps) {
  const caseDef = CASES[activeCaseId] ?? CASES.jam_2317;
  const caseRef = useRef(caseDef);
  caseRef.current = caseDef;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeItemRef = useRef(activeItemId);
  const unlockedRef = useRef(unlockedHiddenClues);
  const discoverCbRef = useRef(onDiscoverHiddenClue);
  const selectCbRef = useRef(onSelectItem);
  const closeCbRef = useRef(onClose);
  const inventoryRef = useRef(inventoryIds);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [clueBanner, setClueBanner] = useState<string | null>(null);
  const [angleMatchPct, setAngleMatchPct] = useState<number>(0);

  activeItemRef.current = activeItemId;
  unlockedRef.current = unlockedHiddenClues;
  discoverCbRef.current = onDiscoverHiddenClue;
  selectCbRef.current = onSelectItem;
  closeCbRef.current = onClose;
  inventoryRef.current = inventoryIds;

  const sceneRefs = useRef<{
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    controls: OrbitControls | null;
    renderer: THREE.WebGLRenderer | null;
    artifact: BuiltArtifact | null;
    maxAniso: number;
    isSoftwareGl: boolean;
    requestRender: () => void;
    loadItem: (id: string) => void;
  }>({
    scene: null,
    camera: null,
    controls: null,
    renderer: null,
    artifact: null,
    maxAniso: 1,
    isSoftwareGl: false,
    requestRender: () => {},
    loadItem: () => {},
  });

  // Mount WebGL once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL tidak tersedia pada peramban ini. Gunakan perintah "analisis <bukti>" di terminal.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x0c0a07, 1);

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0a07);
    scene.fog = new THREE.FogExp2(0x0c0a07, 0.085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 60);
    camera.position.set(1.6, 1.15, 4.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 8.2;
    controls.target.set(0, 0, 0);

    // 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xaec6df, 0x3a2a16, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
    keyLight.position.set(4.5, 5.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const d = 3.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88b4e8, 1.1);
    rimLight.position.set(-4.2, 2.5, -4.5);
    scene.add(rimLight);

    // Subtle grounded contact shadow & measurement turntable ring
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d')!;
    const sgrad = sctx.createRadialGradient(128, 128, 8, 128, 128, 120);
    sgrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    sgrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
    sgrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.62;
    scene.add(shadowPlane);

    const stageRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.82, 64),
      new THREE.MeshBasicMaterial({
        color: 0xd09a3c,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    stageRing.rotation.x = -Math.PI / 2;
    stageRing.position.y = -1.6;
    scene.add(stageRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.15, 64),
      new THREE.MeshBasicMaterial({
        color: 0xd09a3c,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = -1.595;
    scene.add(innerRing);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastMatchCheck = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function evaluateHotspotAngle() {
      const art = sceneRefs.current.artifact;
      const item = caseRef.current.evidence[activeItemRef.current];
      if (!art || !item?.hiddenClueId) {
        setAngleMatchPct(0);
        return;
      }

      _camDir.subVectors(camera.position, _origin).normalize();
      _worldNormal.copy(art.hotspotLocalNormal).applyQuaternion(art.group.quaternion).normalize();
      const dot = _camDir.dot(_worldNormal);
      const pct = Math.max(0, Math.min(100, Math.round(((dot - 0.15) / 0.6) * 100)));
      setAngleMatchPct(pct);

      if (dot > 0.72 && !unlockedRef.current.includes(item.hiddenClueId)) {
        audioEngine.playHiddenClue();
        const hc = caseRef.current.hiddenClues[item.hiddenClueId];
        setClueBanner(
          hc ? `PETUNJUK TERUNGKAP: ${hc.title} — ${hc.summary}` : 'PETUNJUK TERUNGKAP!',
        );
        discoverCbRef.current(item.id);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);

        const now = performance.now();
        if (now - lastMatchCheck > 90) {
          lastMatchCheck = now;
          evaluateHotspotAngle();
        }

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function loadItem(itemId: string) {
      if (sceneRefs.current.artifact) {
        scene.remove(sceneRefs.current.artifact.group);
        sceneRefs.current.artifact.dispose();
        sceneRefs.current.artifact = null;
      }
      const item = caseRef.current.evidence[itemId];
      if (!item) return;
      const built = buildEvidenceArtifact(
        item.artifact3d ?? 'dokumen_umum',
        item.name,
        maxAniso,
        isSoftwareGl,
      );
      scene.add(built.group);
      sceneRefs.current.artifact = built;
      camera.position.set(1.5, 1.05, 4.6);
      controls.target.set(0, 0, 0);
      controls.update();
      setClueBanner(null);
      setAngleMatchPct(0);
      requestRender();
    }

    sceneRefs.current = {
      scene,
      camera,
      controls,
      renderer,
      artifact: null,
      maxAniso,
      isSoftwareGl,
      requestRender,
      loadItem,
    };

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      const nw = Math.max(container.clientWidth, 320);
      const nh = Math.max(container.clientHeight, 240);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Koneksi grafis 3D terputus sementara.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    loadItem(activeItemRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      if (sceneRefs.current.artifact) {
        sceneRefs.current.artifact.dispose();
        sceneRefs.current.artifact = null;
      }
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  // Swap artifact when activeItemId changes
  useEffect(() => {
    sceneRefs.current.loadItem(activeItemId);
  }, [activeItemId]);

  // Keyboard controls inside 3D Inspector
  useEffect(() => {
    const rotateBy = (dx: number, dy: number) => {
      const cam = sceneRefs.current.camera;
      const ctrl = sceneRefs.current.controls;
      if (!cam || !ctrl) return;
      const offset = cam.position.clone().sub(ctrl.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta += dx;
      spherical.phi = Math.max(0.12, Math.min(Math.PI - 0.12, spherical.phi + dy));
      offset.setFromSpherical(spherical);
      cam.position.copy(ctrl.target).add(offset);
      ctrl.update();
      sceneRefs.current.requestRender();
    };

    const cycleItem = (dir: number) => {
      const list = inventoryRef.current;
      if (list.length <= 1) return;
      const idx = Math.max(0, list.indexOf(activeItemRef.current));
      const next = list[(idx + dir + list.length) % list.length];
      selectCbRef.current(next);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        closeCbRef.current();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        rotateBy(-0.28, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        rotateBy(0.28, 0);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        rotateBy(0, -0.24);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        rotateBy(0, 0.24);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (sceneRefs.current.camera && sceneRefs.current.controls) {
          sceneRefs.current.camera.position.set(1.5, 1.05, 4.6);
          sceneRefs.current.controls.target.set(0, 0, 0);
          sceneRefs.current.controls.update();
          sceneRefs.current.requestRender();
        }
      } else if (e.key === ']' || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        cycleItem(1);
      } else if (e.key === '[' || (e.key === 'Tab' && e.shiftKey)) {
        e.preventDefault();
        cycleItem(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const item = caseDef.evidence[activeItemId];
  const hiddenClue = item?.hiddenClueId ? caseDef.hiddenClues[item.hiddenClueId] : null;
  const isRevealed = hiddenClue ? unlockedHiddenClues.includes(hiddenClue.id) : false;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080604]/95 crt-text-glow">
      {/* Minimal top strip */}
      <div
        className="flex items-baseline justify-between gap-6 px-6 py-4 border-b"
        style={{ borderColor: 'var(--crt-border)' }}
      >
        <div className="min-w-0">
          <div className="text-lg font-semibold tracking-wide truncate" style={{ color: 'var(--crt-fg-bright)' }}>
            Inspektor Barang Bukti 3D — {item?.name ?? activeItemId}
          </div>
          <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--crt-fg-dim)' }}>
            {activeItemId} · Artefak {Math.max(1, inventoryIds.indexOf(activeItemId) + 1)}/{inventoryIds.length}
            {isRevealed ? ' · Temuan tercatat' : ''}
          </div>
        </div>
        <div className="text-xs shrink-0 whitespace-nowrap" style={{ color: 'var(--crt-fg-dim)' }}>
          [Seret] Putar · [Scroll] Zoom · [Tab] Ganti · [R] Reset · [ESC] Kembali
        </div>
      </div>

      {/* Unobstructed 100% center 3D viewport */}
      <div className="relative flex-1 min-h-0">
        {webglError ? (
          <div className="flex h-full items-center justify-center p-8 text-center">
            <div className="max-w-md space-y-2">
              <div className="text-base font-semibold" style={{ color: 'var(--crt-danger)' }}>
                {webglError}
              </div>
              <div className="text-xs" style={{ color: 'var(--crt-fg-dim)' }}>
                Tekan ESC untuk kembali ke terminal teks.
              </div>
            </div>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}
      </div>

      {/* Compact single bottom caption dock (no obstructing side panels) */}
      <div
        className="px-6 py-3.5 border-t bg-[#0a0805]"
        style={{ borderColor: 'var(--crt-border)' }}
      >
        {clueBanner ? (
          <div className="text-sm font-medium" style={{ color: 'var(--crt-accent)' }}>
            {clueBanner}
          </div>
        ) : isRevealed && hiddenClue ? (
          <div className="text-sm" style={{ color: 'var(--crt-accent)' }}>
            Temuan ({hiddenClue.title}): {hiddenClue.summary}
          </div>
        ) : (
          <div className="text-xs" style={{ color: 'var(--crt-fg)' }}>
            {item?.description}
          </div>
        )}
      </div>
    </div>
  );
}
