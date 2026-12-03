import { t } from '../i18n';
import { pickFile, readFileBytes } from '../io/download';
import type { Meta, Project, Scene } from '../model/schema';
import { SceneKindSchema } from '../model/schema';
import { store, useStore } from '../state/store';
import { addScene, deleteScene, duplicateScene, switchScene } from './commands';
import { Field, PageHead, TextInput } from './controls';
import { Icon } from './icons';

function upMeta(fn: (m: Meta, p: Project) => void) {
  store.commit(t('hist.editProject'), (p) => fn(p.meta, p));
}

function upScene(id: string, fn: (s: Scene) => void) {
  store.commit(t('hist.editScene'), (p) => {
    const s = p.scenes.find((x) => x.id === id);
    if (s) fn(s);
  });
}

const MAX_LOGO = 400 * 1024;

async function uploadLogo() {
  const f = await pickFile('image/png,image/jpeg,image/webp,image/svg+xml');
  if (!f) return;
  if (f.size > MAX_LOGO) {
    store.toast(t('err.logoTooBig', { kb: Math.round(MAX_LOGO / 1024) }), 'error');
    return;
  }
  const bytes = await readFileBytes(f);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  let url = `data:${f.type || 'image/png'};base64,${btoa(bin)}`;
  // gli SVG vengono rasterizzati in PNG (compatibilità PDF)
  if (f.type === 'image/svg+xml') {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.min(1200, img.naturalWidth || 600);
    c.height = Math.round((c.width * (img.naturalHeight || 200)) / (img.naturalWidth || 600));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    url = c.toDataURL('image/png');
  }
  upMeta((m) => (m.logo = url));
}

const SECTIONS: [string, string][] = [
  ['meta.general', 'general'],
  ['meta.scheduleTitle', 'schedule'],
  ['meta.contacts', 'contacts'],
  ['meta.revisions', 'revisions'],
  ['meta.scenes', 'scenes'],
  ['meta.logo', 'logo'],
  ['meta.notes', 'notes'],
];
const jump = (id: string) => {
  const el = document.getElementById(`sec-${id}`);
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el?.querySelector<HTMLElement>('input,select,textarea,button')?.focus({ preventScroll: true });
};

export function ProjectPage() {
  const st = useStore();
  const p = st.project;
  const m = p.meta;
  const ro = st.ui.readOnly;
  const text = (key: keyof Meta, label: string) => (
    <Field label={label}>
      <TextInput
        value={String(m[key] ?? '')}
        disabled={ro}
        onCommit={(v) => upMeta((x) => ((x as Record<string, unknown>)[key] = v))}
        testid={`meta-${key}`}
      />
    </Field>
  );
  const sched = (key: keyof Meta['schedule'], label: string) => (
    <Field label={label}>
      <input
        type="time"
        value={m.schedule[key]}
        disabled={ro}
        onChange={(e) => upMeta((x) => (x.schedule[key] = (e.target as HTMLInputElement).value))}
      />
    </Field>
  );
  return (
    <div class="page page-narrow" data-testid="page-project">
      <PageHead title={t('tab.project')} desc={t('meta.intro')} />
      <nav class="toc" aria-label={t('meta.toc')}>
        {SECTIONS.map(([k, id]) => (
          <a key={id} href={`#sec-${id}`} onClick={(e) => (e.preventDefault(), jump(id))}>
            {t(k)}
          </a>
        ))}
      </nav>
      <section class="card form-card" id="sec-general" aria-labelledby="h-general">
        <h2 id="h-general">{t('meta.general')}</h2>
        <div class="grid2">
          {text('title', t('meta.title'))}
          {text('artist', t('meta.artist'))}
          {text('event', t('meta.event'))}
          <Field label={t('meta.date')}>
            <input
              type="date"
              value={m.date}
              disabled={ro}
              onChange={(e) => upMeta((x) => (x.date = (e.target as HTMLInputElement).value))}
            />
          </Field>
          {text('venue', t('meta.venue'))}
          {text('city', t('meta.city'))}
          {text('organizer', t('meta.organizer'))}
          {text('docVersion', t('meta.docVersion'))}
        </div>
      </section>
      <section class="card form-card" id="sec-schedule" aria-labelledby="h-schedule">
        <h2 id="h-schedule">{t('meta.scheduleTitle')}</h2>
        <div class="grid3">
          {sched('getIn', t('meta.getIn'))}
          {sched('soundcheck', t('meta.soundcheck'))}
          {sched('doors', t('meta.doors'))}
          {sched('show', t('meta.show'))}
          {sched('curfew', t('meta.curfew'))}
          {sched('getOut', t('meta.getOut'))}
        </div>
      </section>
      <section class="card form-card" id="sec-logo" aria-labelledby="h-logo">
        <h2 id="h-logo">{t('meta.logo')}</h2>
        <div class="row">
          {m.logo ? (
            <img
              src={m.logo}
              alt={t('meta.logo')}
              class="logo-preview"
            />
          ) : (
            <span class="hint mt-0">{t('meta.noLogo')}</span>
          )}
          <button class="btn" disabled={ro} onClick={uploadLogo}>
            <Icon name="upload" /> {t('meta.uploadLogo')}
          </button>
          {m.logo && (
            <button class="btn ghost danger" disabled={ro} onClick={() => upMeta((x) => delete x.logo)}>
              <Icon name="trash" /> {t('common.remove')}
            </button>
          )}
        </div>
      </section>
      <section class="card form-card" id="sec-contacts" aria-labelledby="h-contacts">
        <h2 id="h-contacts">{t('meta.contacts')}</h2>
        {m.contacts.length === 0 && <p class="hint mt-0">{t('meta.noContacts')}</p>}
        <div class={m.contacts.length ? 'table-wrap' : 'hidden'}>
          <table class="data">
            <thead>
              <tr>
                <th>{t('meta.role')}</th>
                <th>{t('meta.name')}</th>
                <th>{t('meta.phone')}</th>
                <th>Email</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {m.contacts.map((c, i) => (
                <tr key={i}>
                  {(['role', 'name', 'phone', 'email'] as const).map((k) => (
                    <td key={k}>
                      <TextInput
                        value={c[k]}
                        disabled={ro}
                        ariaLabel={k}
                        onCommit={(v) => upMeta((x) => (x.contacts[i][k] = v))}
                      />
                    </td>
                  ))}
                  <td>
                    <button
                      class="btn sm icon ghost danger"
                      disabled={ro}
                      aria-label={t('cmd.delete')}
                      data-tip={t('cmd.delete')}
                      onClick={() => upMeta((x) => x.contacts.splice(i, 1))}
                    >
                      <Icon name="trash" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          class="btn sm mt-2"
          disabled={ro}
          onClick={() => upMeta((x) => x.contacts.push({ role: '', name: '', phone: '', email: '' }))}
        >
          <Icon name="plus" /> {t('meta.addContact')}
        </button>
      </section>
      <section class="card form-card" id="sec-revisions" aria-labelledby="h-revisions">
        <h2 id="h-revisions">{t('meta.revisions')}</h2>
        <div class="table-wrap">
          <table class="data">
            <thead>
              <tr>
                <th>{t('meta.version')}</th>
                <th>{t('meta.date')}</th>
                <th>{t('meta.author')}</th>
                <th>{t('meta.note')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {m.revisions.map((r, i) => (
                <tr key={i}>
                  {(['version', 'date', 'author', 'note'] as const).map((k) => (
                    <td key={k}>
                      <TextInput
                        value={r[k]}
                        disabled={ro}
                        ariaLabel={k}
                        onCommit={(v) => upMeta((x) => (x.revisions[i][k] = v))}
                      />
                    </td>
                  ))}
                  <td>
                    <button
                      class="btn sm icon ghost danger"
                      disabled={ro}
                      aria-label={t('cmd.delete')}
                      data-tip={t('cmd.delete')}
                      onClick={() => upMeta((x) => x.revisions.splice(i, 1))}
                    >
                      <Icon name="trash" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          class="btn sm mt-2"
          disabled={ro}
          onClick={() =>
            upMeta((x) => {
              const last = x.revisions[x.revisions.length - 1]?.version ?? x.docVersion;
              const n = parseFloat(last);
              const next = Number.isFinite(n) ? (Math.round((n + 0.1) * 10) / 10).toFixed(1) : '1.0';
              x.revisions.push({ version: next, date: new Date().toISOString().slice(0, 10), author: '', note: '' });
              x.docVersion = next;
            })
          }
        >
          <Icon name="plus" /> {t('meta.addRevision')}
        </button>
      </section>
      <section class="card form-card" id="sec-scenes" aria-labelledby="h-scenes">
        <h2 id="h-scenes">{t('meta.scenes')}</h2>
        <p class="page-desc mb-3">{t('meta.scenesHint')}</p>
        {p.scenes.map((s) => (
          <div class="scene-row" key={s.id}>
            <div class="row">
              <TextInput
                value={s.name}
                disabled={ro}
                ariaLabel={t('col.name')}
                onCommit={(v) => upScene(s.id, (x) => (x.name = v))}
              />
              <select
                value={s.kind}
                disabled={ro}
                aria-label={t('col.kind')}
                onChange={(e) =>
                  upScene(s.id, (x) => (x.kind = (e.target as HTMLSelectElement).value as Scene['kind']))
                }
              >
                {SceneKindSchema.options.map((k) => (
                  <option key={k} value={k}>
                    {t(`sceneKind.${k}`)}
                  </option>
                ))}
              </select>
              <span class="muted small">{t('meta.sceneStats', { obj: s.objects.length, ch: s.channels.length })}</span>
              <span class="spacer" />
              {s.id === p.activeSceneId ? (
                <span class="badge accent">{t('meta.active')}</span>
              ) : (
                <button class="btn sm" onClick={() => switchScene(s.id)}>
                  {t('meta.open')}
                </button>
              )}
              <button
                class="btn sm icon ghost"
                disabled={ro}
                data-tip={t('cmd.duplicate')}
                aria-label={t('cmd.duplicate')}
                onClick={() => duplicateScene(s.id)}
              >
                <Icon name="copy" />
              </button>
              <button
                class="btn sm icon ghost danger"
                disabled={ro || p.scenes.length < 2}
                data-tip={t('cmd.delete')}
                aria-label={t('cmd.delete')}
                onClick={() => confirm(t('meta.confirmDeleteScene', { name: s.name })) && deleteScene(s.id)}
              >
                <Icon name="trash" />
              </button>
            </div>
            <div class="mt-2">
              <TextInput
                value={s.notes}
                multiline
                disabled={ro}
                placeholder={t('meta.sceneNotes')}
                ariaLabel={t('meta.sceneNotes')}
                onCommit={(v) => upScene(s.id, (x) => (x.notes = v))}
              />
            </div>
          </div>
        ))}
        <button class="btn" disabled={ro} onClick={addScene}>
          <Icon name="plus" /> {t('meta.addScene')}
        </button>
      </section>
      <section class="card form-card" id="sec-notes" aria-labelledby="h-notes">
        <h2 id="h-notes">{t('meta.notes')}</h2>
        <TextInput
          value={m.notes}
          multiline
          disabled={ro}
          ariaLabel={t('meta.notes')}
          onCommit={(v) => upMeta((x) => (x.notes = v))}
        />
      </section>
    </div>
  );
}
