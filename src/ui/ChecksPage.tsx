import { useState } from 'preact/hooks';
import { currentIssues } from './issues';
import { countBySeverity, type Issue, type Severity } from '../calc/checks';
import { t } from '../i18n';
import { store, useStore } from '../state/store';
import { Icon } from './icons';
import { Empty, PageHead } from './controls';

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
  const where = (i: Issue) =>
    i.channelId ? t('tab.channels') : i.objectId ? t('tab.plan') : i.outputId ? t('tab.monitor') : '';
  return (
    <div class="page page-narrow" data-testid="page-checks">
      <PageHead title={t('tab.checks')} desc={t('chk.intro')}>
        {issues.length > 0 && (
          <div class="seg" role="group" aria-label={t('chk.filter')}>
            {(['error', 'warning', 'info'] as const).map((s) => (
              <button
                key={s}
                class="btn sm"
                aria-pressed={filter[s]}
                data-testid={`chk-filter-${s}`}
                onClick={() => setFilter({ ...filter, [s]: !filter[s] })}
              >
                <span class={`sev-dot ${s}`} aria-hidden="true" />
                {t(`sev.${s}`)}
                <span class="count">{counts[s]}</span>
              </button>
            ))}
          </div>
        )}
      </PageHead>
      {issues.length === 0 ? (
        <div class="card">
          <Empty icon="checks" tone="ok" title={t('chk.allGoodTitle')} text={t('chk.allGood')} testid="checks-ok" />
        </div>
      ) : (
        <div class="card p-0">
          {shown.length === 0 && <p class="hint p-3 m-0">{t('chk.filteredOut')}</p>}
          {shown.map((i, k) => (
            <button class="issue" key={k} onClick={() => goToIssue(i)}>
              <span class={`sev ${i.severity}`}>{t(`sev.${i.severity}`)}</span>
              <span class="grow start">{t(`chk.${i.code}`, i.params)}</span>
              {where(i) && (
                <span class="go small">
                  {where(i)} <Icon name="chevronRight" size={14} />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
