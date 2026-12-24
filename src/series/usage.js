const counter = cohort => 'devflix:pilot:' + cohort;

export function readUsage(cohort) {
  try {
    const raw = localStorage.getItem(counter(cohort));
    if (!raw) return { chats: 0, replies: 0 };
    const { chats, replies } = JSON.parse(raw);
    return Number.isSafeInteger(chats) && Number.isSafeInteger(replies) && chats >= 0 && replies >= chats
      ? { chats, replies } : null;
  } catch {
    return null;
  }
}

export function recordReply(cohort, first) {
  const counts = readUsage(cohort);
  if (!counts) return false;
  counts.chats += Number(first);
  counts.replies++;
  try {
    localStorage.setItem(counter(cohort), JSON.stringify(counts));
    return true;
  } catch {
    return false;
  }
}
