/** Viewer HTML autonomo a file singolo, in sola lettura, con dati del progetto incorporati. */
import { computePower } from '../calc/power';
import { t, fmtNum } from '../i18n';
import type { Lang } from '../library';
import type { Project } from '../model/schema';
import { esc, renderElevationSvg, renderPlanSvg } from '../render/svg';
import { allTables, type Table } from './tables';

function tableHtml(tb: Table): string {
  return `<table><thead><tr>${tb.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${tb.rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(String(c ?? ''))}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

export function buildViewerHtml(project: Project, lang: Lang): string {
  const m = project.meta;
  const sections: string[] = [];
  const nav: string[] = [];
  project.scenes.forEach((scene, si) => {
    const plan = renderPlanSvg(project, scene, { theme: 'light', lang, scale: 50 }).svg;
    const front = renderElevationSvg(project, scene, 'front', { theme: 'light', lang, scale: 50 }).svg;
    const side = renderElevationSvg(project, scene, 'side', { theme: 'light', lang, scale: 50 }).svg;
    const tables = allTables(project, scene, lang);
    const power = computePower(scene.objects, project.rider.voltage, project.rider.powerFactor);
    const id = `s${si}`;
    nav.push(`<a href="#${id}">${esc(scene.name)}</a>`);
    sections.push(`<section id="${id}"><h2>${esc(scene.name)}</h2>
<div class="plot">${plan}</div>
<div class="row"><div class="plot half">${front}</div><div class="plot half">${side}</div></div>
${tables.map((tb) => `<h3>${esc(tb.title)}</h3>${tableHtml(tb)}`).join('\n')}
<h3>${esc(t('rider.powerTitle'))}</h3><p class="mono">${fmtNum(power.kW, 2)} kW · ${fmtNum(power.ampsSingle, 1)} A @ ${project.rider.voltage} V · L1 ${fmtNum(power.phaseAmps.L1, 1)} A · L2 ${fmtNum(power.phaseAmps.L2, 1)} A · L3 ${fmtNum(power.phaseAmps.L3, 1)} A</p>
${scene.notes ? `<p>${esc(scene.notes)}</p>` : ''}
</section>`);
  });
  const r = project.rider;
  const riderRows = (
    [
      ['rider.pa', r.pa],
      ['rider.foh', r.foh],
      ['rider.monitors', r.monitors],
      ['rider.lights', r.lights],
      ['rider.video', r.video],
      ['rider.backline', r.backline],
      ['rider.power', r.power],
      ['rider.crew', r.crew],
      ['rider.hospitality', r.hospitality],
      ['rider.safety', r.safety],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([k, v]) => `<dt>${esc(t(k))}</dt><dd>${esc(v).replace(/\n/g, '<br>')}</dd>`)
    .join('');
  const sched = m.schedule;
  const json = JSON.stringify(project).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(m.title || 'Stage Plot Studio')}</title>
<meta name="generator" content="Stage Plot Studio">
<style>
:root{--fg:#111827;--mut:#6b7280;--line:#e5e7eb;--acc:#d97706}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--fg);background:#fff}
header{padding:20px 24px;border-bottom:3px solid var(--acc)}h1{margin:0 0 4px;font-size:22px}
.meta{color:var(--mut);display:flex;flex-wrap:wrap;gap:6px 18px}
nav{position:sticky;top:0;background:#fff;border-bottom:1px solid var(--line);padding:8px 24px;display:flex;gap:16px;z-index:2;flex-wrap:wrap}
nav a{color:var(--fg);text-decoration:none;font-weight:600}nav a:hover{color:var(--acc)}
main{padding:0 24px 40px;max-width:1400px}section{padding-top:16px}
h2{font-size:18px;border-bottom:1px solid var(--line);padding-bottom:4px}h3{font-size:14px;margin:22px 0 6px;text-transform:uppercase;letter-spacing:.05em;color:var(--mut)}
.plot svg{width:100%;height:auto;border:1px solid var(--line);border-radius:6px}.row{display:flex;gap:12px;flex-wrap:wrap}.half{flex:1 1 420px}
table{border-collapse:collapse;width:100%;font-size:12.5px}th,td{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top}th{background:#f9fafb;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--mut)}
dl{display:grid;grid-template-columns:180px 1fr;gap:6px 16px}dt{font-weight:600}dd{margin:0}
.mono{font-family:ui-monospace,Menlo,Consolas,monospace}.foot{color:var(--mut);font-size:12px;padding:20px 24px;border-top:1px solid var(--line)}
@media print{nav{display:none}section{page-break-before:always}.plot svg{border:0}}
</style></head><body>
<header><h1>${esc(m.title)}</h1>
<div class="meta">${[m.artist, m.event, m.date, [m.venue, m.city].filter(Boolean).join(', '), m.organizer]
    .filter(Boolean)
    .map((x) => `<span>${esc(x)}</span>`)
    .join('')}<span>${esc(t('meta.docVersion'))} ${esc(m.docVersion)}</span></div>
<div class="meta mono" style="margin-top:6px">${(
    [
      ['meta.getIn', sched.getIn],
      ['meta.soundcheck', sched.soundcheck],
      ['meta.doors', sched.doors],
      ['meta.show', sched.show],
      ['meta.curfew', sched.curfew],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([k, v]) => `<span>${esc(t(k))} ${esc(v)}</span>`)
    .join('')}</div></header>
<nav>${nav.join('')}<a href="#rider">${esc(t('tab.rider'))}</a><a href="#contacts">${esc(t('meta.contacts'))}</a><a href="#" onclick="window.print();return false">${esc(t('exp.print'))}</a></nav>
<main>${sections.join('\n')}
<section id="rider"><h2>${esc(t('tab.rider'))}</h2><dl>${riderRows}</dl></section>
<section id="contacts"><h2>${esc(t('meta.contacts'))}</h2>${tableHtml({ id: 'c', title: '', headers: [t('meta.role'), t('meta.name'), t('meta.phone'), 'Email'], rows: m.contacts.map((c) => [c.role, c.name, c.phone, c.email]) })}
${m.revisions.length ? `<h3>${esc(t('meta.revisions'))}</h3>${tableHtml({ id: 'r', title: '', headers: [t('meta.version'), t('meta.date'), t('meta.author'), t('meta.note')], rows: m.revisions.map((x) => [x.version, x.date, x.author, x.note]) })}` : ''}
</section></main>
<div class="foot">${esc(t('exp.htmlFooter'))}</div>
<script type="application/json" id="spstudio-data">${json}</script>
</body></html>`;
}
