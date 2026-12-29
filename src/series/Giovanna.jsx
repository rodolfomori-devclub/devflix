import { useEffect, useRef, useState } from 'react';
import Dialog from './Dialog';
import Icon from './Icon';
import Scene from './Scene';
import { recordReply } from './usage';
import { eventDetails, guided, streamReply, localReply } from './chat';
import { lessonDay, lessonTime } from './schedule';

function Reply({ text }) {
  return text.split(/(```[\s\S]*?```|\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      return <pre key={index}><code>{part.slice(3, -3).replace(/^\w*\n/, '')}</code></pre>;
    }
    if (part.startsWith('**') && part.endsWith('**')) return <b key={index}>{part.slice(2, -2)}</b>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
    return part;
  });
}

const demo = import.meta.env.DEV && import.meta.env.MODE === 'demo';
const invitation = 'Bora criar seu primeiro botão comigo?';
const missionCaptions = [
  { until: 1.91, text: 'Oi, eu sou a Giovanna.' },
  { until: 4.53, text: 'Vem cá, escolhe uma cor pra esse botão.' },
  { until: 6.43, text: 'Eu quero te mostrar o que acontece' },
  { until: Infinity, text: 'quando você muda uma palavrinha no código.' },
];

const welcomeCaptions = [
  { until: 1.8, text: 'Oi! Eu sou a Giovanna,' },
  { until: 4.37, text: 'a inteligência artificial do DevClub.' },
  { until: 5.8, text: 'Vou estar com você' },
  { until: 8.4, text: 'nas quatro aulas do Programador do Futuro.' },
  { until: 11.36, text: 'Se pintar uma dúvida, é só me chamar aqui.' },
  { until: 13.95, text: 'Agora, toca no botão aqui embaixo.' },
  { until: 17.1, text: 'Lá no YouTube, ativa o lembrete da primeira aula' },
  { until: 18.9, text: 'e liga o sininho do canal.' },
  { until: 20.94, text: 'Segunda, às oito da noite,' },
  { until: 22.8, text: 'eu e o Rodolfo te esperamos.' },
  { until: Infinity, text: 'Combinado?' },
];

export default function Giovanna({ open, close, saved, mission, lessons, next, remind, welcome, cohort, previewReply, dev23, entry, entering }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const conversation = useRef(null);
  const request = useRef(null);
  const thread = useRef(null);
  const input = useRef(null);
  const video = useRef(null);
  const mic = useRef(null);
  const heard = useRef(false);
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState('');
  const [notice, setNotice] = useState('');
  const captions = entry ? welcomeCaptions : missionCaptions;
  const introKey = entry ? null : 'devflix:intro:serenity:' + cohort;
  const autoStart = welcome === 'replay' || Boolean(entry && !entering && !messages.length && !error);
  const started = messages.length > 0 && !caption;

  function silence() {
    video.current?.pause();
    setCaption('');
  }

  function play() {
    const clip = video.current;
    clip.muted = false;
    clip.currentTime = 0;
    setNotice('');
    clip.play().catch(err => {
      if (err.name !== 'NotAllowedError' || clip !== video.current) throw err;
      clip.muted = true;
      return clip.play();
    }).catch(err => {
      if (clip === video.current && err.name !== 'AbortError') setNotice('Toque em Ouvir apresentação ou continue por texto.');
    });
  }

  useEffect(() => {
    if (!open) return;
    const clip = video.current;
    setNotice('');
    if (autoStart) play();
    else if (introKey && welcome && !saved && !conversation.current && !heard.current) {
      try {
        heard.current = localStorage.getItem(introKey) === '1';
      } catch {
        setNotice('O progresso fica apenas nesta sessão.');
      }
      if (!heard.current) play();
    }
    return () => {
      clip.pause();
      setCaption('');
    };
  }, [open, autoStart, welcome, saved, introKey]);

  useEffect(() => {
    if (!open) return;
    return () => {
      request.current?.abort('stop');
      const recognition = mic.current;
      mic.current = null;
      recognition?.abort();
      setListening(false);
    };
  }, [open]);

  function dictate() {
    if (mic.current) {
      mic.current.stop();
      return;
    }
    silence();
    const Recognition = Reflect.get(window, 'SpeechRecognition') || Reflect.get(window, 'webkitSpeechRecognition');
    if (!Recognition) {
      setNotice('Ditado indisponível aqui. Use o microfone do teclado ou digite.');
      input.current.focus();
      return;
    }
    try {
      const recognition = new Recognition();
      mic.current = recognition;
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = event => {
        if (mic.current !== recognition) return;
        const text = event.results[0][0].transcript.trim();
        setDraft(before => [before.trimEnd(), text].filter(Boolean).join(' ').slice(0, 4000));
        setNotice('Confira o texto antes de enviar.');
      };
      recognition.onerror = event => {
        if (mic.current !== recognition) return;
        setNotice(event.error === 'not-allowed' ? 'Microfone bloqueado. Você pode digitar.' : 'Não consegui ouvir. Tente de novo ou digite.');
        setListening(false);
        mic.current = null;
      };
      recognition.onend = () => {
        if (mic.current !== recognition) return;
        mic.current = null;
        setListening(false);
        input.current?.focus();
      };
      setNotice('');
      setListening(true);
      recognition.start();
    } catch {
      mic.current = null;
      setListening(false);
      setNotice('O microfone não abriu. Você pode digitar.');
    }
  }

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [open, reply, messages, error]);
  useEffect(() => {
    if (open && !welcome && window.matchMedia('(pointer:fine)').matches) input.current?.focus();
  }, [open, welcome]);

  async function ask(question) {
    const text = question.trim();
    if (!text || request.current || mic.current) return;
    silence();
    setNotice('');
    const event = dev23 && eventDetails(lessons, entry, entering);
    const local = localReply(text, lessons, next, event) || (previewReply && { private: false, text: previewReply(text) });
    if (local) {
      setMessages(items => [...items, ...(local.private ? [] : [{ text, mine: true }]), { text: local.text }]);
      setDraft('');
      setError('');
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort('timeout'), 90000);
    setBusy(true);
    setDraft('');
    setError('');
    let answer = '';
    setMessages(items => [...items, { text, mine: true }]);
    try {
      const first = !conversation.current;
      conversation.current = await streamReply(text, conversation.current, controller.signal, content => {
        answer = content;
        setReply(content);
      }, event);
      if (demo && !recordReply(cohort, first)) setNotice('O navegador bloqueou o contador local.');
      setMessages(items => [...items, { text: answer }]);
    } catch (err) {
      setDraft(text);
      setMessages(items => items.slice(0, -1));
      if (controller.signal.reason === 'stop') setError('Resposta interrompida. Você pode editar e reenviar a pergunta.');
      else if (err.message === 'LIMIT' || err.message === 'RATE_LIMIT') setError('Limite de mensagens atingido. Tente de novo em alguns minutos.');
      else setError('A conexão com a Giovanna falhou. Sua pergunta está aqui para você tentar de novo.');
    } finally {
      clearTimeout(timer);
      setReply('');
      setBusy(false);
      request.current = null;
      input.current?.focus();
    }
  }

  if (!open) return null;
  const questions = entering
    ? ['Onde assisto às aulas?', 'Cheguei atrasado, e agora?', 'Posso assistir pelo celular?', 'Preciso instalar algo?']
    : ['Onde assisto às aulas?', 'Posso assistir pelo celular?', 'Preciso instalar algo?', 'Nunca programei. Vou conseguir?', 'Como ativo o lembrete?', 'Quando são as aulas?'];
  const headline = entering ? 'Pode entrar na Aula 1 agora.' : entry ? 'Como posso te ajudar na primeira aula?' : saved ? 'Você concluiu a Missão Zero!' : invitation;
  return (
    <Dialog variant="chat" close={close}>
      <Scene title side={started} active={Boolean(caption) || listening || busy} color={saved || 'green'}
        controls={!entering && <button className="introControl" disabled={listening || busy} onClick={caption ? silence : play}
          aria-label={caption ? 'Pular apresentação' : 'Ouvir apresentação'}>
          <Icon name={caption ? 'stop' : 'volume'} /><span>{caption ? 'Pular' : 'Ouvir apresentação'}</span>
        </button>}>
        <video ref={video} preload="none" playsInline src={entry ? '/series/giovanna-dev23.mp4' : '/series/giovanna.mp4'} poster="/series/giovanna.jpg"
          style={{ opacity: caption ? 1 : 0 }}
          onVolumeChange={event => setMuted(event.currentTarget.muted)}
          onError={() => { setCaption(''); setNotice('Vídeo indisponível. Você pode continuar por texto.'); }}
          onPlaying={({ currentTarget: clip }) => {
            setMuted(clip.muted);
            setCaption(captions[0].text);
            if (!introKey) return;
            heard.current = true;
            try { localStorage.setItem(introKey, '1'); }
            catch { setNotice('Você pode ouvir a apresentação de novo ao recarregar.'); }
          }}
          onTimeUpdate={({ currentTarget: clip }) => {
            if (!clip.paused) setCaption(captions.find(cue => clip.currentTime < cue.until).text);
          }}
          onPause={() => setCaption('')} onEnded={() => setCaption('')} />
      </Scene>
      <div className={'gioConsole' + (started ? ' conversation' : '')}>
        {(!started || caption) && <div className="gioHeadline">
          {caption && muted ? <button className="btn soft" onClick={() => { video.current.muted = false; }}>
            <Icon name="volume" />Ativar som
          </button> : <div className={'voiceBars' + (caption || listening ? ' playing' : '')} aria-hidden="true">
            {[6,10,18,8,14,24,12,30,19,10,23,15,7,12,6].map((h, i) => <i key={i} style={{ height: h, animationDelay: -i * .17 + 's' }} />)}
          </div>}
          <h2 aria-live="polite">{caption || headline}</h2>
        </div>}
        <div hidden={Boolean(caption)} ref={thread} id="thread" role="log" aria-label="Conversa com Giovanna">
          {messages.map(({ text, mine }, index) => <div key={index} className={mine ? 'speech me' : 'speech'}>{mine ? text : <Reply text={text} />}</div>)}
          {busy && <div className="speech" aria-busy="true">{reply ? <Reply text={reply} /> : 'Escrevendo…'}</div>}
          {error && <div role="alert">{error}</div>}
        </div>
        <div id="chips" onClickCapture={silence}>
          {entry ? entry.button : <>
            <button className="actionChip" onClick={mission}><Icon name="code" />{saved ? 'Ver meu botão' : 'Fazer a Missão Zero'}</button>
            {next && <button className="actionChip" onClick={remind}><Icon name="bell" />Próxima aula · {lessonDay(next.start)} às {lessonTime(next.start)}</button>}
          </>}
        </div>
        {entry && !draft && <div className="quickQuestions" role="group" aria-label="Dúvidas frequentes">
          {questions.map(question => <button key={question} disabled={busy || listening} onClick={() => ask(question)}>{question}</button>)}
        </div>}
        <form id="talk" onSubmit={event => { event.preventDefault(); ask(draft); }}>
          <input ref={input} value={draft} readOnly={busy || listening} onChange={event => { silence(); setDraft(event.target.value); }}
            maxLength={4000} placeholder={listening ? 'Estou ouvindo…' : 'Pergunte à Giovanna'} autoComplete="off" aria-label="Digite uma pergunta" />
          {!busy && <button type="button" className="round dictate" onClick={dictate} aria-pressed={listening}
            aria-label={listening ? 'Parar ditado' : 'Ditar pergunta'} aria-describedby="voiceNote">
            <Icon name={listening ? 'stop' : 'mic'} />
          </button>}
          {busy
            ? <button type="button" className="round" aria-label="Interromper" onClick={() => request.current?.abort('stop')}>■</button>
            : <button type="submit" className="round" disabled={listening || !draft.trim()} aria-label="Enviar pergunta"><Icon name="send" /></button>}
        </form>
        <div className="chatFoot" role="status">{notice || (guided || previewReply ? 'Prévia · Respostas guiadas.' : 'Assistente virtual de IA · Evite dados pessoais.')}
          <span id="voiceNote">O ditado pode usar serviços do navegador.</span>
        </div>
      </div>
    </Dialog>
  );
}
