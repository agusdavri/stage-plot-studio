import { runChecks, type Issue } from '../calc/checks';
import { store } from '../state/store';

let cache: { version: number; sceneId: string; issues: Issue[] } | null = null;

/**
 * Controlli della scena attiva, ricalcolati una sola volta per versione dello store.
 * Durante un trascinamento si riusa l'ultimo risultato (la posizione non cambia i controlli).
 */
export function currentIssues(): Issue[] {
  const sceneId = store.scene.id;
  if (cache && cache.sceneId === sceneId && (cache.version === store.version || store.inGesture)) return cache.issues;
  const issues = runChecks(store.project, store.scene);
  cache = { version: store.version, sceneId, issues };
  return issues;
}
