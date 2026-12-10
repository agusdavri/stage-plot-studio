import { render } from 'preact';
import './styles.css';
import { loadLang, setLang, t } from './i18n';
import { attachProject, writeLinked } from './io/fileLink';
import { decodeShare } from './io/spstudio';
import { loadModels } from './library/loadModels';
import { addVersion, lastProjectId, loadPrefs, loadProject, saveProject, savePrefs } from './state/persist';
import { store } from './state/store';
import { buildExampleProject } from './templates/projects';
import { App } from './ui/App';

interface Prefs {
  theme: 'dark' | 'light';
  lang: 'it' | 'en';
  leftOpen: boolean;
  rightOpen: boolean;
  bottomOpen: boolean;
  bottomHeight: number;
  onboarded: boolean;
  chHidden: string[];
}

const prefs = loadPrefs<Prefs>({
  theme: window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
  lang: 'it',
  leftOpen: true,
  rightOpen: true,
  bottomOpen: true,
  bottomHeight: 220,
  onboarded: false,
  chHidden: [],
});
setLang(prefs.lang);
const narrow = window.innerWidth < 900;
store.ui = {
  ...store.ui,
  theme: prefs.theme,
  lang: prefs.lang,
  leftOpen: prefs.leftOpen && !narrow,
  rightOpen: prefs.rightOpen && !narrow,
  bottomOpen: prefs.bottomOpen && window.innerHeight > 560 && window.innerWidth >= 640,
  bottomHeight: prefs.bottomHeight,
  chHidden: Array.isArray(prefs.chHidden) ? prefs.chHidden.filter((x) => typeof x === 'string') : [],
};

// ---------------------------------------------------------------- salvataggio automatico
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let lastVersionAt = Date.now();
const VERSION_EVERY_MS = 10 * 60 * 1000;
store.onChange = (p) => {
  if (store.ui.readOnly) return;
  void attachProject(p);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    store.setUI({ saving: true });
    const ok = await saveProject(p);
    // file collegato sul disco (se c'è): stessa cadenza del salvataggio nel browser
    await writeLinked(p);
    store.setUI({ saving: false, lastSaved: ok ? new Date().toISOString() : store.ui.lastSaved });
    if (Date.now() - lastVersionAt > VERSION_EVERY_MS) {
      lastVersionAt = Date.now();
      addVersion(p, t('version.auto'));
    }
  }, 700);
};

// preferenze UI persistite
let prevPrefs = '';
store.subscribe(() => {
  const u = store.ui;
  const next: Prefs = {
    theme: u.theme,
    lang: u.lang,
    leftOpen: u.leftOpen,
    rightOpen: u.rightOpen,
    bottomOpen: u.bottomOpen,
    bottomHeight: Math.round(u.bottomHeight),
    onboarded: true,
    chHidden: u.chHidden,
  };
  const s = JSON.stringify(next);
  if (s !== prevPrefs) {
    prevPrefs = s;
    if (prefs.onboarded || u.dialog !== 'welcome') savePrefs(next);
  }
});

async function boot() {
  const hash = location.hash;
  if (hash.startsWith('#view=')) {
    try {
      store.load(decodeShare(hash.slice(6)), true);
      store.toast(t('toast.sharedOpened'), 'info', 5000);
      return;
    } catch (e) {
      store.toast(t('err.share') + ': ' + (e as Error).message, 'error', 8000);
    }
  }
  const id = lastProjectId();
  const p = id ? await loadProject(id) : null;
  if (p) {
    store.load(p);
    return;
  }
  // primo avvio: progetto di esempio dietro al benvenuto
  store.load(buildExampleProject());
  store.setUI({ dialog: 'welcome' });
}

// la lingua salvata e i modelli di marca sono pronti prima del primo disegno
Promise.allSettled([loadLang(prefs.lang), loadModels()]).finally(() => {
  render(<App />, document.getElementById('app')!);
  boot().catch((e) => {
    console.error(e);
    store.toast(t('err.boot'), 'error');
  });
});

// app installabile e utilizzabile offline (solo nel build, non in sviluppo)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) store.toast(t('pwa.updated'), 'info', 8000);
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('service worker', e));
  });
}

// hook di test/debug (nessun dato sensibile: solo lo stato dell'editor)
(window as unknown as { __sps: typeof store }).__sps = store;
