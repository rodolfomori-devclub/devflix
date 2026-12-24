import { lessonDay, lessonTime } from './schedule';

export const guided = import.meta.env.MODE === 'demo' || (import.meta.env.DEV && !import.meta.env.VITE_GIOVANNA_API_URL);
const api = guided ? '' : import.meta.env.VITE_GIOVANNA_API_URL || 'https://chatbot-api-production-c3db.up.railway.app';

export function localReply(message, lessons, next) {
  const q = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\S+@\S+\.\S+|(?:\d[.\s()-]*){10,}|(?:senha|token|api[_ -]?key)\s*[:=]|\bsk-[a-z0-9_-]{14,}/.test(q)) {
    return { private: true, text: 'Retire os dados pessoais, senhas ou chaves e envie apenas a dúvida. Essa mensagem não foi enviada à IA.' };
  }
  if (/lembrete|calendario/.test(q)) {
    return { text: next ? 'Toque em **Próxima aula**, depois em **Salvar no calendário**. Abra o arquivo e confirme na sua agenda para receber o aviso 15 minutos antes.' : 'Não há outra aula agendada nesta turma.' };
  }
  if (/\baula\b/.test(q) && /quando|horas?|horario|que dia|data|comeca|proxima/.test(q)) {
    const id = q.match(/aula\s*(\d+|bonus)/)?.[1];
    const lesson = id ? lessons.find(item => Number(item.id) === (id === 'bonus' ? 5 : Number(id))) : next;
    if (!lesson?.start) return { text: 'Não encontrei essa data. Confira o cronograma da sua turma.' };
    return { text: '**Aula ' + lesson.id + '** · ' + lessonDay(lesson.start) + ' às ' + lessonTime(lesson.start) + ' (Brasília). Abra o cartão da aula na DevFlix para ver os detalhes.' };
  }
  if (/missao\s*(zero|0)/.test(q) && /como|onde|comec|fazer|ajuda|inicio|conclu/.test(q)) {
    return { text: 'Abra a **Missão Zero** e escolha uma cor diferente de `red`. Veja o fundo de Assistir mudar. Toque em **Concluir missão** para baixar seu código e definir o lembrete.' };
  }
  return null;
}

export async function streamReply(message, conversationId, signal, onText) {
  const context = 'DevFlix, turma atual. Missão Zero: trocar o background do botão Assistir em CSS. Responda em português, em poucos passos, sem presumir outro projeto. Dúvida do aluno: ';
  if (!guided && !conversationId && context.length + message.length <= 4000) message = context + message;
  const response = await fetch(api + '/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({ message, conversationId, specialist: 'geral' }),
    signal,
  });
  if (response.status === 429) throw new Error('LIMIT');
  if (!response.ok || !response.body) throw new Error('UNAVAILABLE');

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let reply = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? '\n' : value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const event = JSON.parse(line.slice(5));
        if (event.type === 'error') throw new Error(event.code || 'UNAVAILABLE');
        if (event.type === 'content') {
          reply += event.delta;
          onText(reply);
        }
        if (event.type === 'complete' && reply.trim()) return event.conversationId;
      }
      if (done) throw new Error('INTERRUPTED');
    }
  } finally {
    reader.releaseLock();
  }
}
