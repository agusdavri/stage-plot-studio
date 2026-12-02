import { gunzipSync, gzipSync, strFromU8, strToU8, deflateSync, inflateSync } from 'fflate';
import { parseProject, ProjectFormatError } from '../model/migrate';
import type { Project } from '../model/schema';
import { projectToXml, xmlToProject } from './xml';
import { extractProjectFromHtml } from './htmlExtract';

export const EXT = '.spstudio';
export const MIME = 'application/x-spstudio';

/** JSON leggibile (indentato) */
export function toJson(p: Project, pretty = true): string {
  return JSON.stringify(p, null, pretty ? 2 : undefined);
}

/** File .spstudio: JSON minificato compresso gzip (livello 9). */
export function encodeSpstudio(p: Project): Uint8Array {
  return gzipSync(strToU8(JSON.stringify(p)), { level: 9, mtime: 0 });
}

export function toXml(p: Project): string {
  return projectToXml(p);
}

/** Riconosce automaticamente: gzip (.spstudio), JSON, XML. */
export function decodeAny(bytes: Uint8Array): Project {
  let text: string;
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    try {
      text = strFromU8(gunzipSync(bytes));
    } catch {
      throw new ProjectFormatError('File .spstudio danneggiato (decompressione non riuscita).');
    }
  } else {
    text = strFromU8(bytes);
  }
  return decodeText(text);
}

export function decodeText(text: string): Project {
  const s = text.replace(/^\uFEFF/, '').trimStart();
  let raw: unknown;
  if (/^<!doctype html|^<html/i.test(s)) {
    raw = extractProjectFromHtml(s);
    if (!raw) throw new ProjectFormatError('Il file HTML non contiene un progetto Stage Plot Studio.');
  } else if (s.startsWith('<')) {
    try {
      raw = xmlToProject(s);
    } catch (e) {
      throw new ProjectFormatError((e as Error).message);
    }
  } else {
    try {
      raw = JSON.parse(s);
    } catch {
      throw new ProjectFormatError('Il file non è un JSON valido.');
    }
  }
  return parseProject(raw);
}

// ---------- link condivisibile ----------

function b64urlEncode(u8: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}

/** Limite prudente per gli URL (molti client accettano molto di più, ma alcuni servizi di messaggistica tagliano). */
export const SHARE_URL_SOFT_LIMIT = 8000;
export const SHARE_URL_HARD_LIMIT = 60000;

export function encodeShare(p: Project): string {
  // il logo può essere pesante: escluso dal link
  const copy: Project = { ...p, meta: { ...p.meta, logo: undefined } };
  return b64urlEncode(deflateSync(strToU8(JSON.stringify(copy)), { level: 9 }));
}

export function decodeShare(hash: string): Project {
  try {
    return parseProject(JSON.parse(strFromU8(inflateSync(b64urlDecode(hash)))));
  } catch (e) {
    if (e instanceof ProjectFormatError) throw e;
    throw new ProjectFormatError('Link di condivisione non valido o troncato.');
  }
}
