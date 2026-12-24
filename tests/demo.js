// Apenas "yarn dev --mode demo". Sem conexão com o Firebase da operação.
const lessons = ['Seu primeiro código', 'Do código à tela', 'Programando com IA', 'Seu projeto no ar'];
const instance = {
  name: 'Janeiro 2027',
  path: 'previa-2027',
  title: 'Programador do Futuro + IA',
  theme: 'series-2027',
  isPublished: true,
  bannerEnabled: false,
  banner: {},
  classDates: Object.fromEntries(lessons.map((_, i) => [`aula${i + 1}`, `2027-01-${11 + i}T20:00:00-03:00`])),
  classes: lessons.map((title, i) => ({ id: String(i + 1), title })),
  materials: [{ classId: '1', items: [{ title: 'Referência de CSS', type: 'link', url: 'https://developer.mozilla.org/pt-BR/docs/Web/CSS' }] }],
  headerButtonsConfig: {
    home: { enabled: true, label: 'Início' },
    materiais: { enabled: true, label: 'Materiais de apoio' },
    nossosAlunos: { enabled: true, label: 'Alunos transformados' },
    aiChat: { enabled: true, label: 'Giovanna' },
  },
};

const instances = new Map([[instance.path, instance]]);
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
