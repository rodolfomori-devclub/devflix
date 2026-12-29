import { lessonDay, lessonTime } from './schedule';

export const guided = import.meta.env.MODE === 'demo' || (import.meta.env.DEV && !import.meta.env.VITE_GIOVANNA_API_URL);
const api = guided ? '' : import.meta.env.VITE_GIOVANNA_API_URL || 'https://chatbot-api-production-c3db.up.railway.app';

export function localReply(message, lessons, next, entry, entering) {
  const q = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\S+@\S+\.\S+|(?:\d[.\s()-]*){10,}|(?:senha|token|api[_ -]?key)\s*[:=]|\bsk-[a-z0-9_-]{14,}/.test(q)) {
    return { private: true, text: 'Retire os dados pessoais, senhas ou chaves e envie apenas a dúvida. Essa mensagem não foi enviada à IA.' };
  }
  if (entry) {
    if (/atras|perdi o (inicio|comeco)/.test(q)) return { text: 'Entre direto na **Aula 1** pelo YouTube e acompanhe de onde estiver. Pode deixar a Missão Zero para depois.' };
    if (/sem (pc|computador)|(?:assistir|acompanhar|entrar|comecar).*celular/.test(q)) return { text: 'Pode assistir pelo celular. Para praticar junto com o Rodolfo, o ideal é ter um computador. Se estiver sem um, venha assistir mesmo assim.' };
    if (/preciso instalar|baixar antes|quais ferramentas|instalar antes/.test(q)) return { text: 'Não precisa instalar nada antes da Aula 1. Abra a transmissão no YouTube. O Rodolfo explica as ferramentas na hora da prática.' };
    if (/nunca programei|iniciante|do zero/.test(q)) return { text: 'Sim! A primeira aula começa do zero. O Rodolfo vai mostrar o resultado e explicar as oportunidades antes de escrever código.' };
    if (/lembrete|sininho|notificar|calendario/.test(q)) return { text: entering
      ? 'A sala já está aberta. Use o botão da Aula 1 aqui embaixo para entrar pelo YouTube.'
      : 'Toque em **Ativar lembrete no YouTube** e confirme em **Notificar-me** na transmissão. Para receber avisos do canal, inscreva-se e toque no sininho. Também dá para adicionar a aula ao calendário na capa.' };
    if (/quando sao as aulas|datas das aulas|cronograma/.test(q)) return { text: lessons.filter(item => item.start).map(item =>
      '**Aula ' + item.id + '** · ' + lessonDay(item.start) + ' às ' + lessonTime(item.start)).join('\n') + '\nHorário de Brasília.' };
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
