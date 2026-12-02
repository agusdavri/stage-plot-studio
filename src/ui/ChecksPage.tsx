import { useState } from 'preact/hooks';
import { currentIssues } from './issues';
import { countBySeverity, type Issue, type Severity } from '../calc/checks';
import { t } from '../i18n';
import { store, useStore } from '../state/store';
import { Icon } from './icons';

export function goToIssue(i: Issue) {
  if (i.channelId) {
    store.selectChannels([i.channelId]);
    store.setUI({ tab: 'channels' });
  } else if (i.objectId) {
    store.select([i.objectId]);
    store.setUI({ tab: 'plan' });
  } else if (i.outputId) {
    store.setUI({ tab: 'monitor' });
  }
}

export function ChecksPage() {
  useStore();
  const issues = currentIssues();
  const counts = countBySeverity(issues);
  const [filter, setFilter] = useState<Record<Severity, boolean>>({ error: true, warning: true, info: true });
  const shown = issues.filter((i) => filter[i.severity]);
  return (
    <div class="page page-narrow" data-testid="page-checks">
      <h1 class="page-title">{t('tab.checks')}</h1>
      <p class="muted small" style="margin-top:0">
        {t('chk.intro')}
      </p>
      <div class="row" style="margin-bottom:10px">
        {(['error', 'warning', 'info'] as const).map((s) => (
          <button
            key={s}
            class={`btn sm${filter[s] ? ' active' : ''}`}
            aria-pressed={filter[s]}
            onClick={() => setFilter({ ...filter, [s]: !filter[s] })}
          >
            <span class={`sev ${s}`} style="width:auto">
              {counts[s]}
            </span>
            {t(`sev.${s}`)}
          </button>
        ))}
      </div>
      {issues.length === 0 && (
        <div class="card" data-testid="checks-ok">
          <Icon name="check" /> {t('chk.allGood')}
        </div>
      )}
      <div class="card" style="padding:0">
        {shown.map((i, k) => (
          <div
            class="issue"
            key={k}
            role="button"
            tabIndex={0}
            onClick={() => goToIssue(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') goToIssue(i);
            }}
          >
            <span class={`sev ${i.severity}`}>{t(`sev.${i.severity}`)}</span>
            <span>{t(`chk.${i.code}`, i.params)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
