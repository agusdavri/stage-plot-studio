import { useEffect, useRef, useState } from 'preact/hooks';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { t } from '../i18n';
import { dataUrlToBytes, downloadBlob, safeFileName } from '../io/download';
import { uid } from '../model/factory';
import { store, useStore } from '../state/store';
import { buildThreeScene, presetCamera, type Built, type BuildOptions } from '../three/build';
import { disposeTree, exportSceneGlb } from '../three/offscreen';
import { Icon } from './icons';
import { IconButton } from './controls';

interface Opts {
  ortho: boolean;
  fov: number;
  wireframe: boolean;
  shadows: boolean;
  beams: boolean;
  labels: boolean;
}

const PRESETS = ['foh', 'audience', 'top', 'left', 'right', 'back'] as const;

export default function View3D() {
  const st = useStore();
  const scene = st.scene;
  const host = useRef<HTMLDivElement>(null);
  const ctx = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    persp: THREE.PerspectiveCamera;
    ortho: THREE.OrthographicCamera;
    controls: OrbitControls;
    built: Built | null;
    raf: number;
    dirty: boolean;
  } | null>(null);
  const [opts, setOpts] = useState<Opts>({
    ortho: false,
    fov: 50,
    wireframe: false,
    shadows: true,
    beams: true,
    labels: true,
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const cam = () => (ctx.current ? (optsRef.current.ortho ? ctx.current.ortho : ctx.current.persp) : null);

  // inizializzazione
  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    } catch {
      setErr(t('v3d.noWebgl'));
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute('data-testid', 'canvas-3d');
    renderer.domElement.setAttribute('aria-label', t('v3d.aria'));
    el.appendChild(renderer.domElement);
    const sc = new THREE.Scene();
    const persp = new THREE.PerspectiveCamera(50, 1, 0.05, 500);
    const ortho = new THREE.OrthographicCamera(-10, 10, 10, -10, -200, 500);
    const controls = new OrbitControls(persp, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.maxPolarAngle = Math.PI * 0.495;
    const c = { renderer, scene: sc, persp, ortho, controls, built: null as Built | null, raf: 0, dirty: true };
    ctx.current = c;
    controls.addEventListener('change', () => (c.dirty = true));
    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      persp.aspect = w / h;
      persp.updateProjectionMatrix();
      const span = ortho.userData.span ?? 20;
      ortho.left = (-span * w) / h / 2;
      ortho.right = (span * w) / h / 2;
      ortho.top = span / 2;
      ortho.bottom = -span / 2;
      ortho.updateProjectionMatrix();
      c.dirty = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const loop = () => {
      c.raf = requestAnimationFrame(loop);
      const moved = controls.update();
      if (c.dirty || moved) {
        c.dirty = false;
        renderer.render(sc, optsRef.current.ortho ? ortho : persp);
      }
    };
    loop();
    return () => {
      cancelAnimationFrame(c.raf);
      ro.disconnect();
      controls.dispose();
      if (c.built) disposeTree(c.built.root);
      renderer.dispose();
      renderer.domElement.remove();
      ctx.current = null;
    };
  }, []);

  // (ri)costruzione della scena quando cambiano dati o opzioni
  const firstBuild = useRef(true);
  useEffect(() => {
    const c = ctx.current;
    if (!c) return;
    if (c.built) {
      c.scene.remove(c.built.root);
      disposeTree(c.built.root);
    }
    const bo: BuildOptions = {
      theme: st.ui.theme,
      shadows: opts.shadows,
      wireframe: opts.wireframe,
      beams: opts.beams,
      labels: opts.labels,
      lang: st.ui.lang,
      hierarchy: st.ui.hierarchy,
    };
    c.built = buildThreeScene(st.project, scene, bo);
    c.scene.add(c.built.root);
    c.scene.background = new THREE.Color(st.ui.theme === 'dark' ? '#0f1114' : '#eef0f3');
    c.scene.fog = new THREE.Fog(st.ui.theme === 'dark' ? 0x0f1114 : 0xeef0f3, 40, 140);
    c.renderer.shadowMap.enabled = opts.shadows;
    if (firstBuild.current) {
      firstBuild.current = false;
      applyPreset('foh');
    }
    c.dirty = true;
  }, [
    st.project,
    scene.id,
    st.ui.theme,
    st.ui.lang,
    st.ui.hierarchy,
    opts.shadows,
    opts.wireframe,
    opts.beams,
    opts.labels,
  ]);

  // camera ortho/persp e FOV
  const prevOrtho = useRef(opts.ortho);
  useEffect(() => {
    const c = ctx.current;
    if (!c) return;
    const switched = prevOrtho.current !== opts.ortho;
    prevOrtho.current = opts.ortho;
    if (!switched) {
      c.persp.fov = opts.fov;
      c.persp.updateProjectionMatrix();
      c.dirty = true;
      return;
    }
    const from = opts.ortho ? c.persp : c.ortho;
    const to = opts.ortho ? c.ortho : c.persp;
    to.position.copy(from.position);
    to.quaternion.copy(from.quaternion);
    c.persp.fov = opts.fov;
    c.persp.updateProjectionMatrix();
    if (opts.ortho) {
      const dist = c.persp.position.distanceTo(c.controls.target);
      c.ortho.userData.span = 2 * dist * Math.tan((c.persp.fov * Math.PI) / 360);
      c.ortho.zoom = 1;
      const el = host.current!;
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      const span = c.ortho.userData.span;
      Object.assign(c.ortho, {
        left: (-span * w) / h / 2,
        right: (span * w) / h / 2,
        top: span / 2,
        bottom: -span / 2,
      });
      c.ortho.updateProjectionMatrix();
    }
    c.controls.object = to;
    c.controls.update();
    c.dirty = true;
  }, [opts.ortho, opts.fov]);

  function applyPreset(p: string) {
    const c = ctx.current;
    if (!c || !c.built) return;
    const pc = presetCamera(scene, c.built, p);
    const camera = cam()!;
    camera.position.copy(pc.pos);
    c.controls.target.copy(pc.target);
    if (pc.fov && !optsRef.current.ortho) {
      setOpts({ ...optsRef.current, fov: pc.fov });
    }
    camera.lookAt(pc.target);
    c.controls.update();
    c.dirty = true;
  }

  function saveView() {
    const c = ctx.current;
    if (!c) return;
    const camera = cam()!;
    const name = t('v3d.viewN', { n: scene.views.length + 1 });
    store.commit(t('hist.saveView'), (_p, s) => {
      s.views.push({
        id: uid('v'),
        name,
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [c.controls.target.x, c.controls.target.y, c.controls.target.z],
        fov: opts.fov,
        ortho: opts.ortho,
      });
    });
    store.toast(t('toast.viewSaved', { name }), 'ok');
  }

  function loadView(id: string) {
    const v = scene.views.find((x) => x.id === id);
    const c = ctx.current;
    if (!v || !c) return;
    setOpts({ ...opts, ortho: v.ortho, fov: v.fov });
    requestAnimationFrame(() => {
      const camera = cam()!;
      camera.position.set(...v.position);
      c.controls.target.set(...v.target);
      camera.lookAt(c.controls.target);
      c.controls.update();
      c.dirty = true;
    });
  }

  function deleteView(id: string) {
    store.commit(t('hist.deleteView'), (_p, s) => {
      s.views = s.views.filter((v) => v.id !== id);
    });
  }

  function snapshot() {
    const c = ctx.current;
    if (!c) return;
    c.renderer.render(c.scene, cam()!);
    const url = c.renderer.domElement.toDataURL('image/png');
    downloadBlob(`${safeFileName(st.project.meta.title)}-3d.png`, dataUrlToBytes(url), 'image/png');
  }

  async function glb() {
    setBusy(true);
    try {
      const bytes = await exportSceneGlb(st.project, scene);
      downloadBlob(`${safeFileName(st.project.meta.title)}.glb`, bytes, 'model/gltf-binary');
    } catch (e) {
      store.toast(t('err.export') + ': ' + (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  function fullscreen() {
    const el = host.current?.parentElement;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => {});
  }

  const performers = scene.objects.filter((o) => o.person && !o.hidden);

  return (
    <div class="view3d" data-testid="view-3d">
      <div class="view3d-stage" ref={host}>
        {err && <div class="empty-state">{err}</div>}
        <ul class="view3d-hint" aria-label={t('v3d.hintLabel')}>
          <li>
            <kbd>{t('v3d.mDrag')}</kbd> {t('v3d.hOrbit')}
          </li>
          <li>
            <kbd>{t('v3d.mWheel')}</kbd> {t('v3d.hZoom')}
          </li>
          <li>
            <kbd>{t('v3d.mRight')}</kbd> {t('v3d.hPan')}
          </li>
        </ul>
        <div class="view3d-tools">
          <IconButton icon="maximize" label={t('v3d.fullscreen')} variant="default" onClick={fullscreen} />
        </div>
      </div>
      <aside class="view3d-side" aria-label={t('tab.3d')}>
        <div class="panel-head">
          <h2>{t('tab.3d')}</h2>
        </div>
        <div class="section">
          <h3>{t('v3d.presets')}</h3>
          <div class="btn-grid">
            {PRESETS.map((p) => (
              <button class="btn sm" key={p} onClick={() => applyPreset(p)} data-testid={`preset-${p}`}>
                {t(`v3d.p.${p}`)}
              </button>
            ))}
          </div>
          {performers.length > 0 && (
            <label class="field">
              <span>{t('v3d.povMusician')}</span>
              <select
                onChange={(e) => {
                  const v = (e.target as HTMLSelectElement).value;
                  if (v) applyPreset('p:' + v);
                  (e.target as HTMLSelectElement).value = '';
                }}
              >
                <option value="">{t('v3d.povPick')}</option>
                {performers.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.person?.name || o.label || o.person?.role || o.type}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div class="section">
          <h3>{t('v3d.camera')}</h3>
          <div class="seg block" role="group" aria-label={t('v3d.camera')}>
            <button class="btn sm" aria-pressed={!opts.ortho} onClick={() => setOpts({ ...opts, ortho: false })}>
              {t('v3d.persp')}
            </button>
            <button class="btn sm" aria-pressed={opts.ortho} onClick={() => setOpts({ ...opts, ortho: true })}>
              {t('v3d.ortho')}
            </button>
          </div>
          {!opts.ortho && (
            <label class="field">
              <span class="row">
                {t('v3d.fov')}
                <span class="ml-auto mono">{opts.fov}°</span>
              </span>
              <input
                type="range"
                min={20}
                max={100}
                value={opts.fov}
                onInput={(e) => setOpts({ ...opts, fov: +(e.target as HTMLInputElement).value })}
              />
            </label>
          )}
        </div>
        <div class="section">
          <h3>{t('v3d.display')}</h3>
          <div class="opt-list">
            {(['wireframe', 'shadows', 'beams', 'labels'] as const).map((k) => (
              <label class="check" key={k}>
                <input
                  type="checkbox"
                  checked={opts[k]}
                  onChange={(e) => setOpts({ ...opts, [k]: (e.target as HTMLInputElement).checked })}
                />
                {t(`v3d.${k}`)}
              </label>
            ))}
            <label class="check">
              <input
                type="checkbox"
                checked={st.ui.hierarchy}
                onChange={(e) => store.setUI({ hierarchy: (e.target as HTMLInputElement).checked })}
                data-testid="hierarchy-3d"
              />
              {t('hierarchy.title')}
            </label>
          </div>
        </div>
        <div class="section">
          <h3>{t('v3d.saved')}</h3>
          {scene.views.length === 0 && <p class="hint m-0">{t('v3d.noSaved')}</p>}
          {scene.views.map((v) => (
            <div class="row" key={v.id}>
              <button class="btn sm ghost grow" onClick={() => loadView(v.id)}>
                <Icon name="camera" size={14} /> {v.name}
              </button>
              {!st.ui.readOnly && (
                <IconButton icon="trash" label={t('v3d.deleteView')} onClick={() => deleteView(v.id)} />
              )}
            </div>
          ))}
          {!st.ui.readOnly && (
            <button class="btn sm" onClick={saveView}>
              <Icon name="plus" size={14} /> {t('v3d.saveView')}
            </button>
          )}
        </div>
        <div class="section">
          <h3>{t('v3d.export')}</h3>
          <div class="btn-grid">
            <button class="btn sm" onClick={snapshot} data-testid="export-3d-png">
              <Icon name="download" size={14} /> PNG
            </button>
            <button class="btn sm" onClick={glb} disabled={busy}>
              <Icon name="download" size={14} /> GLB
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
