import { useEffect, useRef, useState } from 'preact/hooks';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { t } from '../i18n';
import { dataUrlToBytes, downloadBlob, safeFileName } from '../io/download';
import { LIBRARY, objectName } from '../library';
import { performerGroups } from '../library/performers';
import { uid } from '../model/factory';
import { objectFromItem } from '../model/ops';
import type { Scene } from '../model/schema';
import { store, useStore } from '../state/store';
import { buildThreeScene, presetCamera, type Built, type BuildOptions, type Quality } from '../three/build';
import { disposeTree, exportSceneGlb } from '../three/offscreen';
import { declutter } from '../three/show';
import { configureRenderer, disposeEnvironment, dressScene, Pipeline, QUALITY } from '../three/render';
import { isCoarse, isNarrow } from './device';
import { Icon } from './icons';
import { IconButton } from './controls';

type QualityPick = 'auto' | Quality;

interface Opts {
  ortho: boolean;
  fov: number;
  wireframe: boolean;
  shadows: boolean;
  beams: boolean;
  labels: boolean;
  /** musicisti generati per gli strumenti suonati */
  musicians: boolean;
  quality: QualityPick;
  ao: boolean;
  mood: boolean;
  crowd: boolean;
}

/** inquadrature principali (in evidenza) e secondarie */
const SHOTS = ['foh', 'audience', 'top', 'drummer'] as const;
const MORE = ['left', 'right', 'back'] as const;
const QUALITIES: QualityPick[] = ['auto', 'draft', 'good', 'presentation'];
const QKEY = 'sps-3d-quality';
const MKEY = 'sps-3d-musicians';
/** luci di scena e pubblico: accesi finché non li si spegne */
const SKEY = 'sps-3d-show';
const CKEY = 'sps-3d-crowd';

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** oggetti in più per la prova di carico (solo nella vista, il progetto non cambia) */
function withStress(scene: Scene, n: number): Scene {
  if (!n) return scene;
  const pool = LIBRARY.filter((i) => i.shape !== 'zone' && (i.kind ?? 'item') === 'item' && i.w < 2.5 && i.d < 2.5);
  const extra = Array.from({ length: n }, (_, i) => {
    const item = pool[(i * 37) % pool.length];
    const x = -scene.stage.width / 2 + 0.5 + ((i * 0.73) % (scene.stage.width - 1));
    const y = 0.4 + ((i * 1.37) % (scene.stage.depth - 0.8));
    return objectFromItem(item, x, y);
  });
  return { ...scene, objects: [...scene.objects, ...extra] };
}

export default function View3D() {
  const st = useStore();
  const scene = st.scene;
  const host = useRef<HTMLDivElement>(null);
  const ctx = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    pipe: Pipeline;
    persp: THREE.PerspectiveCamera;
    ortho: THREE.OrthographicCamera;
    controls: OrbitControls;
    built: Built | null;
    raf: number;
    dirty: boolean;
    tween: { from: [THREE.Vector3, THREE.Vector3]; to: [THREE.Vector3, THREE.Vector3]; t0: number; ms: number } | null;
    frames: number;
    force: boolean;
  } | null>(null);
  const [opts, setOpts] = useState<Opts>(() => {
    const q = (localStorage.getItem(QKEY) as QualityPick | null) ?? 'auto';
    return {
      ortho: false,
      fov: 50,
      wireframe: false,
      shadows: true,
      beams: true,
      labels: true,
      musicians: localStorage.getItem(MKEY) !== '0',
      quality: QUALITIES.includes(q) ? q : 'auto',
      ao: q === 'presentation',
      mood: localStorage.getItem(SKEY) !== '0',
      crowd: localStorage.getItem(CKEY) !== '0',
    };
  });
  /** qualità scelta in automatico dagli FPS misurati */
  const [autoQ, setAutoQ] = useState<Quality>('good');
  const [stress, setStress] = useState(0);
  /** pannello delle opzioni: chiuso all'inizio dove coprirebbe la scena (telefono, tablet in verticale) */
  const [side, setSide] = useState(() => !isNarrow() && window.innerHeight > 520);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const quality: Quality = opts.quality === 'auto' ? autoQ : opts.quality;
  const qualityRef = useRef(quality);
  qualityRef.current = quality;

  const cam = () => (ctx.current ? (optsRef.current.ortho ? ctx.current.ortho : ctx.current.persp) : null);

  // inizializzazione
  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setErr(t('v3d.noWebgl'));
      return;
    }
    configureRenderer(renderer);
    renderer.setPixelRatio(Math.min(QUALITY[qualityRef.current].pixelRatio, window.devicePixelRatio));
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
    const pipe = new Pipeline(renderer, sc);
    const c = {
      renderer,
      scene: sc,
      pipe,
      persp,
      ortho,
      controls,
      built: null as Built | null,
      raf: 0,
      dirty: true,
      tween: null as NonNullable<typeof ctx.current>['tween'],
      frames: 0,
      force: false,
    };
    ctx.current = c;
    controls.addEventListener('change', () => (c.dirty = true));
    controls.addEventListener('start', () => (c.tween = null));
    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      pipe.setSize(w, h);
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
    const loop = (now: number) => {
      c.raf = requestAnimationFrame(loop);
      const camera = optsRef.current.ortho ? ortho : persp;
      if (c.tween) {
        const k = Math.min(1, (now - c.tween.t0) / c.tween.ms);
        const e = ease(k);
        camera.position.lerpVectors(c.tween.from[0], c.tween.to[0], e);
        controls.target.lerpVectors(c.tween.from[1], c.tween.to[1], e);
        camera.lookAt(controls.target);
        if (k >= 1) c.tween = null;
        c.dirty = true;
      }
      const moved = controls.update();
      if (c.dirty || moved || c.force) {
        c.dirty = false;
        c.frames++;
        if (c.built) declutter(c.built.labels, camera, (el.clientWidth || 1) / (el.clientHeight || 1));
        pipe.render(camera);
      }
    };
    c.raf = requestAnimationFrame(loop);
    // aggancio per test, screenshot e misura degli FPS (nessun effetto sull'uso normale)
    const hook = {
      setCamera(pos: [number, number, number], target: [number, number, number]) {
        c.tween = null;
        const camera = optsRef.current.ortho ? ortho : persp;
        camera.position.set(...pos);
        controls.target.set(...target);
        camera.lookAt(controls.target);
        controls.update();
        c.dirty = true;
      },
      setQuality(q: QualityPick) {
        setOpts((o) => ({ ...o, quality: q, ao: q === 'auto' ? false : QUALITY[q].ao }));
      },
      addStress(n: number) {
        setStress(n);
      },
      stats: () => c.built?.stats,
      quality: () => qualityRef.current,
      /** FPS medi con resa continua e camera in orbita lenta */
      measureFps(
        ms = 5000,
        /** false: misura senza muovere la camera (scelta automatica della qualità) */
        orbit = true,
      ): Promise<{ fps: number; frames: number; ms: number; quality: Quality; stats?: Built['stats'] }> {
        return new Promise((done) => {
          const start = performance.now();
          const f0 = c.frames;
          const camera = optsRef.current.ortho ? ortho : persp;
          const p0 = camera.position.clone();
          c.force = true;
          const spin = () => {
            const el2 = performance.now() - start;
            const a = (el2 / ms) * Math.PI * 0.5;
            if (orbit) {
              const rel = p0.clone().sub(controls.target);
              rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
              camera.position.copy(controls.target).add(rel);
              camera.lookAt(controls.target);
            }
            if (el2 < ms) requestAnimationFrame(spin);
            else {
              c.force = false;
              if (orbit) {
                camera.position.copy(p0);
                camera.lookAt(controls.target);
              }
              c.dirty = true;
              const frames = c.frames - f0;
              done({
                fps: Math.round((frames / el2) * 10000) / 10,
                frames,
                ms: Math.round(el2),
                quality: qualityRef.current,
                stats: c.built?.stats,
              });
            }
          };
          requestAnimationFrame(spin);
        });
      },
    };
    (window as unknown as { __stageio3d?: unknown }).__stageio3d = hook;
    // qualità automatica: 1,5 s di resa continua, poi bozza se sotto i 30 FPS
    let autoTimer = 0;
    if (optsRef.current.quality === 'auto') {
      autoTimer = window.setTimeout(async () => {
        if (!ctx.current || optsRef.current.quality !== 'auto') return;
        const r = await hook.measureFps(1500, false);
        if (ctx.current && optsRef.current.quality === 'auto') setAutoQ(r.fps < 30 ? 'draft' : 'good');
      }, 1200);
    }
    return () => {
      clearTimeout(autoTimer);
      cancelAnimationFrame(c.raf);
      ro.disconnect();
      controls.dispose();
      pipe.dispose();
      if (c.built) disposeTree(c.built.root);
      disposeEnvironment(renderer);
      renderer.dispose();
      renderer.domElement.remove();
      ctx.current = null;
      delete (window as unknown as { __stageio3d?: unknown }).__stageio3d;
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
    // a luci di scena la sala è buia anche col tema chiaro: etichette e materiali seguono
    const theme3d = opts.mood ? 'dark' : st.ui.theme;
    const bo: BuildOptions = {
      theme: theme3d,
      shadows: opts.shadows,
      wireframe: opts.wireframe,
      beams: opts.beams,
      labels: opts.labels,
      lang: st.ui.lang,
      hierarchy: st.ui.hierarchy,
      quality,
      mood: opts.mood,
      crowd: opts.crowd,
      instancing: true,
      musicians: opts.musicians,
    };
    c.built = buildThreeScene(st.project, withStress(scene, stress), bo);
    c.scene.add(c.built.root);
    dressScene(c.scene, c.renderer, theme3d, opts.mood);
    c.renderer.shadowMap.enabled = opts.shadows;
    c.renderer.shadowMap.needsUpdate = true;
    c.renderer.setPixelRatio(Math.min(QUALITY[quality].pixelRatio, window.devicePixelRatio));
    const el = host.current!;
    c.renderer.setSize(el.clientWidth || 1, el.clientHeight || 1);
    c.pipe.setSize(el.clientWidth || 1, el.clientHeight || 1);
    if (firstBuild.current) {
      firstBuild.current = false;
      applyPreset('foh', false);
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
    opts.musicians,
    opts.mood,
    opts.crowd,
    quality,
    stress,
  ]);

  // occlusione ambientale (solo fuori dalla bozza)
  useEffect(() => {
    const c = ctx.current;
    if (!c) return;
    const fine = quality !== 'draft' && !opts.wireframe;
    c.pipe.setAO(opts.ao && fine, cam()!, opts.mood && fine);
    c.dirty = true;
  }, [opts.ao, opts.mood, quality, opts.wireframe, opts.ortho]);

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

  /** porta la camera su un'inquadratura, con transizione morbida */
  function flyTo(pos: THREE.Vector3, target: THREE.Vector3, animate = true) {
    const c = ctx.current;
    if (!c) return;
    const camera = cam()!;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce) {
      c.tween = null;
      camera.position.copy(pos);
      c.controls.target.copy(target);
      camera.lookAt(target);
      c.controls.update();
    } else
      c.tween = {
        from: [camera.position.clone(), c.controls.target.clone()],
        to: [pos.clone(), target.clone()],
        t0: performance.now(),
        ms: 750,
      };
    c.dirty = true;
  }

  function applyPreset(p: string, animate = true) {
    const c = ctx.current;
    if (!c || !c.built) return;
    const pc = presetCamera(scene, c.built, p);
    if (pc.fov && !optsRef.current.ortho) setOpts({ ...optsRef.current, fov: pc.fov });
    else if (!pc.fov && optsRef.current.fov !== 50 && SHOTS.includes(p as never) && !optsRef.current.ortho)
      setOpts({ ...optsRef.current, fov: 50 });
    // finestra stretta (telefono in verticale): la camera arretra finché il palco entra in larghezza
    const cam3 = c.persp;
    if (['foh', 'audience', 'back', 'top'].includes(p) && !optsRef.current.ortho) {
      const fov = ((pc.fov ?? 50) * Math.PI) / 180;
      const hHalf = Math.atan(Math.tan(fov / 2) * cam3.aspect);
      const need = (scene.stage.width / 2 + 1.2) / Math.tan(hHalf) + (p === 'top' ? 0 : scene.stage.depth / 2);
      const dir = pc.pos.clone().sub(pc.target);
      if (dir.length() < need) pc.pos.copy(pc.target).add(dir.setLength(need));
    }
    flyTo(pc.pos, pc.target, animate);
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
    const switching = v.ortho !== opts.ortho;
    setOpts({ ...opts, ortho: v.ortho, fov: v.fov });
    requestAnimationFrame(() => flyTo(new THREE.Vector3(...v.position), new THREE.Vector3(...v.target), !switching));
  }

  function deleteView(id: string) {
    store.commit(t('hist.deleteView'), (_p, s) => {
      s.views = s.views.filter((v) => v.id !== id);
    });
  }

  function snapshot() {
    const c = ctx.current;
    if (!c) return;
    c.pipe.render(cam()!);
    const url = c.renderer.domElement.toDataURL('image/png');
    downloadBlob(`${safeFileName(st.project.meta.title)}-3d.png`, dataUrlToBytes(url), 'image/png');
  }

  async function glb() {
    setBusy(true);
    try {
      const bytes = await exportSceneGlb(st.project, scene, { musicians: opts.musicians });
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

  function pickQuality(q: QualityPick) {
    localStorage.setItem(QKEY, q);
    setOpts({ ...opts, quality: q, ao: q === 'auto' ? false : QUALITY[q].ao });
  }

  // punti di vista: persone in pianta e musicisti generati per gli strumenti
  const performers = [
    ...scene.objects
      .filter((o) => o.person && !o.hidden)
      .map((o) => ({ id: o.id, name: o.person?.name || o.label || o.person?.role || o.type })),
    ...(opts.musicians
      ? performerGroups(scene, st.project)
          .filter((g) => !g.claimedBy)
          .map((g) => ({ id: 'mus:' + g.primary.id, name: g.name || objectName(g.primary, st.ui.lang, st.project) }))
      : []),
  ];

  return (
    <div class="view3d" data-testid="view-3d">
      <div class="view3d-stage" ref={host}>
        {err && <div class="empty-state">{err}</div>}
        <ul class={`view3d-hint${isCoarse() ? ' hidden' : ''}`} aria-label={t('v3d.hintLabel')}>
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
          <IconButton
            icon="bulb"
            label={t('v3d.mood')}
            variant="default"
            pressed={opts.mood}
            onClick={() => {
              localStorage.setItem(SKEY, opts.mood ? '0' : '1');
              setOpts({ ...opts, mood: !opts.mood });
            }}
            testid="toggle-show"
          />
          <IconButton
            icon="sliders"
            label={t(side ? 'v3d.hidePanel' : 'v3d.showPanel')}
            variant="default"
            pressed={side}
            onClick={() => setSide(!side)}
            testid="toggle-3d-panel"
          />
        </div>
        {!side && (
          <div class="view3d-shots" role="group" aria-label={t('v3d.presets')}>
            {[...SHOTS, 'left', 'right'].map((p) => (
              <button class="btn sm" key={p} onClick={() => applyPreset(p)} data-testid={`shot-${p}`}>
                {t(`v3d.p.${p}`)}
              </button>
            ))}
          </div>
        )}
      </div>
      {side && (
        <aside class="view3d-side" aria-label={t('tab.3d')}>
          <div class="panel-head">
            <h2>{t('tab.3d')}</h2>
            <IconButton
              icon="x"
              label={t('v3d.hidePanel')}
              onClick={() => setSide(false)}
              testid="close-3d-panel"
              class="only-narrow"
            />
          </div>
          <div class="section">
            <h3>{t('v3d.presets')}</h3>
            <div class="btn-grid">
              {SHOTS.map((p) => (
                <button class="btn sm" key={p} onClick={() => applyPreset(p)} data-testid={`preset-${p}`}>
                  {t(`v3d.p.${p}`)}
                </button>
              ))}
            </div>
            <div class="seg block mt-2" role="group" aria-label={t('v3d.more')}>
              {MORE.map((p) => (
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
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div class="section">
            <h3>{t('v3d.quality')}</h3>
            <div class="seg block" role="group" aria-label={t('v3d.quality')}>
              {QUALITIES.map((q) => (
                <button
                  class="btn sm"
                  key={q}
                  aria-pressed={opts.quality === q}
                  onClick={() => pickQuality(q)}
                  data-testid={`quality-${q}`}
                >
                  {t(`v3d.q.${q}`)}
                </button>
              ))}
            </div>
            {opts.quality === 'auto' && (
              <p class="hint m-0" data-testid="quality-auto-note">
                {t('v3d.q.autoNote', { q: t(`v3d.q.${autoQ}`) })}
              </p>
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
                  <span class="ml-auto num">{opts.fov}°</span>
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
              {(['mood', 'crowd', 'shadows', 'ao', 'beams', 'labels', 'musicians', 'wireframe'] as const).map((k) => (
                <label class="check" key={k}>
                  <input
                    type="checkbox"
                    checked={opts[k]}
                    disabled={(k === 'ao' && quality === 'draft') || (k === 'crowd' && !opts.mood)}
                    onChange={(e) => {
                      const on = (e.target as HTMLInputElement).checked;
                      if (k === 'musicians') localStorage.setItem(MKEY, on ? '1' : '0');
                      if (k === 'mood') localStorage.setItem(SKEY, on ? '1' : '0');
                      if (k === 'crowd') localStorage.setItem(CKEY, on ? '1' : '0');
                      setOpts({ ...opts, [k]: on });
                    }}
                    data-testid={`opt3d-${k}`}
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
      )}
    </div>
  );
}
