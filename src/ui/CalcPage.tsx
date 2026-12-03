import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import {
  combineSpl,
  coherentSum,
  coverageWidth,
  dbToRatio,
  dbuToVolt,
  dbvToVolt,
  delayMs,
  distanceForDelay,
  frequencyForWavelength,
  ftToM,
  mToFt,
  speedOfSound,
  splAtDistance,
  splFromSensitivity,
  splLineSource,
  voltToDbu,
  wavelength,
} from '../calc/audio';
import { lineLoad } from '../calc/power';
import { fmtNum, t } from '../i18n';
import { store, useStore } from '../state/store';
import { NumberInput, PageHead } from './controls';

function Num({
  label,
  value,
  onChange,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  suffix?: string;
}) {
  return (
    <label class="field">
      <span>{label}</span>
      <span class="unit-input" style={suffix ? `--unit-w:${suffix.length}ch` : undefined}>
        <input
          type="number"
          value={value}
          step={step}
          onInput={(e) => {
            const v = parseFloat((e.target as HTMLInputElement).value.replace(',', '.'));
            if (Number.isFinite(v)) onChange(v);
          }}
        />
        {suffix && (
          <span class="unit" aria-hidden="true">
            {suffix}
          </span>
        )}
      </span>
    </label>
  );
}

function Card({
  title,
  children,
  formula,
  testid,
}: {
  title: string;
  children: ComponentChildren;
  formula?: string;
  testid?: string;
}) {
  return (
    <div class="calc-card" data-testid={testid}>
      <h3>{title}</h3>
      {children}
      {formula && <div class="formula mono">{formula}</div>}
    </div>
  );
}

export function CalcPage() {
  const st = useStore();
  const temp = st.project.settings.temperatureC;
  const setTemp = (v: number) => store.commit(t('hist.settings'), (p) => (p.settings.temperatureC = v));
  const [dist, setDist] = useState(25);
  const [ms, setMs] = useState(10);
  const [spl, setSpl] = useState({ ref: 100, refD: 1, d: 20 });
  const [sens, setSens] = useState({ s: 98, w: 1000, d: 10 });
  const [sum, setSum] = useState('100, 97, 94');
  const [nSrc, setNSrc] = useState({ l: 100, n: 2 });
  const [freq, setFreq] = useState(100);
  const [wl, setWl] = useState(1);
  const [cov, setCov] = useState({ d: 15, a: 90 });
  const [conv, setConv] = useState({ m: 10, ft: 30, db: 6, dbu: 4, v: 1.228, dbv: 0 });
  const [line, setLine] = useState({ w: 6000, three: false });
  const [delayTbl, setDelayTbl] = useState({ main: 0, towers: '30, 60, 90' });

  const c = speedOfSound(temp);
  const levels = sum
    .split(/[;,\s]+/)
    .map((x) => parseFloat(x.replace(',', '.')))
    .filter((x) => Number.isFinite(x));
  const ll = lineLoad(line.w, st.project.rider.voltage, st.project.rider.powerFactor, line.three);

  return (
    <div class="page" data-testid="page-calc">
      <PageHead title={t('tab.calc')} desc={t('calc.intro')} />
      <div class="card env-card">
        <label class="mini env-temp">
          <span>{t('calc.temp')}</span>
          <NumberInput value={temp} step={1} min={-30} max={50} suffix="°C" onCommit={setTemp} />
        </label>
        <div>
          <div class="result mt-0">
            {fmtNum(c, 1)} m/s
            <small>{t('calc.speedLabel')}</small>
          </div>
        </div>
        <p class="hint m-0 grow">{t('calc.tempHint')}</p>
      </div>
      <div class="calc-grid">
        <Card title={t('calc.delay')} formula="t = d / c" testid="calc-delay">
          <Num label={t('calc.distance')} value={dist} onChange={setDist} step={0.5} suffix="m" />
          <div class="result" data-testid="calc-delay-result">
            {fmtNum(delayMs(dist, temp), 2)} ms
            <small>{t('calc.samples', { n: fmtNum((delayMs(dist, temp) / 1000) * 48000, 0) })}</small>
          </div>
        </Card>
        <Card title={t('calc.delayToDist')} formula="d = c · t">
          <Num label={t('calc.time')} value={ms} onChange={setMs} step={0.1} suffix="ms" />
          <div class="result">{fmtNum(distanceForDelay(ms, temp), 2)} m</div>
        </Card>
        <Card title={t('calc.splDistance')} formula={t('calc.splFormula')}>
          <div class="grid3">
            <Num label={t('calc.splRef')} value={spl.ref} onChange={(v) => setSpl({ ...spl, ref: v })} suffix="dB" />
            <Num
              label={t('calc.refDist')}
              value={spl.refD}
              onChange={(v) => setSpl({ ...spl, refD: v })}
              step={0.5}
              suffix="m"
            />
            <Num
              label={t('calc.distance')}
              value={spl.d}
              onChange={(v) => setSpl({ ...spl, d: v })}
              step={0.5}
              suffix="m"
            />
          </div>
          <div class="result">
            {fmtNum(splAtDistance(spl.ref, spl.refD, spl.d), 1)} dB
            <small>{t('calc.lineSource', { v: fmtNum(splLineSource(spl.ref, spl.refD, spl.d), 1) })}</small>
          </div>
        </Card>
        <Card title={t('calc.sensitivity')} formula="SPL = S + 10·log10(P) − 20·log10(d)">
          <div class="grid3">
            <Num label={t('calc.sens')} value={sens.s} onChange={(v) => setSens({ ...sens, s: v })} suffix="dB" />
            <Num
              label={t('calc.power')}
              value={sens.w}
              onChange={(v) => setSens({ ...sens, w: v })}
              step={10}
              suffix="W"
            />
            <Num
              label={t('calc.distance')}
              value={sens.d}
              onChange={(v) => setSens({ ...sens, d: v })}
              step={0.5}
              suffix="m"
            />
          </div>
          <div class="result">{fmtNum(splFromSensitivity(sens.s, sens.w, sens.d), 1)} dB SPL</div>
        </Card>
        <Card title={t('calc.sum')} formula="L = 10·log10(Σ 10^(Li/10))">
          <label class="field">
            <span>{t('calc.levels')}</span>
            <input type="text" value={sum} onInput={(e) => setSum((e.target as HTMLInputElement).value)} />
          </label>
          <div class="result">{levels.length ? `${fmtNum(combineSpl(levels), 1)} dB` : '—'}</div>
        </Card>
        <Card title={t('calc.coherent')} formula="L + 20·log10(n)">
          <div class="grid2">
            <Num label={t('calc.level')} value={nSrc.l} onChange={(v) => setNSrc({ ...nSrc, l: v })} suffix="dB" />
            <Num
              label={t('calc.nSources')}
              value={nSrc.n}
              onChange={(v) => setNSrc({ ...nSrc, n: Math.max(1, Math.round(v)) })}
            />
          </div>
          <div class="result">
            {fmtNum(coherentSum(nSrc.l, nSrc.n), 1)} dB
            <small>{t('calc.incoherent', { v: fmtNum(nSrc.l + 10 * Math.log10(nSrc.n), 1) })}</small>
          </div>
        </Card>
        <Card title={t('calc.wavelength')} formula="λ = c / f">
          <div class="grid2">
            <Num label={t('calc.freq')} value={freq} onChange={setFreq} suffix="Hz" />
            <Num label={t('calc.length')} value={wl} onChange={setWl} step={0.1} suffix="m" />
          </div>
          <div class="result">
            λ = {fmtNum(wavelength(freq, temp), 3)} m
            <small>{t('calc.freqFor', { l: fmtNum(wl, 2), f: fmtNum(frequencyForWavelength(wl, temp), 1) })}</small>
          </div>
        </Card>
        <Card title={t('calc.coverage')} formula="w = 2 · d · tan(α/2)">
          <div class="grid2">
            <Num
              label={t('calc.distance')}
              value={cov.d}
              onChange={(v) => setCov({ ...cov, d: v })}
              step={0.5}
              suffix="m"
            />
            <Num label={t('calc.angle')} value={cov.a} onChange={(v) => setCov({ ...cov, a: v })} suffix="°" />
          </div>
          <div class="result">{fmtNum(coverageWidth(cov.d, cov.a), 2)} m</div>
        </Card>
        <Card title={t('calc.power')} formula={line.three ? 'I = P / (√3 · 400 · cosφ)' : 'I = P / (V · cosφ)'}>
          <div class="grid2">
            <Num
              label={t('calc.load')}
              value={line.w}
              onChange={(v) => setLine({ ...line, w: v })}
              step={100}
              suffix="W"
            />
            <label class="check start">
              <input
                type="checkbox"
                checked={line.three}
                onChange={(e) => setLine({ ...line, three: (e.target as HTMLInputElement).checked })}
              />
              {t('calc.threePhase')}
            </label>
          </div>
          <div class="result">
            {fmtNum(ll.amps, 1)} A<small>{t('calc.lineAdvice', { brk: ll.breaker, sec: ll.section })}</small>
          </div>
        </Card>
        <Card title={t('calc.delayTable')}>
          <div class="grid2">
            <Num
              label={t('calc.mainPos')}
              value={delayTbl.main}
              onChange={(v) => setDelayTbl({ ...delayTbl, main: v })}
              step={0.5}
              suffix="m"
            />
            <label class="field">
              <span>{t('calc.towers')}</span>
              <input
                type="text"
                value={delayTbl.towers}
                onInput={(e) => setDelayTbl({ ...delayTbl, towers: (e.target as HTMLInputElement).value })}
              />
            </label>
          </div>
          <table class="data mt-2">
            <thead>
              <tr>
                <th>{t('calc.distance')}</th>
                <th>Delay</th>
                <th>+10 ms (Haas)</th>
              </tr>
            </thead>
            <tbody>
              {delayTbl.towers
                .split(/[;,\s]+/)
                .map((x) => parseFloat(x.replace(',', '.')))
                .filter((x) => Number.isFinite(x))
                .map((d) => {
                  const dd = Math.max(0, d - delayTbl.main);
                  const ms0 = delayMs(dd, temp);
                  return (
                    <tr key={d}>
                      <td class="num">{fmtNum(d, 1)} m</td>
                      <td class="num">{fmtNum(ms0, 1)} ms</td>
                      <td class="num">{fmtNum(ms0 + 10, 1)} ms</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </Card>
        <Card title={t('calc.conversions')}>
          <div class="grid2">
            <Num label="m" value={conv.m} onChange={(v) => setConv({ ...conv, m: v })} step={0.1} />
            <div class="result small">{fmtNum(mToFt(conv.m), 2)} ft</div>
            <Num label="ft" value={conv.ft} onChange={(v) => setConv({ ...conv, ft: v })} />
            <div class="result small">{fmtNum(ftToM(conv.ft), 2)} m</div>
            <Num label="dB" value={conv.db} onChange={(v) => setConv({ ...conv, db: v })} step={0.5} />
            <div class="result small">× {fmtNum(dbToRatio(conv.db), 3)}</div>
            <Num label="dBu" value={conv.dbu} onChange={(v) => setConv({ ...conv, dbu: v })} step={0.5} />
            <div class="result small">{fmtNum(dbuToVolt(conv.dbu), 3)} V</div>
            <Num label="V" value={conv.v} onChange={(v) => setConv({ ...conv, v })} step={0.01} />
            <div class="result small">{fmtNum(voltToDbu(Math.max(1e-6, conv.v)), 2)} dBu</div>
            <Num label="dBV" value={conv.dbv} onChange={(v) => setConv({ ...conv, dbv: v })} step={0.5} />
            <div class="result small">{fmtNum(dbvToVolt(conv.dbv), 3)} V</div>
          </div>
        </Card>
      </div>
      <p class="hint mt-4">{t('calc.disclaimer')}</p>
    </div>
  );
}
