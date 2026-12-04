import React, { useState, useMemo } from 'react';
import {
  Flame,
  Trophy,
  Target,
  Clock,
  Zap,
  Gift,
  ShoppingBag,
  Pin,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  BookOpen,
  Sparkles,
  Calendar,
  CalendarRange,
  X,
  Lock,
  Check,
  Award,
} from 'lucide-react';
import { AppState, PointsLedgerEntry, PointsLedgerType, RewardItem } from '../types';
import { formatTimeShort } from '../utils';
import {
  calculatePointsBalance,
  DEFAULT_REWARDS,
  formatPoints,
  getActiveSubjectsSummary,
  getMonthlyGoalStatus,
  getWeeklyGoalStatus,
  MONTHLY_GOAL_BONUS,
  WEEKLY_GOAL_BONUS,
} from '../services/pointsEngine';

interface ZonaDeFogoViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  primaryColor?: string;
  isMinimalist?: boolean;
}

const TIER_INFO: Record<1 | 2 | 3, { label: string; subtitle: string; badgeClass: string }> = {
  1: {
    label: 'Tier 1 • Micro-pausas Diárias',
    subtitle: 'Pequenos respiros para manter o ritmo no dia a dia',
    badgeClass: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  },
  2: {
    label: 'Tier 2 • Recompensas de Fim de Semana',
    subtitle: 'Lazer de qualidade após uma semana produtiva',
    badgeClass: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  },
  3: {
    label: 'Tier 3 • Objetivos de Longo Prazo',
    subtitle: 'Exigem poupar saldo remanescente para grandes conquistas',
    badgeClass: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  },
};

export const ZonaDeFogoView: React.FC<ZonaDeFogoViewProps> = ({
  state,
  updateState,
  theme,
  primaryColor = 'indigo',
  isMinimalist = false,
}) => {
  const isLight = theme === 'light';
  const effectiveColor = isMinimalist ? 'zinc' : primaryColor;

  const ledger = state.pointsLedger || [];
  const rewards = state.rewards !== undefined ? state.rewards : DEFAULT_REWARDS;

  // Saldo & Extrato
  const { balance, totalEarned, totalSpent } = useMemo(() => calculatePointsBalance(ledger), [ledger]);

  // Matérias ativas (apenas tempo > 0)
  const activeSubjects = useMemo(
    () => getActiveSubjectsSummary(state.logs || [], state.subjectColors || {}),
    [state.logs, state.subjectColors]
  );
  const maxSubjectSeconds = activeSubjects.length > 0 ? activeSubjects[0].totalSeconds : 1;

  // Metas do período (Semanal / Mensal)
  const weeklyStatus = useMemo(() => getWeeklyGoalStatus(state), [state]);
  const monthlyStatus = useMemo(() => getMonthlyGoalStatus(state), [state]);

  // Recompensa fixada ("Meta/Desejo")
  const pinnedReward = useMemo(() => {
    if (state.pinnedRewardId) {
      const found = rewards.find(r => r.id === state.pinnedRewardId);
      if (found) return found;
    }
    return rewards.find(r => r.tier === 3) || rewards[0] || null;
  }, [rewards, state.pinnedRewardId]);

  const pinnedProgress = useMemo(() => {
    if (!pinnedReward || pinnedReward.cost <= 0) return 0;
    return Math.min(100, (balance / pinnedReward.cost) * 100);
  }, [balance, pinnedReward]);

  const pinnedRemaining = useMemo(() => {
    if (!pinnedReward) return 0;
    return Math.max(0, Math.round((pinnedReward.cost - balance) * 100) / 100);
  }, [balance, pinnedReward]);

  // Estados de UI locais
  const [ledgerFilter, setLedgerFilter] = useState<'ALL' | PointsLedgerType>('ALL');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Modal Criar / Editar Recompensa
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<RewardItem | null>(null);
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardDescription, setRewardDescription] = useState('');
  const [rewardCost, setRewardCost] = useState<string>('100');
  const [rewardTier, setRewardTier] = useState<1 | 2 | 3>(1);

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner(prev => (prev === msg ? null : prev));
    }, 4000);
  };

  // Fixar recompensa como Meta/Desejo no HUD
  const handlePinReward = (reward: RewardItem) => {
    updateState(prev => ({
      ...prev,
      pinnedRewardId: reward.id,
    }));
    showToast(`"${reward.title}" fixada como sua Meta/Desejo no HUD!`);
  };

  // Resgatar recompensa
  const handleRedeemReward = (reward: RewardItem) => {
    if (balance < reward.cost) return;

    const newEntry: PointsLedgerEntry = {
      id: `led_redeem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tipo: 'RESGATE',
      descricao: `Resgate: ${reward.title}`,
      pontos: -Math.abs(reward.cost),
      referencia_id: reward.id,
      data: new Date().toISOString(),
    };

    updateState(prev => ({
      ...prev,
      pointsLedger: [...(prev.pointsLedger || []), newEntry],
    }));

    showToast(`Recompensa resgatada: ${reward.title} (-${formatPoints(reward.cost)} pts)!`);
  };

  // Abrir modal para nova recompensa
  const openCreateReward = (defaultTier: 1 | 2 | 3 = 1) => {
    setEditingReward(null);
    setRewardTitle('');
    setRewardDescription('');
    setRewardTier(defaultTier);
    setRewardCost(defaultTier === 1 ? '40' : defaultTier === 2 ? '200' : '1500');
    setIsRewardModalOpen(true);
  };

  // Abrir modal para editar recompensa
  const openEditReward = (reward: RewardItem) => {
    setEditingReward(reward);
    setRewardTitle(reward.title);
    setRewardDescription(reward.description || '');
    setRewardTier(reward.tier);
    setRewardCost(String(reward.cost));
    setIsRewardModalOpen(true);
  };

  // Salvar recompensa personalizada ou editada
  const handleSaveReward = (e: React.FormEvent) => {
    e.preventDefault();
    const numericCost = Math.max(1, Math.round(Number(rewardCost) || 0));
    if (!rewardTitle.trim() || numericCost <= 0) return;

    if (editingReward) {
      updateState(prev => ({
        ...prev,
        rewards: (prev.rewards || DEFAULT_REWARDS).map(r =>
          r.id === editingReward.id
            ? {
                ...r,
                title: rewardTitle.trim(),
                description: rewardDescription.trim() || undefined,
                cost: numericCost,
                tier: rewardTier,
              }
            : r
        ),
      }));
      showToast(`Recompensa "${rewardTitle.trim()}" atualizada.`);
    } else {
      const newReward: RewardItem = {
        id: `reward_custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        title: rewardTitle.trim(),
        description: rewardDescription.trim() || undefined,
        cost: numericCost,
        tier: rewardTier,
      };
      updateState(prev => ({
        ...prev,
        rewards: [...(prev.rewards || DEFAULT_REWARDS), newReward],
      }));
      showToast(`Nova recompensa "${newReward.title}" adicionada ao Tier ${rewardTier}!`);
    }
    setIsRewardModalOpen(false);
  };

  const handleDeleteReward = (reward: RewardItem) => {
    if (!confirm(`Remover a recompensa "${reward.title}" da loja?`)) return;
    updateState(prev => {
      const remaining = (prev.rewards || DEFAULT_REWARDS).filter(r => r.id !== reward.id);
      return {
        ...prev,
        rewards: remaining,
        pinnedRewardId: prev.pinnedRewardId === reward.id ? (remaining[0]?.id || null) : prev.pinnedRewardId,
      };
    });
  };

  // Filtragem e ordenação cronológica (mais recentes primeiro) do extrato
  const sortedFilteredLedger = useMemo(() => {
    const items = ledgerFilter === 'ALL' ? ledger : ledger.filter(e => e.tipo === ledgerFilter);
    return [...items].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
  }, [ledger, ledgerFilter]);

  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const accentBtnClass = isMinimalist
    ? isLight
      ? 'bg-black text-white hover:bg-zinc-800'
      : 'bg-white text-black hover:bg-zinc-200'
    : `bg-${effectiveColor}-600 text-white hover:bg-${effectiveColor}-500 shadow-lg shadow-${effectiveColor}-600/20`;

  const cardBgClass = isMinimalist
    ? isLight
      ? 'bg-white border-zinc-200'
      : 'bg-black border-zinc-800'
    : isLight
      ? 'bg-white/90 border-zinc-200/80 shadow-xl backdrop-blur-xl'
      : 'bg-[#0f0f11]/90 border-zinc-800/80 shadow-2xl backdrop-blur-xl';

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      {/* TOAST DE FEEDBACK */}
      {feedbackBanner && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl border shadow-2xl flex items-center gap-3 animate-slide-up ${
            isLight
              ? 'bg-zinc-900 text-white border-zinc-700'
              : 'bg-white text-zinc-900 border-zinc-200'
          }`}
        >
          <Sparkles size={18} className="text-amber-500 shrink-0" />
          <span className="text-xs font-black tracking-wide">{feedbackBanner}</span>
        </div>
      )}

      {/* 1. HUD SUPERIOR */}
      <div className={`p-6 md:p-8 rounded-[2.5rem] border relative overflow-hidden transition-all ${cardBgClass}`}>
        <div className="flex flex-col lg:flex-row gap-8 justify-between">
          {/* Saldo Atual */}
          <div className="flex flex-col justify-between gap-4 lg:w-5/12">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                  isMinimalist
                    ? isLight
                      ? 'bg-black text-white'
                      : 'bg-white text-black'
                    : 'bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-orange-500/25'
                }`}
              >
                <Flame size={24} />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 block">
                  Produtividade Gamificada
                </span>
                <h1 className={`text-2xl md:text-3xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  Zona de Fogo
                </h1>
              </div>
            </div>

            <div
              className={`p-5 rounded-3xl border ${
                isLight ? 'bg-zinc-50/80 border-zinc-200/80' : 'bg-zinc-900/50 border-zinc-800'
              }`}
            >
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-1">
                    Saldo Atual Disponível
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-4xl md:text-5xl font-black font-mono tracking-tight ${
                        isMinimalist
                          ? isLight
                            ? 'text-black'
                            : 'text-white'
                          : 'text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500'
                      }`}
                    >
                      {formatPoints(balance)}
                    </span>
                    <span className="text-xs font-black uppercase tracking-widest text-zinc-400">pts</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 mt-4 pt-3 border-t border-zinc-200/70 dark:border-zinc-800 text-[11px] font-bold">
                <span className="text-emerald-500 flex items-center gap-1">
                  <ArrowUpRight size={14} /> +{formatPoints(totalEarned)} ganhos
                </span>
                <span className="text-rose-500 flex items-center gap-1">
                  <ArrowDownRight size={14} /> -{formatPoints(totalSpent)} resgatados
                </span>
              </div>
            </div>
          </div>

          {/* Barra de Progresso para Meta/Desejo Fixada + Status Metas do Período */}
          <div className="flex flex-col justify-between gap-4 lg:w-7/12">
            {/* Meta/Desejo Fixada */}
            <div
              className={`p-5 rounded-3xl border flex flex-col justify-between gap-3 ${
                isLight ? 'bg-zinc-50/80 border-zinc-200/80' : 'bg-zinc-900/50 border-zinc-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-xl ${
                      isMinimalist
                        ? isLight
                          ? 'bg-zinc-200 text-black'
                          : 'bg-zinc-800 text-white'
                        : 'bg-amber-500/10 text-amber-500'
                    }`}
                  >
                    <Target size={18} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block">
                      Meta / Desejo Fixada
                    </span>
                    <h3 className={`text-sm md:text-base font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                      {pinnedReward ? pinnedReward.title : 'Nenhuma recompensa fixada'}
                    </h3>
                  </div>
                </div>

                {rewards.length > 0 && (
                  <select
                    aria-label="Selecionar meta fixada"
                    value={pinnedReward?.id || ''}
                    onChange={e => {
                      const chosen = rewards.find(r => r.id === e.target.value);
                      if (chosen) handlePinReward(chosen);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border outline-none cursor-pointer max-w-[170px] truncate ${
                      isLight
                        ? 'bg-white border-zinc-200 text-zinc-700'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                    }`}
                  >
                    {rewards.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({formatPoints(r.cost)} pts)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {pinnedReward ? (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className={isLight ? 'text-zinc-600' : 'text-zinc-300'}>
                        {formatPoints(balance)} / {formatPoints(pinnedReward.cost)} pts
                      </span>
                      <span
                        className={`font-black ${
                          pinnedProgress >= 100
                            ? 'text-emerald-500'
                            : isMinimalist
                              ? isLight
                                ? 'text-black'
                                : 'text-white'
                              : `text-${effectiveColor}-500`
                        }`}
                      >
                        {pinnedProgress.toFixed(0)}%
                      </span>
                    </div>
                    <div
                      className={`w-full h-3 rounded-full overflow-hidden ${
                        isLight ? 'bg-zinc-200' : 'bg-zinc-800'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          pinnedProgress >= 100
                            ? 'bg-emerald-500'
                            : isMinimalist
                              ? isLight
                                ? 'bg-black'
                                : 'bg-white'
                              : 'bg-gradient-to-r from-amber-500 to-orange-500'
                        }`}
                        style={{ width: `${pinnedProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    {pinnedRemaining > 0 ? (
                      <span className="text-xs font-bold text-zinc-500">
                        Faltam <strong className={isLight ? 'text-zinc-900' : 'text-white'}>{formatPoints(pinnedRemaining)} pts</strong> para alcançar
                      </span>
                    ) : (
                      <span className="text-xs font-black text-emerald-500 flex items-center gap-1.5">
                        <CheckCircle2 size={15} /> Meta alcançada! Pronta para resgate.
                      </span>
                    )}

                    {pinnedRemaining === 0 && (
                      <button
                        onClick={() => handleRedeemReward(pinnedReward)}
                        className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black uppercase tracking-wider transition-all shadow-md"
                      >
                        Resgatar
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-zinc-500">Fixe uma recompensa da vitrine abaixo para acompanhar seu progresso.</p>
              )}
            </div>

            {/* Indicadores Automáticos de Metas do Período */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Meta Semanal */}
              <div
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-2 ${
                  isLight ? 'bg-zinc-50/60 border-zinc-200/70' : 'bg-zinc-900/40 border-zinc-800/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-emerald-500" />
                    <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                      Meta Semanal ({weeklyStatus.key})
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                      weeklyStatus.alreadyCredited
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-zinc-500/10 text-zinc-400'
                    }`}
                  >
                    {weeklyStatus.alreadyCredited ? `+${WEEKLY_GOAL_BONUS} ✓` : `+${WEEKLY_GOAL_BONUS} pts`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-zinc-500 truncate">{weeklyStatus.details}</span>
                  <span className={isLight ? 'text-zinc-800' : 'text-zinc-200'}>
                    {weeklyStatus.progressPercent.toFixed(0)}%
                  </span>
                </div>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}>
                  <div
                    className="h-full bg-emerald-500 transition-all duration-700"
                    style={{ width: `${Math.min(100, weeklyStatus.progressPercent)}%` }}
                  />
                </div>
              </div>

              {/* Meta Mensal */}
              <div
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-2 ${
                  isLight ? 'bg-zinc-50/60 border-zinc-200/70' : 'bg-zinc-900/40 border-zinc-800/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarRange size={14} className={`text-${effectiveColor}-500`} />
                    <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                      Meta Mensal ({monthlyStatus.key})
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                      monthlyStatus.alreadyCredited
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-zinc-500/10 text-zinc-400'
                    }`}
                  >
                    {monthlyStatus.alreadyCredited ? `+${MONTHLY_GOAL_BONUS} ✓` : `+${MONTHLY_GOAL_BONUS} pts`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-zinc-500 truncate">{monthlyStatus.details}</span>
                  <span className={isLight ? 'text-zinc-800' : 'text-zinc-200'}>
                    {monthlyStatus.progressPercent.toFixed(0)}%
                  </span>
                </div>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}>
                  <div
                    className={`h-full transition-all duration-700 ${
                      isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : `bg-${effectiveColor}-500`
                    }`}
                    style={{ width: `${Math.min(100, monthlyStatus.progressPercent)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Regras Automáticas */}
        <div
          className={`mt-6 pt-5 border-t flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-bold ${
            isLight ? 'border-zinc-200/70 text-zinc-500' : 'border-zinc-800 text-zinc-400'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Clock size={13} className="text-amber-500" />
            10 pts/hora (proporcional aos minutos)
          </span>
          <span className="flex items-center gap-1.5">
            <Zap size={13} className="text-orange-500" />
            Deep Work (&gt;50 min contínuos): <strong>1.2x (12 pts/h)</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <Award size={13} className="text-emerald-500" />
            Meta Semanal 100%: <strong>+{WEEKLY_GOAL_BONUS} pts</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <Trophy size={13} className="text-purple-500" />
            Meta Mensal 100%: <strong>+{MONTHLY_GOAL_BONUS} pts</strong>
          </span>
        </div>
      </div>

      {/* 2. RESUMO DE MATÉRIAS ATIVAS (FILTRO INTELIGENTE: APENAS TEMPO > 0) */}
      <section className={`p-6 md:p-8 rounded-[2.5rem] border ${cardBgClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                isMinimalist
                  ? isLight
                    ? 'bg-zinc-100 text-black'
                    : 'bg-zinc-800 text-white'
                  : `bg-${effectiveColor}-500/10 text-${effectiveColor}-500`
              }`}
            >
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className={`text-lg font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                Matérias Ativas
              </h2>
              <p className="text-xs text-zinc-500 font-medium">
                Exibindo apenas disciplinas com tempo de estudo registrado (&gt; 0). Matérias zeradas ficam ocultas automaticamente.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider w-fit ${
              isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            {activeSubjects.length} {activeSubjects.length === 1 ? 'matéria ativa' : 'matérias ativas'}
          </span>
        </div>

        {activeSubjects.length === 0 ? (
          <div
            className={`p-10 rounded-3xl border border-dashed text-center ${
              isLight ? 'border-zinc-200 bg-zinc-50/50 text-zinc-500' : 'border-zinc-800 bg-zinc-900/20 text-zinc-400'
            }`}
          >
            <Clock size={32} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm font-bold">Nenhuma matéria possui tempo registrado ainda.</p>
            <p className="text-xs opacity-75 mt-1">
              Inicie uma sessão no Timer para contabilizar horas e gerar pontos automaticamente.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeSubjects.map(item => {
              const barWidth = Math.max(6, (item.totalSeconds / maxSubjectSeconds) * 100);
              return (
                <div
                  key={item.subject}
                  className={`p-5 rounded-3xl border transition-all ${
                    isLight
                      ? 'bg-zinc-50/70 border-zinc-200/80 hover:border-zinc-300'
                      : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <h3 className={`font-black text-sm truncate ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                        {item.subject}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-black shrink-0">
                      +{formatPoints(item.totalPoints)} pts
                    </span>
                  </div>

                  <div className={`h-2 w-full rounded-full overflow-hidden mb-3 ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: isMinimalist ? (isLight ? '#000' : '#fff') : item.color,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-bold text-zinc-500">
                    <span>
                      {formatTimeShort(item.totalSeconds)} ({item.totalHours.toFixed(1)}h)
                    </span>
                    <div className="flex items-center gap-2">
                      <span>{item.sessionsCount} {item.sessionsCount === 1 ? 'sessão' : 'sessões'}</span>
                      {item.deepWorkCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-500 text-[10px] font-black">
                          {item.deepWorkCount}x DW
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. VITRINE DE RECOMPENSAS */}
      <section className={`p-6 md:p-8 rounded-[2.5rem] border ${cardBgClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                isMinimalist
                  ? isLight
                    ? 'bg-zinc-100 text-black'
                    : 'bg-zinc-800 text-white'
                  : 'bg-amber-500/10 text-amber-500'
              }`}
            >
              <ShoppingBag size={20} />
            </div>
            <div>
              <h2 className={`text-lg font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                Loja de Recompensas
              </h2>
              <p className="text-xs text-zinc-500 font-medium">
                Troque pontos acumulados por pausas e prêmios ou poupe seu saldo para objetivos maiores.
              </p>
            </div>
          </div>

          <button
            onClick={() => openCreateReward(1)}
            className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all hover:scale-105 w-fit ${accentBtnClass}`}
          >
            <Plus size={16} />
            <span>Nova Recompensa</span>
          </button>
        </div>

        <div className="space-y-8">
          {([1, 2, 3] as const).map(tier => {
            const tierRewards = rewards.filter(r => r.tier === tier);
            const info = TIER_INFO[tier];

            return (
              <div key={tier} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-zinc-200/60 dark:border-zinc-800/80">
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-xl text-[11px] font-black uppercase tracking-wider border ${info.badgeClass}`}>
                      {info.label}
                    </span>
                    <span className="text-xs text-zinc-500 font-medium hidden sm:inline">
                      {info.subtitle}
                    </span>
                  </div>
                  <button
                    onClick={() => openCreateReward(tier)}
                    className="text-[11px] font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 flex items-center gap-1 w-fit"
                  >
                    <Plus size={13} /> Adicionar no Tier {tier}
                  </button>
                </div>

                {tierRewards.length === 0 ? (
                  <div
                    className={`p-6 rounded-2xl border border-dashed text-center text-xs text-zinc-500 ${
                      isLight ? 'border-zinc-200' : 'border-zinc-800'
                    }`}
                  >
                    Nenhuma recompensa cadastrada neste Tier.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tierRewards.map(reward => {
                      const canAfford = balance >= reward.cost;
                      const isPinned = pinnedReward?.id === reward.id;
                      const missing = Math.max(0, Math.round((reward.cost - balance) * 100) / 100);

                      return (
                        <div
                          key={reward.id}
                          className={`p-5 rounded-3xl border flex flex-col justify-between gap-4 transition-all ${
                            isPinned
                              ? isLight
                                ? 'bg-amber-50/40 border-amber-300 ring-1 ring-amber-400/30'
                                : 'bg-amber-500/5 border-amber-500/40 ring-1 ring-amber-500/20'
                              : isLight
                                ? 'bg-zinc-50/70 border-zinc-200/80 hover:border-zinc-300'
                                : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <span
                                className={`px-3 py-1 rounded-xl text-xs font-black font-mono ${
                                  canAfford
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : isLight
                                      ? 'bg-zinc-200/80 text-zinc-700'
                                      : 'bg-zinc-800 text-zinc-300'
                                }`}
                              >
                                {formatPoints(reward.cost)} pts
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handlePinReward(reward)}
                                  title={isPinned ? 'Fixada como Meta/Desejo' : 'Fixar como Meta/Desejo no HUD'}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isPinned
                                      ? 'text-amber-500 bg-amber-500/10'
                                      : 'text-zinc-400 hover:text-amber-500 hover:bg-amber-500/10'
                                  }`}
                                >
                                  <Pin size={14} />
                                </button>
                                <button
                                  onClick={() => openEditReward(reward)}
                                  title="Editar recompensa"
                                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteReward(reward)}
                                  title="Remover recompensa"
                                  className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 transition-colors"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>

                            <h4 className={`font-black text-sm leading-snug ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                              {reward.title}
                            </h4>
                            {reward.description && (
                              <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                                {reward.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-2">
                            <button
                              disabled={!canAfford}
                              onClick={() => handleRedeemReward(reward)}
                              className={`w-full py-3 px-4 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                                canAfford
                                  ? `${accentBtnClass} active:scale-95`
                                  : isLight
                                    ? 'bg-zinc-200/70 text-zinc-400 cursor-not-allowed'
                                    : 'bg-zinc-800/70 text-zinc-500 cursor-not-allowed'
                              }`}
                            >
                              {canAfford ? (
                                <>
                                  <Gift size={15} />
                                  <span>Resgatar</span>
                                </>
                              ) : (
                                <>
                                  <Lock size={14} />
                                  <span>Faltam {formatPoints(missing)} pts</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. EXTRATO AUTOMÁTICO (POINTS LEDGER) */}
      <section className={`p-6 md:p-8 rounded-[2.5rem] border ${cardBgClass}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                isMinimalist
                  ? isLight
                    ? 'bg-zinc-100 text-black'
                    : 'bg-zinc-800 text-white'
                  : 'bg-emerald-500/10 text-emerald-500'
              }`}
            >
              <Receipt size={20} />
            </div>
            <div>
              <h2 className={`text-lg font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                Extrato Automático (Ledger)
              </h2>
              <p className="text-xs text-zinc-500 font-medium">
                Histórico cronológico de créditos automáticos e resgates — à prova de duplicidade.
              </p>
            </div>
          </div>

          <div
            className={`flex p-1 rounded-2xl border overflow-x-auto ${
              isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800'
            }`}
          >
            {(
              [
                { id: 'ALL', label: 'Todos' },
                { id: 'GANHO_ESTUDO', label: 'Estudo' },
                { id: 'META_SEMANAL', label: 'Meta Semanal' },
                { id: 'META_MENSAL', label: 'Meta Mensal' },
                { id: 'RESGATE', label: 'Resgates' },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                onClick={() => setLedgerFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                  ledgerFilter === tab.id
                    ? isMinimalist
                      ? isLight
                        ? 'bg-black text-white'
                        : 'bg-white text-black'
                      : `bg-${effectiveColor}-600 text-white shadow`
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {sortedFilteredLedger.length === 0 ? (
          <div
            className={`p-10 rounded-3xl border border-dashed text-center ${
              isLight ? 'border-zinc-200 text-zinc-500' : 'border-zinc-800 text-zinc-400'
            }`}
          >
            <Receipt size={30} className="mx-auto mb-2 opacity-40" />
            <p className="text-xs font-bold">Nenhuma movimentação registrada neste filtro.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80 max-h-[460px] overflow-y-auto custom-scrollbar pr-1">
            {sortedFilteredLedger.map(entry => {
              const isCredit = entry.pontos >= 0;

              let typeBadge = 'Estudo';
              let badgeClasses = 'bg-blue-500/10 text-blue-500';
              if (entry.tipo === 'META_SEMANAL') {
                typeBadge = 'Meta Semanal';
                badgeClasses = 'bg-emerald-500/10 text-emerald-500';
              } else if (entry.tipo === 'META_MENSAL') {
                typeBadge = 'Meta Mensal';
                badgeClasses = 'bg-purple-500/10 text-purple-500';
              } else if (entry.tipo === 'RESGATE') {
                typeBadge = 'Resgate';
                badgeClasses = 'bg-rose-500/10 text-rose-500';
              }

              return (
                <div
                  key={entry.id}
                  className="py-3.5 px-2 flex items-center justify-between gap-4 hover:bg-zinc-500/5 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                      }`}
                    >
                      {isCredit ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${badgeClasses}`}>
                          {typeBadge}
                        </span>
                        {entry.isDeepWork && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-orange-500/10 text-orange-500">
                            Deep Work 1.2x
                          </span>
                        )}
                        <span className={`text-xs md:text-sm font-bold truncate ${isLight ? 'text-zinc-900' : 'text-zinc-100'}`}>
                          {entry.descricao}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mt-1 text-[10px] font-bold text-zinc-500">
                        <span>{formatDateTime(entry.data)}</span>
                        <span className="opacity-60 font-mono truncate">ref: {entry.referencia_id}</span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`text-sm md:text-base font-black font-mono shrink-0 ${
                      isCredit ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {isCredit ? '+' : '-'}
                    {formatPoints(Math.abs(entry.pontos))} pts
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL CRIAR / EDITAR RECOMPENSA PERSONALIZADA */}
      {isRewardModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className={`w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 relative animate-slide-in ${
              isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-[#0f0f11] border-zinc-800 text-white'
            }`}
          >
            <button
              onClick={() => setIsRewardModalOpen(false)}
              className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${
                isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'
              }`}
            >
              <X size={20} />
            </button>

            <div>
              <h3 className="text-xl font-black">
                {editingReward ? 'Editar Recompensa' : 'Nova Recompensa'}
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Personalize sua vitrine mantendo a estrutura de custo por Tier.
              </p>
            </div>

            <form onSubmit={handleSaveReward} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                  Nome da Recompensa *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Ler 1 capítulo de mangá, Comprar teclado novo..."
                  value={rewardTitle}
                  onChange={e => setRewardTitle(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-bold border outline-none text-sm ${
                    isLight
                      ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white'
                      : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                    Tier *
                  </label>
                  <select
                    value={rewardTier}
                    onChange={e => setRewardTier(Number(e.target.value) as 1 | 2 | 3)}
                    className={`w-full p-4 rounded-2xl font-bold border outline-none text-sm ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  >
                    <option value={1}>Tier 1 (Diária)</option>
                    <option value={2}>Tier 2 (Fim de Semana)</option>
                    <option value={3}>Tier 3 (Longo Prazo)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                    Custo (Pts) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={rewardCost}
                    onChange={e => setRewardCost(e.target.value)}
                    className={`w-full p-4 rounded-2xl font-black border outline-none text-sm ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                  Descrição (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalhes ou regras para resgatar..."
                  value={rewardDescription}
                  onChange={e => setRewardDescription(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-medium border outline-none text-xs ${
                    isLight
                      ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white'
                      : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRewardModalOpen(false)}
                  className={`flex-1 py-3.5 rounded-2xl font-bold text-xs border transition-colors ${
                    isLight
                      ? 'border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                      : 'border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${accentBtnClass}`}
                >
                  <Check size={16} />
                  <span>Salvar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(ZonaDeFogoView);
