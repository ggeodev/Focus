import { NoteTemplate } from '../types';
import { escapeHtml } from './richText';

export interface BuiltinTemplate extends NoteTemplate {
  icon: 'blank' | 'cornell' | 'lesson' | 'error' | 'feynman' | 'onepage' | 'checklist' | 'journal' | 'compare' | 'book';
  builtin: true;
}

const P = '<p><br></p>';
const LI = '<li><br></li>';
const TODO = (items: string[]) =>
  `<ul class="todo">${items.map(t => `<li data-done="false">${t}</li>`).join('')}</ul>`;
const HEAD = '<p><strong>Matéria:</strong> {{materia}} &nbsp;·&nbsp; <strong>Tópico:</strong> {{topico}} &nbsp;·&nbsp; <strong>Data:</strong> {{data}}</p>';

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: 'blank', icon: 'blank', builtin: true, name: 'Em branco',
    description: 'Página livre, do jeito que você quiser.',
    content: P,
  },
  {
    id: 'cornell', icon: 'cornell', builtin: true, name: 'Cornell',
    description: 'Pistas à esquerda, anotações à direita e resumo no rodapé.',
    content: `${HEAD}<table class="cornell"><tbody>
<tr><th>Pistas e perguntas</th><th>Anotações da aula</th></tr>
<tr><td>${P}</td><td>${P}</td></tr>
<tr><th colspan="2">Resumo (escreva depois, com as suas palavras)</th></tr>
<tr><td colspan="2">${P}</td></tr>
</tbody></table>${P}`,
  },
  {
    id: 'aula', icon: 'lesson', builtin: true, name: 'Resumo de aula',
    description: 'Objetivo, conceitos-chave, exemplos, dúvidas e o que revisar.',
    content: `${HEAD}<h2>Objetivo da aula</h2>${P}<h2>Conceitos-chave</h2><ul>${LI}${LI}${LI}</ul><h2>Exemplos</h2>${P}<h2>Dúvidas</h2>${TODO(['<br>'])}<h2>Para revisar depois</h2>${TODO(['<br>'])}`,
  },
  {
    id: 'questao-errada', icon: 'error', builtin: true, name: 'Caderno de erros',
    description: 'Para transformar uma questão errada em aprendizado.',
    content: `${HEAD}<h2>Enunciado</h2>${P}<h2>O que eu marquei</h2>${P}<h2>Gabarito e justificativa</h2>${P}<h2>Por que errei?</h2>${TODO(['Não li com atenção', 'Não sabia o conteúdo', 'Caí em pegadinha', 'Confundi conceitos parecidos', 'Chutei', 'Faltou tempo'])}<h2>Regra para não errar mais</h2><blockquote>${P}</blockquote>`,
  },
  {
    id: 'feynman', icon: 'feynman', builtin: true, name: 'Método Feynman',
    description: 'Explique como se ensinasse a alguém e ache onde trava.',
    content: `${HEAD}<h2>Explique com palavras simples</h2>${P}<h2>Onde eu travei</h2>${P}<h2>Voltei ao material e descobri</h2>${P}<h2>Analogia ou exemplo do dia a dia</h2>${P}`,
  },
  {
    id: 'um-pagina', icon: 'onepage', builtin: true, name: 'Revisão de 1 página',
    description: 'Fórmulas, regras, palavras-chave e erros comuns num só lugar.',
    content: `${HEAD}<h2>Regras e fórmulas</h2><ul>${LI}${LI}</ul><h2>Palavras-chave</h2>${P}<h2>Erros comuns</h2><ul>${LI}${LI}</ul><h2>Macetes e mnemônicos</h2>${P}`,
  },
  {
    id: 'comparativo', icon: 'compare', builtin: true, name: 'Quadro comparativo',
    description: 'Compare conceitos lado a lado (ótimo para Direito).',
    content: `${HEAD}<table class="compare"><tbody>
<tr><th>Critério</th><th>Conceito A</th><th>Conceito B</th></tr>
<tr><td>${P}</td><td>${P}</td><td>${P}</td></tr>
<tr><td>${P}</td><td>${P}</td><td>${P}</td></tr>
<tr><td>${P}</td><td>${P}</td><td>${P}</td></tr>
</tbody></table>${P}`,
  },
  {
    id: 'checklist-prova', icon: 'checklist', builtin: true, name: 'Checklist da prova',
    description: 'Tudo o que precisa estar pronto antes do dia.',
    content: `<h2>Conteúdo para fechar</h2>${TODO(['<br>'])}<h2>Simulados e questões</h2>${TODO(['<br>'])}<h2>Logística</h2>${TODO(['Documento e caneta', 'Local e horário conferidos', 'Roteiro de ida definido'])}`,
  },
  {
    id: 'diario', icon: 'journal', builtin: true, name: 'Diário de estudo',
    description: 'Como foi o dia: energia, foco, o que funcionou e o que ajustar.',
    content: `<p><strong>{{data}}</strong></p><h2>Energia e foco hoje</h2>${P}<h2>O que estudei</h2><ul>${LI}</ul><h2>O que funcionou</h2>${P}<h2>O que ajustar amanhã</h2>${P}`,
  },
  {
    id: 'fichamento', icon: 'book', builtin: true, name: 'Fichamento',
    description: 'Referência, ideia central, citações e a sua crítica.',
    content: `<h2>Referência</h2>${P}<h2>Ideia central</h2>${P}<h2>Trechos importantes</h2><blockquote>${P}</blockquote><h2>Minha crítica e conexões</h2>${P}`,
  },
];

/** Troca {{materia}}, {{topico}} e {{data}} (valores escapados) e remove o que não foi preenchido. */
export const fillTemplate = (
  html: string,
  vars: { materia?: string; topico?: string; data?: string }
): string => {
  const data = vars.data ?? new Date().toLocaleDateString('pt-BR');
  let out = html
    .replace(/\{\{materia\}\}/g, escapeHtml(vars.materia || '—'))
    .replace(/\{\{topico\}\}/g, escapeHtml(vars.topico || '—'))
    .replace(/\{\{data\}\}/g, escapeHtml(data));
  return out;
};
