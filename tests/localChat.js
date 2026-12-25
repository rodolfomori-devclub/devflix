import { previewReply } from '../src/series/preview.js';

export async function localChat(req, res) {
  if (req.method !== 'POST') return res.writeHead(405).end();
  let raw = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 32000) return res.writeHead(413).end();
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return res.writeHead(400).end();
  }
  if (typeof data?.message !== 'string' || !data.message.trim() || data.message.length > 4000) {
    return res.writeHead(400).end();
  }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
  const send = event => res.write('data: ' + JSON.stringify(event) + '\n\n');
  const conversationId = 'previa';
  send({ type: 'start', conversationId });
  for (const delta of previewReply(data.message).match(/[\s\S]{1,9}/g)) {
    await new Promise(resolve => setTimeout(resolve, 34));
    if (res.destroyed) return;
    send({ type: 'content', delta });
  }
  send({ type: 'complete', conversationId });
  res.end();
}
