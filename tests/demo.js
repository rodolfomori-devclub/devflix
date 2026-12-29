// Apenas "yarn dev --mode demo". Sem conexão com o Firebase da operação.
import { seriesDefaults } from '../src/series/schedule.js';

const instance = {
  name: 'Janeiro 2027',
  path: 'previa-2027',
  ...seriesDefaults,
  theme: 'series-2027',
  isPublished: true,
  bannerEnabled: false,
  banner: {},
  classDates: Object.fromEntries(seriesDefaults.classes.map((_, i) => [`aula${i + 1}`, `2027-01-${11 + i}T20:00:00-03:00`])),
  materials: [{ classId: '1', items: [{ title: 'Referência de CSS', type: 'link', url: 'https://developer.mozilla.org/pt-BR/docs/Web/CSS' }] }],
  headerButtonsConfig: {
    home: { enabled: true, label: 'Início' },
    materiais: { enabled: true, label: 'Materiais de apoio' },
    nossosAlunos: { enabled: true, label: 'Alunos transformados' },
    aiChat: { enabled: true, label: 'Giovanna' },
  },
};

// Horários de Brasília para ensaiar a troca de chamadas sem alterar a turma.
const moment = new URLSearchParams(location.search).get('hora');
const previewTime = ['19:44', '19:45', '20:00', '20:30', '23:00'].includes(moment)
  ? Date.parse('2027-01-11T' + moment + ':00-03:00') : null;
const january = {
  ...instance, path: 'dev23-27', theme: 'classic', previewTime,
  scheduleStartData: [
    ['O que é um bug?', 'Um botão que envia o mesmo pedido duas vezes pode ser um bug. Como você testaria esse botão?'],
    ['Como funciona uma calculadora?', 'Você informa dois números, escolhe uma operação e vê o resultado. Esse é um exemplo de entrada, processamento e saída.'],
    ['Como pedir ajuda à IA?', 'Conte o que você tentou e o que aconteceu. Peça uma pista por vez, sem enviar senhas ou dados pessoais.'],
    ['Como me preparar?', 'Você pode assistir pelo celular. Se tiver um computador por perto, use-o para praticar junto com o Rodolfo.'],
  ].map(([title, description], index) => ({ id: index + 1, title, description })),
  classes: instance.classes.map(lesson => lesson.id === '1'
    ? { ...lesson, videoLink: 'https://youtube.com/live/anIusIa7yb4', end: '2027-01-11T22:30:00-03:00' }
    : lesson),
};

const instances = new Map([
  [instance.path, instance],
  [january.path, january],
]);

export const getFirestore = () => null;
export const getStorage = () => null;
export const collection = (_, name) => name;
export const doc = (_, id) => id;
export const where = (key, op, value) => ({ key, value });
export const query = (name, filter) => ({ name, filter });
export const getDoc = id => ({ id, exists: () => instances.has(id), data: () => instances.get(id) });
export const getDocs = target => {
  const docs = [];
  if ((target.name || target) === 'devflix-instances') {
    const filter = target.filter;
    for (const [id, row] of instances) {
      if (!filter || row[filter.key] === filter.value) docs.push(getDoc(id));
    }
  }
  return { docs, empty: !docs.length };
};
export const updateDoc = (id, fields) => Object.assign(instances.get(id), fields);
export const addDoc = (_, data) => {
  instances.set(data.path, data);
  return { id: data.path };
};
export const serverTimestamp = () => new Date();
export const Timestamp = { now: serverTimestamp };
function unavailable() {
  throw new Error('Ação indisponível na prévia local.');
}
export {
  unavailable as deleteDoc, unavailable as onSnapshot, unavailable as ref,
  unavailable as uploadBytes, unavailable as getDownloadURL,
};
