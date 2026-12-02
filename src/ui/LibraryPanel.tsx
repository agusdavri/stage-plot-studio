import { useMemo, useState } from 'preact/hooks';
import { t } from '../i18n';
import { CATEGORIES, customToItem, itemName, searchLibrary, type LibraryItem } from '../library';
import { glyphPrims } from '../library/glyphs';
import { hexWithAlpha, PALETTES, primsToSvg } from '../render/svg';
import { store, useStore } from '../state/store';
import { addLibraryItem } from './commands';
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
    const color = item.color ?? pal.layers[item.layer];
    const prims = glyphPrims(item.glyph, w, d);
    html = `<g stroke="${color}" stroke-width="0.035" stroke-linecap="round" stroke-linejoin="round">${primsToSvg(prims, color, hexWithAlpha(color, 0.16), pal.bg, 0.035)}</g>`;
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

export function LibraryPanel() {
  const st = useStore();
  const q = st.ui.libraryQuery;
  const lang = st.ui.lang;
  const [open, setOpen] = useState<Set<string>>(new Set(['people', 'voices']));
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
  const searching = q.trim().length > 0;
  const ro = st.ui.readOnly;

  const toggle = (c: string) => {
    const n = new Set(open);
    if (n.has(c)) n.delete(c);
    else n.add(c);
    setOpen(n);
  };

  return (
    <aside class="left" aria-label={t('lib.title')} data-tour="library">
      <div class="lib-search">
        <input
          type="search"
          placeholder={t('lib.search')}
          value={q}
          aria-label={t('lib.search')}
          onInput={(e) => st.setUI({ libraryQuery: (e.target as HTMLInputElement).value })}
          data-testid="lib-search"
        />
        <button
          class="btn icon"
          title={t('lib.newCustom')}
          aria-label={t('lib.newCustom')}
          disabled={ro}
          onClick={() => st.setUI({ dialog: 'custom-item' })}
        >
          <Icon name="plus" />
        </button>
      </div>
      <div class="panel-scroll">
        <div class="muted small" style="padding:6px 10px">
          {t('lib.count', { n: results.length })} · {t('lib.dragHint')}
        </div>
        {[...byCat.entries()].map(([cat, list]) => {
          if (!list.length) return null;
          const isOpen = searching || open.has(cat);
          return (
            <div class="lib-cat" key={cat}>
              <button onClick={() => toggle(cat)} aria-expanded={isOpen}>
                <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={12} />
                {t('cat.' + cat)}
                <span class="muted" style="margin-left:auto;font-weight:400">
                  {list.length}
                </span>
              </button>
              {isOpen && (
                <div class="lib-items">
                  {list.slice(0, searching ? 80 : 400).map((item) => (
                    <button
                      key={item.id}
                      class="lib-item"
                      draggable={!ro}
                      disabled={ro}
                      title={`${itemName(item, lang)} — ${item.w}×${item.d}×${item.h} m${item.powerW ? ` · ${item.powerW} W` : ''}`}
                      onDragStart={(e) => {
                        e.dataTransfer!.setData('application/x-sps-item', item.id);
                        e.dataTransfer!.effectAllowed = 'copy';
                      }}
                      onClick={() => addLibraryItem(item)}
                      data-item={item.id}
                    >
                      <ItemIcon item={item} />
                      <span class="name">{itemName(item, lang)}</span>
                      <span class="dim">
                        {item.w}×{item.d}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {!results.length && (
          <p class="muted" style="padding:10px">
            {t('lib.noResults')}
          </p>
        )}
      </div>
    </aside>
  );
}
