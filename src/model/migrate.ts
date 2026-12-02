import { FORMAT_ID, LAYER_IDS, ProjectSchema, SCHEMA_VERSION, type Project } from './schema';

export class ProjectFormatError extends Error {
  constructor(
    message: string,
    public readonly details: string[] = [],
  ) {
    super(message);
    this.name = 'ProjectFormatError';
  }
}

type Migration = (raw: any) => any;

/**
 * Migrazioni: chiave = versione di partenza. Ogni funzione porta alla versione successiva.
 * v0: formato preliminare (campo "version", oggetti in "items", nessun livello per scena).
 */
const MIGRATIONS: Record<number, Migration> = {
  0: (raw) => {
    const scenes = (raw.scenes ?? []).map((s: any) => ({
      ...s,
      objects: s.objects ?? s.items ?? [],
      layers: s.layers ?? LAYER_IDS.map((id) => ({ id, visible: true, locked: false })),
    }));
    for (const s of scenes) delete s.items;
    const out = { ...raw, scenes, format: FORMAT_ID, schemaVersion: 1 };
    delete out.version;
    return out;
  },
};

export function detectVersion(raw: any): number {
  if (typeof raw?.schemaVersion === 'number') return raw.schemaVersion;
  if (typeof raw?.version === 'number') return 0;
  return 0;
}

export function migrate(raw: any): any {
  if (!raw || typeof raw !== 'object') throw new ProjectFormatError('Il file non contiene un progetto valido.');
  let v = detectVersion(raw);
  if (v > SCHEMA_VERSION)
    throw new ProjectFormatError(
      `Il file è stato creato con una versione più recente del formato (v${v}). Aggiorna l'applicazione.`,
    );
  let cur = raw;
  while (v < SCHEMA_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new ProjectFormatError(`Nessuna migrazione disponibile dalla versione ${v}.`);
    cur = m(cur);
    v++;
  }
  return cur;
}

/** Valida e normalizza (applica i default) un oggetto progetto qualsiasi. */
export function parseProject(raw: unknown): Project {
  const migrated = migrate(raw);
  const res = ProjectSchema.safeParse(migrated);
  if (!res.success) {
    const details = res.error.issues.slice(0, 12).map((i) => `${i.path.join('.') || '(radice)'}: ${i.message}`);
    throw new ProjectFormatError('Il progetto non rispetta lo schema.', details);
  }
  const p = res.data;
  if (!p.scenes.some((s) => s.id === p.activeSceneId)) p.activeSceneId = p.scenes[0].id;
  return p;
}
