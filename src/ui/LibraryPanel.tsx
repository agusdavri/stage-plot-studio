import { useMemo, useState } from 'preact/hooks';
import { t } from '../i18n';
import { CATEGORIES, customToItem, itemName, LIBRARY_BY_ID, searchLibrary, type LibraryItem } from '../library';
import { glyphPrims } from '../library/glyphs';
import { itemColor, PALETTES, primsToSvg } from '../render/svg';
import { store, useStore } from '../state/store';
import { addLibraryItem } from './commands';
import { IconButton } from './controls';
import { Icon } from './icons';

const iconCache = new Map<string, string>();
export function ItemIcon({ item, size = 28 }: { item: LibraryItem; size?: number }) {
  const theme = store.ui.theme;
  const key = `${item.id}|${theme}|${item.color ?? ''}`;
  let html = iconCache.get(key);
  if (!html) {
    const pal = PALETTES[theme];
    const k = 0.8 / Math.max(item.w, item.d);
    const w = item.w * k;
    const d = item.d * k;
    const color = itemColor(item, pal);
    const prims = glyphPrims(item.glyph, w, d);
    html = `<g stroke="${color}" stroke-width="0.022" stroke-linecap="round" stroke-linejoin="round">${primsToSvg(prims, color, pal.bg, 0.022)}</g>`;
    iconCache.set(key, html);
  }
  return (
    <svg
      viewBox="-0.5 -0.5 1 1"
      width={size}
      height={size}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** elementi più usati: aperti all'avvio, prima delle 25 categorie */
export const SUGGESTED = [
  'drumkit-5',
  'vox-lead',
  'gtr-combo-112',
  'bass-combo',
  'stage-piano',
  'di-active',
  'wedge-12',
  'iem-pack',
];

function LibItem({ item, ro, lang }: { item: LibraryItem; ro: boolean; lang: 'it' | 'en' }) {
  const name = itemName(item, lang);
  return (
    <button
      class="lib-item"
      draggable={!ro}
      disabled={ro}
      data-tip={`${name} · ${item.w} × ${item.d} × ${item.h} m${item.powerW ? ` · ${item.powerW} W` : ''}`}
      aria-label={t('lib.addItem', { name })}
      onDragStart={(e) => {
        e.dataTransfer!.setData('application/x-sps-item', item.id);
        e.dataTransfer!.effectAllowed = 'copy';
      }}
      onClick={() => addLibraryItem(item)}
      data-item={item.id}
    >
      <span class="tile">
        <ItemIcon item={item} size={40} />
      </span>
      <span class="name">{name}</span>
    </button>
  );
}

export function LibraryPanel() {
  const st = useStore();
  const q = st.ui.libraryQuery;
  const lang = st.ui.lang;
  const [open, setOpen] = useState<Set<string>>(new Set(['suggested']));
  const custom = st.project.customItems.map(customToItem);
  const results = useMemo(() => searchLibrary(q, custom), [q, st.project.customItems]);
  const byCat = useMemo(() => {
    const m = new Map<string, LibraryItem[]>();
    if (custom.length)
      m.set(
        'custom',
        results.filter((i) => i.id.startsWith('custom:')),
      );
    for (const c of CATEGORIES)
      m.set(
        c,
        results.filter((i) => i.cat === c && !i.id.startsWith('custom:')),
      );
    return m;
  }, [results]);
  const suggested = useMemo(
    () => SUGGESTED.map((id) => LIBRARY_BY_ID.get(id)).filter((x): x is LibraryItem => !!x),
    [],
  );
  const searching = q.trim().length > 0;
  const ro = st.ui.readOnly;

  const toggle = (c: string) => {
    const n = new Set(open);
    if (n.has(c)) n.delete(c);
    else n.add(c);
    setOpen(n);
  };
  const cat = (id: string, label: string, list: LibraryItem[]) => {
    if (!list.length) return null;
    const isOpen = searching || open.has(id);
    return (
      <div class="lib-cat" key={id}>
        <button onClick={() => toggle(id)} aria-expanded={isOpen} disabled={searching}>
          <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={14} />
          {label}
          <span class="count">{list.length}</span>
        </button>
        {isOpen && (
          <div class="lib-items">
            {list.slice(0, searching ? 80 : 400).map((item) => (
              <LibItem key={item.id} item={item} ro={ro} lang={lang} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside class="left" aria-label={t('lib.title')}>
      <div class="panel-head">
        <h2>{t('lib.title')}</h2>
        <IconButton
          icon="plus"
          label={t('lib.newCustom')}
          disabled={ro}
          onClick={() => st.setUI({ dialog: 'custom-item' })}
          testid="lib-new-custom"
        />
        <IconButton
          icon="x"
          label={t('cmd.hideLibrary')}
          onClick={() => st.setUI({ leftOpen: false })}
          testid="lib-close"
          class="only-narrow"
        />
      </div>
      <div class="lib-search" title={ro ? undefined : t('lib.dragHint')}>
        <Icon name="search" size={14} class="lib-search-ico" />
        <input
          type="search"
          placeholder={t('lib.search')}
          value={q}
          aria-label={t('lib.search')}
          onInput={(e) => st.setUI({ libraryQuery: (e.target as HTMLInputElement).value })}
          data-testid="lib-search"
        />
      </div>
      <div class="panel-scroll">
        {!searching && cat('suggested', t('lib.suggested'), suggested)}
        {[...byCat.entries()].map(([c, list]) => cat(c, t('cat.' + c), list))}
        {!results.length && (
          <div class="empty compact">
            <div class="empty-ico">
              <Icon name="search" size={18} />
            </div>
            <h3>{t('lib.noResults')}</h3>
            <p>{t('lib.noResultsHint')}</p>
            <div class="row">
              <button class="btn sm" onClick={() => st.setUI({ libraryQuery: '' })}>
                {t('lib.clearSearch')}
              </button>
              {!ro && (
                <button class="btn sm" onClick={() => st.setUI({ dialog: 'custom-item' })}>
                  <Icon name="plus" /> {t('lib.newCustom')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
