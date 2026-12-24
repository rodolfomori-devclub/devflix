export const colors = ['red', 'blue', 'purple', 'green'];

const endpoint = import.meta.env.PROD
  ? 'https://api-production-73f90.up.railway.app/api/events/track'
  : import.meta.env.VITE_ORACULO_TEST;

export function visitorFor(cohort) {
  try {
    const key = localStorage.getItem('devflix:oraculo:' + cohort);
    return /^vk_[a-f0-9-]{36}$/.test(key) ? key : '';
  } catch {
    return '';
  }
}

export function recordView(visitorKey, path, view) {
  if (!endpoint || !visitorKey || !view) return;
  const blockId = path.slice(0, 79 - view.length) + ':' + view;
  const id = 'devflix:view:' + visitorKey + ':' + blockId;
  try {
    if (sessionStorage.getItem(id)) return;
    sessionStorage.setItem(id, '1');
  } catch {
    return;
  }
  fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'page_view', channelSlug: 'devflix', visitorKey, blockKind: 'devflix', blockId }),
    keepalive: true,
  }).then(response => {
    if (!response.ok) throw new Error('Falha no registro de visualização');
  }).catch(() => {
    try { sessionStorage.removeItem(id); }
    catch { return false; }
  });
}

export function readProgress(key) {
  try {
    const value = localStorage.getItem(key);
    return colors.includes(value) && value !== 'red' ? value : null;
  } catch {
    return null;
  }
}
