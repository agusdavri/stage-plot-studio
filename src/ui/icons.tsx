import type { JSX } from 'preact';

/**
 * Icone dell'interfaccia — un solo standard:
 * - griglia 24×24, area utile 20×20 (coordinate tra 2 e 22), forme principali ~16–18 px;
 * - solo tratto (fill none), spessore 1.75 uniforme, terminazioni e raccordi tondi;
 * - un punto è un segmento di lunghezza 0.01 (con terminazione tonda diventa un pallino);
 * - stessa densità ottica: al massimo ~4 tratti principali per icona.
 * I simboli tecnici della pianta sono altrove (src/library/glyphs.ts).
 */
const C = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const P: Record<string, string> = {
  // cronologia
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  redo: 'm15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',
  history: `M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5M12 7v5l3 2`,

  // strumenti della pianta
  select: 'M5 3.5 18.5 10l-5.8 1.9L10.5 18z',
  hand: 'M8 12.5V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v5m0-2.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.5a6 6 0 0 1-5-2.7L3.6 15a1.6 1.6 0 0 1 2.6-1.9L8 15',
  ruler: 'M3 16.5 16.5 3 21 7.5 7.5 21zM7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2',
  text: 'M5 6V4h14v2M12 4v16M9 20h6',
  arrow: 'M5 19 19 5M10 5h9v9',
  dim: 'M3 7v10M21 7v10M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3',
  cable: 'M4 19c5 0 4-14 8-14s3 14 8 14M4 19h.01M20 19h.01',
  callout: 'M4 4h16v11H10l-5 4v-4H4z',

  linecheck: 'M3 6l2 2 3-4M3 13l2 2 3-4M12 6h9M12 13h9M4 20h.01M12 20h9',

  // vista
  bulb: 'M9 18h6M10 21.5h4M9 15c0-2-3-3.2-3-7a6 6 0 0 1 12 0c0 3.8-3 5-3 7z',
  zoomIn: `${C(10.5, 10.5, 7)}M21 21l-5.5-5.5M10.5 7.5v6M7.5 10.5h6`,
  zoomOut: `${C(10.5, 10.5, 7)}M21 21l-5.5-5.5M7.5 10.5h6`,
  fit: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z',
  maximize: 'M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5',
  grid: 'M4 4h16v16H4zM4 9.33h16M4 14.67h16M9.33 4v16M14.67 4v16',
  magnet: 'M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3zM6 7h4M14 7h4',
  guides: 'M12 2v4M12 18v4M2 12h4M18 12h4M7 7h10v10H7z',
  layers: 'M12 3 2 8l10 5 10-5zM2 12.5l10 5 10-5M2 17l10 5 10-5',
  plan: 'M3 3h18v18H3zM3 15h18M7 7h4v4H7zM14 8h3',
  front: 'M2 21h20M4 21V9h16v12M8 21v-5h8v5M4 9l2-4h12l2 4',
  side: 'M2 21h20M4 21v-9l8-5 8 5v9',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  camera: `M3 7h4l2-3h6l2 3h4v13H3z${C(12, 13, 3.5)}`,
  eye: `M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z${C(12, 12, 3)}`,
  eyeOff:
    'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  panelLeft: 'M3 4h18v16H3zM9 4v16',
  panelRight: 'M3 4h18v16H3zM15 4v16',
  panelBottom: 'M3 4h18v16H3zM3 14h18',

  // modifica
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  unlock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.6-1.8M12 15v2',
  trash: 'M4 6h16M10 11v6M14 11v6M6 6l1 15h10l1-15M9 6V3h6v3',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  group: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  alignLeft: 'M4 3v18M8 6h11v4H8zM8 14h7v4H8z',
  alignCenterH: 'M12 3v18M5 6h14v4H5zM8 14h8v4H8z',
  alignRight: 'M20 3v18M5 6h11v4H5zM9 14h7v4H9z',
  alignTop: 'M3 4h18M6 8h4v11H6zM14 8h4v7h-4z',
  alignCenterV: 'M3 12h18M6 5h4v14H6zM14 8h4v8h-4z',
  alignBottom: 'M3 20h18M6 5h4v11H6zM14 9h4v7h-4z',
  distH: 'M4 3v18M20 3v18M9 7h6v10H9z',
  distV: 'M3 4h18M3 20h18M7 9h10v6H7z',
  rotate: 'M20 12a8 8 0 1 1-2.3-5.7M20 3v6h-6',
  flip: 'M12 2v20M4 7l5 5-5 5zM20 7l-5 5 5 5z',
  wand: 'M15 4V2M15 10V8M11 6h2M17 6h2M3 21 14 10M18.5 13.5l1 1M12.5 2.5l1 1',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M4 12.5l5 5L20 6.5',
  search: `${C(10.5, 10.5, 7)}M21 21l-5.5-5.5`,
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',

  // file e documenti
  file: 'M6 2h9l5 5v15H6zM14 2v6h6',
  fileText: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6',
  filePlus: 'M6 2h9l5 5v15H6zM14 2v6h6M12 11v7M8.5 14.5h7',
  folder: 'M3 5h6l2 2h10v13H3z',
  save: 'M4 3h13l4 4v14H4zM8 3v5h8V3M8 21v-7h8v7',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  upload: 'M12 15V3M7 8l5-5 5 5M4 21h16',
  share: `${C(18, 5, 3)}${C(6, 12, 3)}${C(18, 19, 3)}M8.6 13.5l6.8 4M15.4 6.5l-6.8 4`,
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  external: 'M14 3h7v7M21 3l-9 9M18 14v7H3V6h7',
  print: 'M6 9V2h12v7M6 18H3v-9h18v9h-3M7 14h10v8H7z',
  image: `M3 4h18v16H3z${C(8.5, 9.5, 1.5)}M21 16l-5-5L6 20`,
  pdf: 'M6 2h9l5 5v15H6zM14 2v6h6M9 12v6M9 12h2a1.5 1.5 0 0 1 0 3H9',
  table: 'M3 4h18v16H3zM3 9h18M3 14.5h18M9 9v11',
  package: 'M12 2 3 6.5v11L12 22l9-4.5v-11zM3 6.5 12 11l9-4.5M12 11v11M7.5 4.3l9 4.5',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16',

  // pagine
  channels: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  columns: 'M3 4h18v16H3zM9 4v16M15 4v16',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  patch: `${C(6, 6, 2.5)}${C(18, 18, 2.5)}${C(18, 6, 2.5)}M6 8.5V13a5 5 0 0 0 5 5h4.5M15.5 6H11`,
  monitor: 'M3 19h18L18 7H6zM9 7V5h6v2M12 13h.01M9.5 13a2.5 2.5 0 0 0 5 0',
  project: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5',
  rider: 'M8 4H5v18h14V4h-3M8 2h8v4H8zM8.5 12.5l2 2 4.5-4.5M9 18h6',
  calc: 'M5 2h14v20H5zM8 6h8v3H8zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01',
  checks: 'M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5zM8.5 12l2.5 2.5 4.5-5',

  // elementi (stati vuoti e suggerimenti)
  stage: 'M2 18h20M4 18V9h16v9M2 22h20M8 9V6h8v3',
  mic: `${C(12, 7, 4)}M12 11v4M8 21h8M12 15v6M6 9a6 6 0 0 0 12 0`,
  drum: 'M4 8v8c0 2.2 3.6 4 8 4s8-1.8 8-4V8M4 8c0 2.2 3.6 4 8 4s8-1.8 8-4-3.6-4-8-4-8 1.8-8 4zM14 3l6-1M10 3 4 2',
  speaker: `M5 2h14v20H5z${C(12, 15, 3.5)}M12 7h.01`,
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  users: `${C(9, 7, 3.5)}M2 21v-1a6 6 0 0 1 12 0v1M16 3.5a3.5 3.5 0 0 1 0 7M18 14.5a6 6 0 0 1 4 5.5v1`,
  clock: `${C(12, 12, 10)}M12 6v6l4 2`,

  // stato e informazioni
  alert: 'M12 3 2 20h20zM12 10v4M12 17h.01',
  error: `${C(12, 12, 10)}M12 7v6M12 16.5h.01`,
  info: `${C(12, 12, 10)}M12 11v6M12 7.5h.01`,
  help: `${C(12, 12, 10)}M9.2 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01`,
  lightbulb: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18',

  // interfaccia
  sun: `${C(12, 12, 4)}M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4`,
  moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z',
  command: 'M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z',
  keyboard: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  menu: 'M4 6h16M4 12h16M4 18h16',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  settings: `${C(12, 12, 3)}M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1`,
  sliders: `M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1${C(15, 6, 2)}${C(9, 12, 2)}${C(17, 18, 2)}`,
  globe: `${C(12, 12, 10)}M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20`,
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M6 15l6-6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  chevronLeft: 'M15 6l-6 6 6 6',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  play: 'M7 4v16l13-8z',
  presentation: 'M2 3h20M4 3v11h16V3M12 14v4M8 22l4-4 4 4',
};

/** nomi delle icone disponibili (usati dai test) */
export const ICON_NAMES = Object.keys(P);

export function Icon({
  name,
  size = 16,
  ...rest
}: { name: keyof typeof P | string; size?: number } & JSX.SVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d={P[name] ?? P.dots} />
    </svg>
  );
}

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--bg-3)" />
      <rect x="6" y="9" width="20" height="12" rx="1" fill="none" stroke="var(--accent)" stroke-width="2" />
      <circle cx="12" cy="15" r="2" fill="var(--accent)" />
      <circle cx="20" cy="15" r="2" fill="var(--accent)" />
      <path d="M6 25h20" stroke="var(--fg-2)" stroke-width="2" />
    </svg>
  );
}
