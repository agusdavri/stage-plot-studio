// Controllo del contrasto WCAG AA sul testo visibile di ogni pagina, in tema
// scuro e chiaro. Richiede `npx vite preview --port 4173` (BASE per cambiarlo).
// Esce con codice 1 se trova testo sotto soglia (4,5:1, o 3:1 per testo grande).
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const PAGES = ['plan', 'channels', 'patch', 'monitor', 'project', 'rider', 'calc', 'checks', 'export'];

function scan() {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1]
      .split(/[ ,/]+/)
      .filter(Boolean)
      .map(Number);
    return { r, g, b, a };
  };
  const lin = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  const bgOf = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none' && e.tagName !== 'svg') return null; // gradienti/immagini: salta
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) {
        stack.push(c);
        if (c.a >= 1) break;
      }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
    return base;
  };
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || seen.has(el) || !n.textContent.trim()) continue;
    seen.add(el);
    if (el.closest('svg, canvas, option, [aria-hidden=true], .tooltip, .toast')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    if (el.closest(':disabled, [aria-disabled=true]')) continue; // testo disabilitato: esente (WCAG 1.4.3)
    let fg = parse(cs.color);
    const bg = bgOf(el);
    if (!fg || !bg) continue;
    let op = 1;
    for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    fg = over({ ...fg, a: fg.a * op }, bg);
    const [a, b] = [L(fg), L(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    const size = parseFloat(cs.fontSize);
    const large = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700);
    const min = large ? 3 : 4.5;
    if (ratio < min)
      out.push(`${ratio.toFixed(2)} < ${min} · "${n.textContent.trim().slice(0, 40)}" (${el.className || el.tagName})`);
  }
  return out;
}

const browser = await chromium.launch();
let fails = 0;
for (const theme of ['dark', 'light']) {
  for (const start of ['welcome-new', 'welcome-example']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
    await page.goto(BASE);
    await page.getByTestId(start).click();
    if (start === 'welcome-new') {
      // wizard "Nuovo progetto": anche il testo del dialogo deve passare
      await page.getByTestId('dialog-new-project').waitFor();
      await page.getByTestId('np-title').fill('Tour estivo 2027');
      await page.getByTestId('np-target-file').check();
      await page.waitForTimeout(400);
      const res = [...new Set(await page.evaluate(scan))];
      fails += res.length;
      for (const r of res) console.log(`[${theme} wizard] ${r}`);
      await page.getByTestId('np-target-browser').check();
      await page.getByTestId('np-create').click();
    }
    await page.getByTestId('dialog-welcome').waitFor({ state: 'detached' });
    await page.waitForTimeout(4500); // il toast iniziale sparisce
    for (const tab of start === 'welcome-new' ? ['plan', 'channels', 'checks'] : PAGES) {
      await page.getByTestId(`tab-${tab}`).click();
      await page.waitForTimeout(300);
      const res = await page.evaluate(scan);
      const uniq = [...new Set(res)];
      fails += uniq.length;
      for (const r of uniq) console.log(`[${theme} ${start} ${tab}] ${r}`);
    }
    await page.close();
  }
}
await browser.close();
console.log(fails ? `${fails} problemi di contrasto` : 'contrasto AA: ok');
process.exit(fails ? 1 : 0);
