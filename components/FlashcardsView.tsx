import React, { useState, useMemo } from 'react';
import { 
  Layers, Plus, Check, Clock, Calendar, Trash2, Edit3, 
  Sparkles, CheckCircle2, ChevronRight, X, ArrowRight,
  Filter, BookOpen, AlertCircle, RefreshCw
} from 'lucide-react';
import { AppState, FlashcardItem } from '../types';

interface FlashcardsViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
  isMinimalist?: boolean;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  state,
  updateState,
  theme,
  t,
  isMinimalist
}) => {
  const isLight = theme === 'light';
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');

  // Filter & Search State
  const [filterMode, setFilterMode] = useState<'today' | 'upcoming' | 'all'>('today');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State for New / Edit Flashcard
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<FlashcardItem | null>(null);
  const [cardTitle, setCardTitle] = useState('');
  const [cardSubject, setCardSubject] = useState('');
  const [cardDescription, setCardDescription] = useState('');
  const [cardInitialDate, setCardInitialDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Modal State for Review Confirmation (asking for next review interval in days)
  const [reviewingCard, setReviewingCard] = useState<FlashcardItem | null>(null);
  const [customDays, setCustomDays] = useState<number>(3);

  // Today ISO Date string (YYYY-MM-DD)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const flashcards: FlashcardItem[] = state.flashcards || [];

  // Categorize flashcards
  const { dueCards, upcomingCards, allFiltered } = useMemo(() => {
    let list = flashcards;

    if (selectedSubject !== 'all') {
      list = list.filter(c => c.subject === selectedSubject);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => 
        c.title.toLowerCase().includes(q) || 
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.subject && c.subject.toLowerCase().includes(q))
      );
    }

    // Sort by nextReviewDate ascending
    const sorted = [...list].sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));

    const due = sorted.filter(c => c.nextReviewDate <= todayStr);
    const upcoming = sorted.filter(c => c.nextReviewDate > todayStr);

    let filtered = sorted;
    if (filterMode === 'today') {
      filtered = due;
    } else if (filterMode === 'upcoming') {
      filtered = upcoming;
    }

    return { dueCards: due, upcomingCards: upcoming, allFiltered: filtered };
  }, [flashcards, selectedSubject, searchQuery, filterMode, todayStr]);

  // Handle open modal for create
  const handleOpenCreate = () => {
    setEditingCard(null);
    setCardTitle('');
    setCardSubject(state.subjects[0] || 'Geral');
    setCardDescription('');
    setCardInitialDate(new Date().toISOString().split('T')[0]);
    setIsModalOpen(true);
  };

  // Handle open modal for edit
  const handleOpenEdit = (card: FlashcardItem) => {
    setEditingCard(card);
    setCardTitle(card.title);
    setCardSubject(card.subject || state.subjects[0] || 'Geral');
    setCardDescription(card.description || '');
    setCardInitialDate(card.nextReviewDate);
    setIsModalOpen(true);
  };

  // Save new or edited card
  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardTitle.trim()) return;

    if (editingCard) {
      updateState(prev => ({
        ...prev,
        flashcards: (prev.flashcards || []).map(c => 
          c.id === editingCard.id 
            ? {
                ...c,
                title: cardTitle.trim(),
                subject: cardSubject,
                description: cardDescription.trim() || undefined,
                nextReviewDate: cardInitialDate
              }
            : c
        )
      }));
    } else {
      const newCard: FlashcardItem = {
        id: 'fc_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6),
        title: cardTitle.trim(),
        subject: cardSubject,
        description: cardDescription.trim() || undefined,
        nextReviewDate: cardInitialDate,
        reviewCount: 0,
        createdAt: new Date().toISOString()
      };
      updateState(prev => ({
        ...prev,
        flashcards: [newCard, ...(prev.flashcards || [])]
      }));
    }

    setIsModalOpen(false);
  };

  // Delete card
  const handleDeleteCard = (id: string) => {
    if (confirm('Deseja realmente excluir este flashcard?')) {
      updateState(prev => ({
        ...prev,
        flashcards: (prev.flashcards || []).filter(c => c.id !== id)
      }));
    }
  };

  // Start review process (check button clicked)
  const handleStartReview = (card: FlashcardItem) => {
    // Default smart suggestion based on previous reviewCount or interval
    let suggestedDays = 3;
    if (card.reviewCount === 0) suggestedDays = 3;
    else if (card.reviewCount === 1) suggestedDays = 7;
    else if (card.reviewCount === 2) suggestedDays = 15;
    else suggestedDays = Math.min(60, (card.intervalDays || 15) * 2);

    setCustomDays(suggestedDays);
    setReviewingCard(card);
  };

  // Confirm review and reschedule
  const handleConfirmReview = (daysToAdd: number) => {
    if (!reviewingCard) return;
    const days = Math.max(1, daysToAdd);

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + days);
    const nextDateISO = nextDate.toISOString().split('T')[0];

    updateState(prev => ({
      ...prev,
      flashcards: (prev.flashcards || []).map(c => 
        c.id === reviewingCard.id 
          ? {
              ...c,
              lastReviewedDate: todayStr,
              nextReviewDate: nextDateISO,
              intervalDays: days,
              reviewCount: (c.reviewCount || 0) + 1
            }
          : c
      )
    }));

    setReviewingCard(null);
  };

  // Format date helper
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  // Difference in days from today
  const getDaysDiff = (dateStr: string) => {
    const today = new Date(todayStr + 'T00:00:00');
    const target = new Date(dateStr + 'T00:00:00');
    const diffTime = target.getTime() - today.getTime();
    return Math.round(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      {/* HEADER SECTION */}
      <div className={`p-8 rounded-[2.5rem] border relative overflow-hidden transition-all duration-300 ${
        isMinimalist 
          ? (isLight ? 'bg-white border-zinc-200' : 'bg-black border-zinc-800') 
          : (isLight ? 'bg-white/80 border-white/50 shadow-xl backdrop-blur-xl' : 'bg-[#0f0f11]/80 border-white/10 shadow-2xl backdrop-blur-xl')
      }`}>
        {/* Background Decorative Illustration */}
        <div className="absolute right-6 -bottom-6 pointer-events-none opacity-10 dark:opacity-5 select-none hidden md:block">
          <svg width="220" height="220" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="40" width="110" height="140" rx="16" transform="rotate(-12 20 40)" fill="currentColor" stroke="currentColor" strokeWidth="4" />
            <rect x="60" y="20" width="110" height="140" rx="16" transform="rotate(8 60 20)" fill="currentColor" stroke="currentColor" strokeWidth="4" />
          </svg>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-transform hover:scale-105 ${
                isMinimalist 
                  ? (isLight ? 'bg-black text-white' : 'bg-white text-black')
                  : `bg-gradient-to-tr from-${primaryColor}-600 to-${primaryColor}-400 text-white shadow-${primaryColor}-500/20`
              }`}>
                <Layers size={24} />
              </div>
              <div>
                <h1 className={`text-2xl md:text-3xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  Flashcards & Lembrança
                </h1>
                <p className="text-xs md:text-sm font-medium text-zinc-500">
                  Revise no momento certo. Ao dar check, defina quando o flashcard reaparecerá.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreate}
              className={`flex items-center gap-2 px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all duration-300 shadow-lg hover:scale-105 ${
                isMinimalist
                  ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
                  : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500 shadow-${primaryColor}-600/30`
              }`}
            >
              <Plus size={18} />
              <span>Novo Flashcard</span>
            </button>
          </div>
        </div>

        {/* METRICS BAR */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-800/80">
          <div className={`p-4 rounded-2xl border transition-all ${
            isLight ? 'bg-zinc-50/70 border-zinc-200/70' : 'bg-zinc-900/40 border-zinc-800/60'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Para Revisar Hoje</span>
              <span className={`w-2.5 h-2.5 rounded-full ${dueCards.length > 0 ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                {dueCards.length}
              </span>
              <span className="text-xs text-zinc-500 font-semibold">cards pendentes</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border transition-all ${
            isLight ? 'bg-zinc-50/70 border-zinc-200/70' : 'bg-zinc-900/40 border-zinc-800/60'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Próximos Dias</span>
              <Calendar size={14} className="text-zinc-400" />
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                {upcomingCards.length}
              </span>
              <span className="text-xs text-zinc-500 font-semibold">agendados para depois</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border transition-all ${
            isLight ? 'bg-zinc-50/70 border-zinc-200/70' : 'bg-zinc-900/40 border-zinc-800/60'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Total de Flashcards</span>
              <Sparkles size={14} className="text-zinc-400" />
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                {flashcards.length}
              </span>
              <span className="text-xs text-zinc-500 font-semibold">no seu deck</span>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & CONTROLS BAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Tab Filters: Hoje / Futuros / Todos */}
        <div className={`flex p-1.5 rounded-2xl border ${
          isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-[#0f0f11] border-zinc-800'
        }`}>
          <button
            onClick={() => setFilterMode('today')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              filterMode === 'today'
                ? (isMinimalist 
                    ? (isLight ? 'bg-black text-white shadow-md' : 'bg-white text-black shadow-md')
                    : `bg-${primaryColor}-600 text-white shadow-md shadow-${primaryColor}-600/20`)
                : (isLight ? 'text-zinc-500 hover:text-zinc-800' : 'text-zinc-400 hover:text-white')
            }`}
          >
            <span>Para Hoje</span>
            {dueCards.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                filterMode === 'today'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-500/10 text-amber-500'
              }`}>
                {dueCards.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setFilterMode('upcoming')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              filterMode === 'upcoming'
                ? (isMinimalist 
                    ? (isLight ? 'bg-black text-white shadow-md' : 'bg-white text-black shadow-md')
                    : `bg-${primaryColor}-600 text-white shadow-md shadow-${primaryColor}-600/20`)
                : (isLight ? 'text-zinc-500 hover:text-zinc-800' : 'text-zinc-400 hover:text-white')
            }`}
          >
            <span>Futuros</span>
            <span className="text-[10px] opacity-75">({upcomingCards.length})</span>
          </button>

          <button
            onClick={() => setFilterMode('all')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              filterMode === 'all'
                ? (isMinimalist 
                    ? (isLight ? 'bg-black text-white shadow-md' : 'bg-white text-black shadow-md')
                    : `bg-${primaryColor}-600 text-white shadow-md shadow-${primaryColor}-600/20`)
                : (isLight ? 'text-zinc-500 hover:text-zinc-800' : 'text-zinc-400 hover:text-white')
            }`}
          >
            <span>Todos</span>
            <span className="text-[10px] opacity-75">({flashcards.length})</span>
          </button>
        </div>

        {/* Search and Subject Filter */}
        <div className="flex items-center gap-3 flex-1 md:max-w-md">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Buscar flashcard..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full px-4 py-3 rounded-2xl text-xs font-bold border outline-none transition-all ${
                isLight 
                  ? 'bg-white border-zinc-200 text-zinc-900 focus:border-zinc-400' 
                  : 'bg-[#0f0f11] border-zinc-800 text-white focus:border-zinc-600'
              }`}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className={`px-4 py-3 rounded-2xl text-xs font-bold border outline-none cursor-pointer transition-all ${
              isLight 
                ? 'bg-white border-zinc-200 text-zinc-800' 
                : 'bg-[#0f0f11] border-zinc-800 text-zinc-200'
            }`}
          >
            <option value="all">Todas Matérias</option>
            {state.subjects.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* FLASHCARDS DECK GRID */}
      {allFiltered.length === 0 ? (
        <div className={`p-16 rounded-[2.5rem] border text-center flex flex-col items-center justify-center transition-all ${
          isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-[#0f0f11] border-zinc-800'
        }`}>
          {/* Card Deck Graphic Placeholder */}
          <div className="relative w-28 h-36 mb-6">
            <div className={`absolute inset-0 rounded-2xl border-2 border-dashed rotate-[-8deg] transition-transform ${
              isLight ? 'bg-zinc-100 border-zinc-300' : 'bg-zinc-800/40 border-zinc-700'
            }`} />
            <div className={`absolute inset-0 rounded-2xl border-2 border-dashed rotate-[6deg] transition-transform ${
              isLight ? 'bg-zinc-50 border-zinc-300' : 'bg-zinc-800/60 border-zinc-700'
            }`} />
            <div className={`absolute inset-0 rounded-2xl border flex flex-col items-center justify-center shadow-lg ${
              isLight ? 'bg-white border-zinc-200 text-zinc-400' : 'bg-zinc-900 border-zinc-700 text-zinc-500'
            }`}>
              <Layers size={36} className="mb-2" />
              <div className="w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            </div>
          </div>

          <h3 className={`text-lg font-black mb-1 ${isLight ? 'text-zinc-800' : 'text-white'}`}>
            {filterMode === 'today' ? 'Nenhum flashcard para revisar hoje!' : 'Nenhum flashcard encontrado'}
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm mb-6">
            {filterMode === 'today' 
              ? 'Bom trabalho! Quando os flashcards chegarem na data estipulada, eles reaparecerão automaticamente aqui.'
              : 'Crie seu primeiro flashcard para agendar e gerenciar suas revisões periódicas.'}
          </p>

          <button
            onClick={handleOpenCreate}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-md ${
              isMinimalist
                ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
                : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500 shadow-${primaryColor}-600/30`
            }`}
          >
            <Plus size={16} />
            <span>Adicionar Primeiro Flashcard</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allFiltered.map(card => {
            const isDue = card.nextReviewDate <= todayStr;
            const daysDiff = getDaysDiff(card.nextReviewDate);
            const subjectColor = state.subjectColors[card.subject || ''] || '#6366f1';

            return (
              <div
                key={card.id}
                className={`group relative rounded-[2rem] border transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 ${
                  isDue 
                    ? (isLight 
                        ? 'bg-white border-amber-300 ring-2 ring-amber-400/20' 
                        : 'bg-[#141416] border-amber-500/50 ring-1 ring-amber-500/20')
                    : (isLight 
                        ? 'bg-white border-zinc-200/90 hover:border-zinc-300' 
                        : 'bg-[#111113] border-zinc-800 hover:border-zinc-700')
                }`}
              >
                {/* Visual Card Header Accent */}
                <div 
                  className="h-2 w-full transition-all"
                  style={{ backgroundColor: card.subject ? subjectColor : '#8b5cf6' }}
                />

                <div className="p-6 flex-1 flex flex-col">
                  {/* Subject Tag & Due Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span 
                      className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider text-white"
                      style={{ backgroundColor: card.subject ? subjectColor : '#8b5cf6' }}
                    >
                      {card.subject || 'Geral'}
                    </span>

                    {isDue ? (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse">
                        <Clock size={12} />
                        Revisar Hoje
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800/80">
                        <Calendar size={12} />
                        Em {daysDiff} {daysDiff === 1 ? 'dia' : 'dias'}
                      </span>
                    )}
                  </div>

                  {/* FLASHCARD DESIGN BODY */}
                  <div className="my-2 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className={`text-base font-black leading-snug ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                        {card.title}
                      </h4>
                      {/* Visual Flashcard Mini Icon */}
                      <div className="shrink-0 p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800/60 text-zinc-400">
                        <Layers size={18} />
                      </div>
                    </div>

                    {card.description && (
                      <p className={`mt-2 text-xs line-clamp-3 leading-relaxed font-medium ${
                        isLight ? 'text-zinc-600' : 'text-zinc-400'
                      }`}>
                        {card.description}
                      </p>
                    )}
                  </div>

                  {/* INFO FOOTER */}
                  <div className="pt-4 mt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-medium text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar size={13} />
                      <span>Data: {formatDateDisplay(card.nextReviewDate)}</span>
                    </div>
                    {card.reviewCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                        {card.reviewCount}x revisado
                      </span>
                    )}
                  </div>
                </div>

                {/* ACTION BAR */}
                <div className={`p-4 border-t flex items-center justify-between gap-3 ${
                  isLight ? 'bg-zinc-50/70 border-zinc-100' : 'bg-zinc-900/30 border-zinc-800/60'
                }`}>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(card)}
                      className={`p-2 rounded-xl transition-colors ${
                        isLight ? 'hover:bg-zinc-200/70 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                      title="Editar"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteCard(card.id)}
                      className={`p-2 rounded-xl transition-colors text-zinc-400 hover:text-red-500 ${
                        isLight ? 'hover:bg-red-50' : 'hover:bg-red-500/10'
                      }`}
                      title="Excluir"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* CHECK BUTTON: Completes review & asks for next interval */}
                  <button
                    onClick={() => handleStartReview(card)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs tracking-wider uppercase transition-all shadow-md active:scale-95 ${
                      isDue
                        ? (isMinimalist 
                            ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
                            : `bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20`)
                        : (isLight 
                            ? 'bg-zinc-200/80 hover:bg-zinc-300 text-zinc-700' 
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200')
                    }`}
                  >
                    <Check size={16} strokeWidth={3} />
                    <span>{isDue ? 'Revisar' : 'Antecipar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: CREATE / EDIT FLASHCARD */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 relative animate-slide-in ${
            isLight ? 'bg-white border-zinc-200' : 'bg-[#0f0f11] border-zinc-800 text-white'
          }`}>
            <button
              onClick={() => setIsModalOpen(false)}
              className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${
                isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'
              }`}
            >
              <X size={20} />
            </button>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <Layers size={20} className={isLight ? 'text-zinc-600' : 'text-zinc-300'} />
                <h3 className="text-xl font-black">
                  {editingCard ? 'Editar Flashcard' : 'Novo Flashcard'}
                </h3>
              </div>
              <p className="text-xs text-zinc-500">
                Defina o nome do card e a data da primeira revisão.
              </p>
            </div>

            <form onSubmit={handleSaveCard} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                  Nome do Flashcard / Tópico *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Artigo 5º da CF, Fórmulas de Termodinâmica..."
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-bold border outline-none text-sm transition-all ${
                    isLight 
                      ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white focus:border-zinc-400' 
                      : 'bg-zinc-900 border-zinc-800 text-white focus:border-zinc-600'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                    Matéria
                  </label>
                  <select
                    value={cardSubject}
                    onChange={(e) => setCardSubject(e.target.value)}
                    className={`w-full p-4 rounded-2xl font-bold border outline-none text-sm ${
                      isLight 
                        ? 'bg-zinc-50 border-zinc-200 text-zinc-900' 
                        : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  >
                    {state.subjects.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                    Data da 1ª Revisão *
                  </label>
                  <input
                    type="date"
                    required
                    value={cardInitialDate}
                    onChange={(e) => setCardInitialDate(e.target.value)}
                    className={`w-full p-4 rounded-2xl font-bold border outline-none text-sm ${
                      isLight 
                        ? 'bg-zinc-50 border-zinc-200 text-zinc-900' 
                        : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                  Detalhes / Lembrete Adicional (Opcional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Observações rápidas, macetes ou links para reforçar a memória..."
                  value={cardDescription}
                  onChange={(e) => setCardDescription(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-medium border outline-none text-xs transition-all ${
                    isLight 
                      ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white focus:border-zinc-400' 
                      : 'bg-zinc-900 border-zinc-800 text-white focus:border-zinc-600'
                  }`}
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`flex-1 py-3.5 rounded-2xl font-bold text-xs border transition-colors ${
                    isLight ? 'border-zinc-200 text-zinc-600 hover:bg-zinc-100' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg transition-all ${
                    isMinimalist
                      ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
                      : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500 shadow-${primaryColor}-600/30`
                  }`}
                >
                  {editingCard ? 'Salvar Alterações' : 'Criar Flashcard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CHECKED REVIEW (ASK FOR NEXT INTERVAL IN DAYS) */}
      {reviewingCard && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 relative animate-slide-in ${
            isLight ? 'bg-white border-zinc-200' : 'bg-[#0f0f11] border-zinc-800 text-white'
          }`}>
            <button
              onClick={() => setReviewingCard(null)}
              className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${
                isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'
              }`}
            >
              <X size={20} />
            </button>

            {/* Visual Header with Success Check */}
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center mb-3">
                <CheckCircle2 size={36} />
              </div>
              <h3 className="text-xl font-black">
                Revisão Realizada!
              </h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                Card: <span className="font-bold text-zinc-800 dark:text-zinc-200">"{reviewingCard.title}"</span>
              </p>
            </div>

            {/* INTERVAL SELECTION */}
            <div className="space-y-4">
              <p className="text-xs font-bold text-center text-zinc-600 dark:text-zinc-400">
                Daqui a quantos dias será a próxima revisão?
              </p>

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-4 gap-2">
                {[1, 3, 7, 15].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDays(d)}
                    className={`py-3 rounded-2xl font-black text-xs transition-all border ${
                      customDays === d
                        ? (isMinimalist 
                            ? (isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white')
                            : `bg-${primaryColor}-600 text-white border-${primaryColor}-600 shadow-md shadow-${primaryColor}-600/20`)
                        : (isLight 
                            ? 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100' 
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800')
                    }`}
                  >
                    {d} {d === 1 ? 'dia' : 'dias'}
                  </button>
                ))}
              </div>

              {/* Custom Number Input */}
              <div className="flex items-center gap-3 pt-2">
                <span className="text-xs font-bold text-zinc-400">Ou digite:</span>
                <div className="flex-1 relative">
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={customDays}
                    onChange={(e) => setCustomDays(Math.max(1, parseInt(e.target.value) || 1))}
                    className={`w-full py-3 px-4 rounded-xl font-black text-center text-sm border outline-none ${
                      isLight 
                        ? 'bg-zinc-50 border-zinc-200 text-zinc-900' 
                        : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                    dias
                  </span>
                </div>
              </div>

              {/* Calculated Next Date Preview */}
              <div className={`p-4 rounded-2xl border text-center text-xs font-medium ${
                isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-600' : 'bg-zinc-900/60 border-zinc-800 text-zinc-400'
              }`}>
                O card sairá da lista de hoje e retornará em: {' '}
                <strong className={`font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  {(() => {
                    const d = new Date();
                    d.setDate(d.getDate() + (customDays || 1));
                    return formatDateDisplay(d.toISOString().split('T')[0]);
                  })()}
                </strong>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReviewingCard(null)}
                className={`flex-1 py-3.5 rounded-2xl font-bold text-xs border transition-colors ${
                  isLight ? 'border-zinc-200 text-zinc-600 hover:bg-zinc-100' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleConfirmReview(customDays)}
                className={`flex-1 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg transition-all ${
                  isMinimalist
                    ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
                    : `bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-600/30`
                }`}
              >
                Agendar & Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlashcardsView;
