const timeZone = 'America/Sao_Paulo';
export const seriesDefaults = {
  title: 'Programador do Futuro + IA',
  subtitle: 'Crie seu primeiro projeto com programação e IA, mesmo que você nunca tenha escrito uma linha de código.',
  headerButtonsConfig: {
    home: { enabled: true, label: 'Início' },
    materiais: { enabled: true, label: 'Materiais de apoio' },
  },
  classes: ['Seu primeiro código', 'Do código à tela', 'Programando com IA', 'Seu projeto no ar']
    .map((title, index) => ({ id: String(index + 1), title, videoLink: '', coverImage: '' })),
};
const day = new Intl.DateTimeFormat('pt-BR', { timeZone, day: 'numeric', month: 'short' });
const range = new Intl.DateTimeFormat('pt-BR', { timeZone, day: 'numeric', month: 'long' });
const hour = new Intl.DateTimeFormat('pt-BR', { timeZone, hour: '2-digit', minute: '2-digit' });
export const lessonTime = date => hour.format(date).replace(/:00$/, 'h');
export const lessonDay = date => day.format(date).replace(' de ', ' ').replace('.', '');
export const dateRange = (a, b) => range.formatRange(a, b).replace(/\s*[–-]\s*/, ' a ');

export const fromBrasilia = value => value ? new Date(value + '-03:00').toISOString() : '';
export function toBrasilia(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - 3 * 3600000).toISOString().slice(0, 16);
}

export function getSchedule({ classes, classDates }) {
  return (classes || []).map(course => {
    const key = String(course.id) === '5' ? 'aulaBonus' : 'aula' + course.id;
    const start = Date.parse(classDates?.[key]);
    return { ...course, start: Number.isFinite(start) ? start : null };
  }).sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity));
}

export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const pad = n => String(Math.floor(n)).padStart(2, '0');
  const days = Math.floor(s / 86400);
  return (days ? days + 'd ' : '') + pad(s / 3600 % 24) + 'h ' + pad(s / 60 % 60) + 'm ' + pad(s % 60) + 's';
}

export function firstLessonWindow(lesson, now) {
  if (!lesson?.start || !/^https:\/\/(?:[\w-]+\.)*(?:youtube\.com|youtu\.be)\//i.test(lesson.videoLink)) return null;
  const { start } = lesson;
  const doors = start - 15 * 60000;
  const late = start + 30 * 60000;
  const end = Date.parse(lesson.end);
  // Sem fim confirmado, preserve a sala até a virada do dia em Brasília.
  const until = end > start ? end : Date.parse(fromBrasilia(toBrasilia(start).slice(0, 10) + 'T00:00')) + 86400000;
  if (now >= until) return null;
  if (now < doors) return { entering: false, change: doors, label: 'Ativar lembrete no YouTube',
    text: 'Comece do zero com o Rodolfo. Dá pra assistir pelo celular, sem instalar nada. No YouTube, toque em “Notificar-me”.' };
  if (now < start) return { entering: true, change: start, label: 'Entrar na Aula 1',
    text: 'A primeira aula começa às ' + lessonTime(start) + ' de Brasília. Já pode entrar pelo celular ou computador.' };
  return { entering: true, live: end > start, change: now < late ? Math.min(late, until) : until, label: 'Assistir à Aula 1',
    text: now < late ? 'A primeira aula começou. Entre direto pelo YouTube e acompanhe com o Rodolfo.'
      : 'Chegou agora? Entre na Aula 1 e acompanhe com a turma. Não precisa fazer a Missão Zero antes.' };
}

export function calendarLink(lesson, path) {
  const stamp = date => new Date(date).toISOString().replace(/[-:]|\.\d+/g, '');
  const page = new URL('/' + path, window.location.origin);
  if (/^https?:\/\//i.test(lesson.videoLink) && URL.canParse(lesson.videoLink)) page.href = lesson.videoLink;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DevClub//DevFlix//PT-BR', 'BEGIN:VEVENT',
    'UID:' + encodeURIComponent(path) + '-' + lesson.id + '@devflix.devclub.com.br',
    'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(lesson.start),
    'SUMMARY:DevFlix - Aula ' + lesson.id + ' - ' + lesson.title.replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, ' '),
    'URL:' + page.href, 'DESCRIPTION:' + page.href,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:A aula começa em 15 minutos.',
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ];
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'));
}
