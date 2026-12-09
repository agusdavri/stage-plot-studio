let pending: Promise<void> | undefined;

/**
 * Carica a richiesta i modelli di marca (catalogo + simboli). L'app lo attende
 * prima del primo disegno insieme al dizionario, quindi i progetti che li usano
 * si aprono già completi.
 */
export function loadModels(): Promise<void> {
  pending ??= import('./modelsChunk').then((m) => m.install());
  return pending;
}
