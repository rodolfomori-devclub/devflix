// Respostas revisadas do piloto. Sem acesso a modelos ou persistência das perguntas.
function reply(message) {
  const q = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/senha|credencia|segredo|api.key|token/.test(q)) return 'Não envie senhas ou chaves. Para te ajudar, só preciso do trecho de código que deu erro, sem dados pessoais.';
  if (/aula|lembrete|horario|quando/.test(q)) return 'Confira a data na DevFlix. Use **Próxima aula**, baixe o lembrete e confirme a inclusão no seu calendário. Eu não consigo verificar sua agenda.';
  if (/#botao/.test(q)) return 'Se o botão usa `class="botao"`, troque `#botao` por `.botao`. O ponto seleciona a classe e o sinal # procura um ID.\n\n```css\n.botao { background: green; }\n```';
  if (/branc|letra|texto|color:/.test(q)) return 'O texto continua branco porque `color: white` define a cor das letras. Na Missão Zero, escolha **purple** para mudar o fundo. Repare que só o valor de `background` muda.';
  if (/javascript|clique|clicar|\bjs\b/.test(q)) return 'Fora da missão, coloque este trecho em um arquivo HTML. Abra o arquivo e toque em Assistir. O texto do botão vai mudar.\n\n```html\n<button class="botao">Assistir</button>\n<script>\n  const botao = document.querySelector(".botao")\n  botao.onclick = () => { botao.textContent = "Play!" }\n</script>\n```';
  if (/css|cor|background|estilo/.test(q)) return 'Confira se o HTML tem `class="botao"` e o CSS usa `.botao` com um ponto. Teste este fundo verde.\n\n```css\n.botao {\n  background: green;\n  color: white;\n}\n```\n\nNa Missão Zero, basta tocar em **green**.';
  if (/erro|falh/.test(q)) return 'Qual mensagem de erro apareceu? Copie apenas o trecho relevante do código e a mensagem, sem senhas ou dados pessoais.';
  if (/missao|botao|celular|inici|comec|program|^oi\b|^ola\b/.test(q)) return 'Abra a **Missão Zero** aqui mesmo pelo celular. Escolha `blue`, `purple` ou `green`. Veja o fundo de Assistir mudar e toque em **Concluir missão**.';
  return 'Nesta prévia, posso te guiar na Missão Zero. Tente perguntar **por que o texto continua branco** ou **como fazer o botão responder ao clique**.';
}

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
  for (const delta of reply(data.message).match(/[\s\S]{1,9}/g)) {
    await new Promise(resolve => setTimeout(resolve, 34));
    if (res.destroyed) return;
    send({ type: 'content', delta });
  }
  send({ type: 'complete', conversationId });
  res.end();
}
