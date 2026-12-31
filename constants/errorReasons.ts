export type ErrorReasonId = 'attention' | 'gap' | 'trap' | 'confused' | 'guess' | 'time';

export interface ErrorReason {
  id: ErrorReasonId;
  label: string;
  short: string;
  tip: string;      // o que fazer a respeito
  color: string;    // hex
}

/** Por que errei? Cada erro pode ser classificado (opcional) para o app mostrar o padrão. */
export const ERROR_REASONS: ErrorReason[] = [
  { id: 'gap', label: 'Não sabia o conteúdo', short: 'Lacuna', color: '#ef4444',
    tip: 'Volte à teoria desse tópico, faça resumo e marque uma revisão curta.' },
  { id: 'attention', label: 'Falta de atenção', short: 'Atenção', color: '#f59e0b',
    tip: 'Releia o enunciado, sublinhe negações ("exceto", "incorreto") e confira antes de marcar.' },
  { id: 'trap', label: 'Caí em pegadinha', short: 'Pegadinha', color: '#a855f7',
    tip: 'Anote o padrão da pegadinha no caderno de erros e treine questões da mesma banca.' },
  { id: 'confused', label: 'Confundi conceitos', short: 'Confusão', color: '#0ea5e9',
    tip: 'Monte um quadro comparativo dos conceitos parecidos e revise-o com frequência.' },
  { id: 'guess', label: 'Chutei', short: 'Chute', color: '#64748b',
    tip: 'Chute é sinal de lacuna: estude o ponto e só marque quando tiver base.' },
  { id: 'time', label: 'Faltou tempo', short: 'Tempo', color: '#14b8a6',
    tip: 'Treine em bloco com cronômetro e defina um tempo máximo por questão.' },
];

export const ERROR_REASON_BY_ID: Record<ErrorReasonId, ErrorReason> =
  Object.fromEntries(ERROR_REASONS.map(r => [r.id, r])) as Record<ErrorReasonId, ErrorReason>;

export const isErrorReasonId = (v: unknown): v is ErrorReasonId =>
  typeof v === 'string' && v in ERROR_REASON_BY_ID;
