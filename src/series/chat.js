import { dateRange, lessonDay, lessonTime } from './schedule';

export const guided = import.meta.env.MODE === 'demo' || (import.meta.env.DEV && !import.meta.env.VITE_GIOVANNA_API_URL);
const api = guided ? '' : import.meta.env.VITE_GIOVANNA_API_URL || 'https://chatbot-api-production-c3db.up.railway.app';

export function eventDetails(lessons, entry, entering) {
  const classes = lessons.filter(item => item.start && Number(item.id) >= 1 && Number(item.id) <= 4);
  const first = classes.find(item => String(item.id) === '1');
  const when = lesson => lessonDay(lesson.start) + ' às ' + lessonTime(lesson.start);
  const schedule = classes.map(item => '**Aula ' + item.id + '** · ' + when(item)).join('\n');
  const action = !entry ? 'Na DevFlix, abra **Aulas** e escolha a aula que quer assistir.'
    : entering ? 'Toque em **' + entry.label + '** aqui embaixo para entrar agora.'
      : 'Toque em **' + entry.label + '** aqui embaixo e confirme em **Notificar-me**.';
  const start = entry && !entering && first
    ? ' A primeira é dia ' + dateRange(first.start, first.start) + ', às ' + lessonTime(first.start) + ' (horário de Brasília).' : '';
  return {
    schedule, action, entering, reminder: entry && !entering,
    access: 'As quatro aulas são **ao vivo no YouTube** com o Rodolfo.' + start + ' ' + action,
  };
}

export function localReply(message, lessons, next, event) {
  const q = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\S+@\S+\.\S+|(?:\d[.\s()-]*){10,}|(?:senha|token|api[_ -]?key)\s*[:=]|\bsk-[a-z0-9_-]{14,}/.test(q)) {
    return { private: true, text: 'Retire os dados pessoais, senhas ou chaves e envie apenas a dúvida. Essa mensagem não foi enviada à IA.' };
  }
  const id = q.match(/aula\s*(\d+|bonus)/)?.[1];
  const selected = id && lessons.find(item => Number(item.id) === (id === 'bonus' ? 5 : Number(id)));
  if (event) {
    const { schedule, access, action, entering, reminder } = event;
    if (/gravac|gravad|replay|repris|reassistir|assistir depois/.test(q)) return { text: 'Ainda não tenho confirmação de replay. Se conseguir, venha ao vivo pelo YouTube. ' + action };
    if (/certificado|sorteio/.test(q)) return { text: 'Ainda não tenho confirmação sobre isso. Assim que houver uma novidade, confira os avisos oficiais do evento.' };
    if (/\b(grupo|whatsapp|zap)\b/.test(q)) return { text: 'O grupo serve para receber avisos. Você também encontra o link na **DevFlix** e assiste pelo **YouTube**. ' + action };
    if (/\b(pdfs?|materiais|material de apoio|apostilas?)\b/.test(q)) return { text: 'Abra **Materiais de apoio** na DevFlix. Os arquivos aparecem conforme o Rodolfo libera cada um. Pode entrar na aula sem baixar nada.' };
    if (/missao\s*(zero|0)/.test(q) && /obrigator|precis|antes|tenho que|sem fazer/.test(q)) return { text: 'A Missão Zero é **opcional**. Você pode ir direto para a aula no YouTube e brincar com o código depois.' };
    if (/atrasad|atrasar|perdi o (inicio|comeco)/.test(q)) return { text: (entering ? action : 'Se chegar depois do início, abra a aula no YouTube mesmo assim.') + ' Acompanhe de onde o Rodolfo estiver. Pode deixar a Missão Zero para depois.' };
    if (/preciso instalar|tenho que instalar|baixar antes|quais ferramentas|instalar antes/.test(q)) return { text: 'Pode chegar à Aula 1 sem instalar nada. É só abrir o **YouTube**. Quando chegar a hora de programar, o Rodolfo vai mostrar as ferramentas.' };
    if (/nunca programei|iniciante|do zero|nao sei programar|pre.requisito/.test(q)) return { text: 'Pode vir mesmo se nunca escreveu uma linha de código. Na Aula 1, o Rodolfo mostra o resultado primeiro e depois explica como construir, passo a passo.' };
    if (/o que (?:vou|vamos|eu vou) aprender|como (?:vai ser|funciona) o evento|sobre o que (?:e|sao) as? aulas?/.test(q)) return { text: 'Você vai aprender a criar um projeto com programação e inteligência artificial. Na Aula 1, o Rodolfo mostra o resultado e as oportunidades da profissão antes de escrever a primeira linha de código.' };
    const programming = /\b(html|css|javascript|layout|meu site|tag|href|iframe|estilizar)\b|responsiv/.test(q);
    if (programming) return null;
    if (/\bcelular\b|(?:sem|nao tenho|precis[oa]) (?:de )?(?:um )?(?:pc|computador|notebook)\b/.test(q)) return { text: 'Dá pra assistir pelo **celular**, direto no YouTube. Para escrever o código junto com o Rodolfo, o ideal é usar um computador. Se só tiver o celular, venha acompanhar mesmo assim!' };
    if (/\b(gratis|gratuit[ao]s?|pag[ao]s?|pagar|preco|custa|valor do evento)\b/.test(q)) return { text: 'As quatro aulas do **Programador do Futuro** são gratuitas. Você pode assistir a todas ao vivo pelo YouTube.' };
    if (/lembrete|sininho|notificar|calendario/.test(q) && (reminder || entering)) return { text: entering ? action : action + ' Para receber os avisos do canal, inscreva-se e toque no sininho.' };
    const asksWhen = /\b(que horas?|horarios?|que dias?|quais (os )?dias|datas?|cronograma)\b|quando.*(comec|aulas|evento|live|vai ser)|aulas.*quando/.test(q);
    if (asksWhen && !/\baula\b/.test(q)) {
      return { text: schedule ? 'Ao vivo no **YouTube**.\n' + schedule + '\nHorário de Brasília. ' + action : access };
    }
    const asksWhere = /\b(onde|aonde|que site|qual site)\b/.test(q) && /aula|transmissao|live|evento|assist|vai ser|vao ser/.test(q);
    const asksAccess = /\b(link|zoom|plataforma|youtube|meet|presencial|ao vivo)\b|como .*?(assist|entrar|acess|particip)/.test(q);
    if (asksWhere || asksAccess) {
      if (id && Number(id) !== 1) {
        if (!selected?.start) return { text: 'Confira as aulas confirmadas em **Aulas** na DevFlix.' };
        return { text: 'Ao vivo no **YouTube**. A **Aula ' + selected.id + '** é dia ' + lessonDay(selected.start) + ' às ' + lessonTime(selected.start) + ' (Brasília). Na DevFlix, abra **Aulas** e escolha o cartão dessa aula.' };
      }
      return { text: access };
    }
  }
  if (/lembrete|calendario/.test(q)) {
    return { text: next ? 'Toque em **Próxima aula**, depois em **Salvar no calendário**. Abra o arquivo e confirme na sua agenda para receber o aviso 15 minutos antes.' : 'Não há outra aula agendada nesta turma.' };
  }
  if (/\baula\b/.test(q) && /quando|horas?|horario|que dia|data|comeca|proxima/.test(q)) {
    const lesson = id ? selected : next;
    if (!lesson?.start) return { text: 'Não encontrei essa data. Confira o cronograma da sua turma.' };
    return { text: '**Aula ' + lesson.id + '** · ' + lessonDay(lesson.start) + ' às ' + lessonTime(lesson.start) + ' (Brasília). Abra o cartão da aula na DevFlix para ver os detalhes.' };
  }
  if (/missao\s*(zero|0)/.test(q) && /como|onde|comec|fazer|ajuda|inicio|conclu/.test(q)) {
    return { text: 'Abra a **Missão Zero** e escolha uma cor diferente de `red`. Veja o fundo de Assistir mudar. Toque em **Concluir missão** para baixar seu código e definir o lembrete.' };
  }
  return null;
}

export async function streamReply(message, conversationId, signal, onText, event) {
  const context = event ? [
    'Você é Giovanna, assistente do Programador do Futuro com Rodolfo Mori (DEV23, janeiro de 2027).',
    'São quatro aulas gratuitas. ' + event.access,
    'Agenda de Brasília\n' + event.schedule,
    'A DevFlix reúne links e materiais. O grupo é para avisos. A transmissão é pelo YouTube, fora da área de membros.',
    'Dá para assistir pelo celular, sem instalar nada antes. Para praticar, prefira computador. Missão Zero (mudar o fundo do botão em CSS) e PDFs são opcionais.',
    'Na Aula 1 o Rodolfo mostra o resultado e as oportunidades antes do código. Acolha iniciantes e quem chegou tarde.',
    'Responda em português do Brasil, direto à dúvida, em poucas frases e sem assinatura. Use apenas informações confirmadas. Não invente links, projetos, replay, sorteio ou certificado.',
    'Pergunta do aluno\n',
  ].join('\n') : 'DevFlix, turma atual. Missão Zero: trocar o background do botão Assistir em CSS. Responda em português, em poucos passos, sem presumir outro projeto. Dúvida do aluno: ';
  if (!guided && (event || !conversationId) && context.length + message.length <= 4000) message = context + message;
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
