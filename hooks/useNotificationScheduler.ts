import { useEffect } from 'react';
import { AppState } from '../types';
import { buildTodayPlan, planSummaryText } from '../services/dailyPlan';
import { getNotificationPermission, markSent, notify, unmarkSent, wasSent } from '../services/notifications';
import { toLocalISO } from '../utils';
import { backupReminderStatus } from '../services/backup';

const CHECK_EVERY_MS = 30_000;

const toMin = (hhmm?: string): number | null => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

export const runNotificationChecks = (state: AppState) => {
  const cfg = state.settings.notifications;
  if (!cfg?.enabled || getNotificationPermission() !== 'granted') return;

  const now = new Date();
  const today = toLocalISO(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // 1) Lembrete diário: uma vez por dia, a partir do horário escolhido.
  if (cfg.dailyReminder) {
    const at = toMin(cfg.reminderTime);
    const key = 'daily';
    if (at !== null && nowMin >= at && !wasSent(today, key)) {
      markSent(today, key); // marca já, para dois ciclos seguidos não dispararem juntos
      const plan = buildTodayPlan(state, now);
      const summary = planSummaryText(plan);
      if (summary) {
        notify({
          title: 'Seu plano de hoje',
          body: `Faltam ${summary}.`,
          tag: 'focus-daily',
          tab: 'hoje',
        }).then(ok => { if (!ok) unmarkSent(today, key); }); // falhou (ex.: service worker ainda inativo): tenta no próximo ciclo
      }
    }
  }

  // 1b) Backup semanal pendente: no máximo uma notificação por dia, a partir do mesmo horário do lembrete diário.
  {
    const rem = backupReminderStatus(state, now);
    const at = toMin(cfg.reminderTime);
    const key = 'backup';
    if (rem.due && at !== null && nowMin >= at && !wasSent(today, key)) {
      markSent(today, key);
      notify({
        title: 'Hora de fazer backup',
        body: rem.neverExported ? 'Você ainda não exportou um backup dos seus dados.' : `Faz ${rem.days} ${rem.days === 1 ? 'dia' : 'dias'} desde o último backup.`,
        tag: 'focus-backup',
        tab: 'settings',
      }).then(ok => { if (!ok) unmarkSent(today, key); });
    }
  }

  // 2) Aviso antes de cada bloco de estudo ainda aberto.
  if (cfg.blockReminder) {
    const lead = Math.max(1, cfg.blockLeadMinutes || 10);
    for (const b of state.studyBlocks || []) {
      if (b.status !== 'open') continue;
      const start = toMin(b.startTime);
      if (start === null) continue;
      const diff = start - nowMin;
      if (diff < 0 || diff > lead) continue;
      const key = `block:${b.id}`;
      if (wasSent(today, key)) continue;
      markSent(today, key);
      notify({
        title: diff <= 1 ? `Hora de estudar ${b.subject}` : `${b.subject} começa em ${diff} min`,
        body: `Bloco das ${b.startTime}. Toque para abrir o plano de hoje.`,
        tag: `focus-block-${b.id}`,
        tab: 'hoje',
      }).then(ok => { if (!ok) unmarkSent(today, key); });
    }
  }
};

/**
 * Verifica a cada 30 s (e quando o app volta ao primeiro plano) se há algo para avisar.
 * Recebe a ref do estado do App (atualizada de forma síncrona), assim a primeira checagem do dia
 * já enxerga os blocos recém-sincronizados do cronograma e o intervalo não é recriado a cada alteração.
 */
export const useNotificationScheduler = (stateRef: { current: AppState }, active: boolean) => {
  useEffect(() => {
    if (!active) return;

    const tick = () => runNotificationChecks(stateRef.current);
    tick();
    const id = window.setInterval(tick, CHECK_EVERY_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [active]);
};
