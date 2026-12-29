import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router-dom';
import { useDevflix } from '../contexts/DevflixContext';
import InitialBanner from '../components/InitialBanner';
import PromoBanner from '../components/PromoBanner';
import SupportBubble from '../components/SupportBubble';
import AboutCourse from '../components/AboutCourse';
import Dialog from './Dialog';
import Giovanna from './Giovanna';
import Icon from './Icon';
import Mission from './Mission';
import Pilot from './Pilot';
import { readProgress, recordView, visitorFor } from './progress';
import { calendarLink, countdown, dateRange, firstLessonWindow, getSchedule, lessonDay, lessonTime, seriesDefaults } from './schedule';
import './series.css';

const teachers = [
  ['rod', 'Rodolfo Mori', 'Programação com IA', 'Comece pelo objetivo da página. O que você quer que a pessoa faça quando entrar?'],
  ['ste', 'Stephanie', 'HTML e CSS', 'Na Missão Zero, troque a cor do fundo. Depois procure no CSS a propriedade que define a cor do texto.'],
  ['mat', 'Mateus Nogueira', 'Inteligência artificial', 'Tente pedir uma pista por vez à IA. Qual parte do HTML você pode comparar com o CSS para descobrir por que a cor não mudou?'],
  ['fel', 'Felipe Clavé', 'Criatividade com IA', 'Para criar uma capa com IA, descreva a cena, a iluminação e onde deixar espaço para o título.'],
];

function Title({ title }) {
  const label = seriesDefaults.title;
  if (title && title.toLowerCase() !== label.toLowerCase()) return <h1 className="customTitle">{title}</h1>;
  return (
    <h1 aria-label={label}>
      <svg aria-hidden="true" viewBox="0 0 500 167">
        <defs><linearGradient id="tit" x2="0" y2="100%"><stop stopColor="#fff" /><stop offset=".63" stopColor="#f4f5f6" /><stop offset="1" stopColor="#cccdd1" /></linearGradient></defs>
        <text fill="url(#tit)" x="0" y="77" textLength="498" lengthAdjust="spacingAndGlyphs">PROGRAMADOR</text>
        <text fill="url(#tit)" x="0" y="162" textLength="371" lengthAdjust="spacingAndGlyphs">DO FUTURO</text>
        <text className="ai" x="386" y="162" textLength="112" lengthAdjust="spacingAndGlyphs">+ IA</text>
      </svg>
    </h1>
  );
}

const lessonLabel = lesson => String(lesson.id) === '5' ? 'Aula bônus' : 'Aula ' + lesson.id;

function Countdown({ next, remind, youtube, previewTime }) {
  const [now, setNow] = useState(Date.now);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (dismissed) return null;
  return (
    <div id="announcement">
      <div className="flex"><span className="pulse" />{lessonLabel(next)} começa em<span id="clock">{countdown(next.start - (previewTime ?? now))}</span></div>
      {youtube ? <a className="textlink" {...youtube}><Icon name="bell" />YouTube</a>
        : <button className="textlink" onClick={remind}><Icon name="bell" />Definir lembrete</button>}
      <button className="round" id="dismiss" aria-label="Ocultar contagem regressiva" onClick={() => setDismissed(true)}><Icon name="close" /></button>
    </div>
  );
}

function Lesson({ lesson, path, upcoming, entry }) {
  return (
    <>
      <div className="tiny">{lessonLabel(lesson)}</div>
      <h2 id="dialogTitle">{lesson.title}</h2>
      {lesson.start && <p className="date"><Icon name="calendar" />{lessonDay(lesson.start)} às {lessonTime(lesson.start)} (Brasília)</p>}
      {entry ? <><p>{entry.text}</p><div className="row">{entry.button}{entry.calendar}</div></> : <>
        {upcoming && <p>Salve o evento no seu calendário e confirme o alerta de 15 minutos antes da aula.</p>}
        {!upcoming && !lesson.videoLink && <p>O link da aula ainda não foi publicado.</p>}
        <div className="row">
          {upcoming && <a href={calendarLink(lesson, path)} className="btn primary" download={'devflix-' + path + '-' + lesson.id + '.ics'}><Icon name="bell" />Salvar no calendário</a>}
          {lesson.videoLink && <a className={'btn ' + (upcoming ? 'soft' : 'primary')} href={lesson.videoLink} target="_blank" rel="noreferrer"><Icon name="play" />{upcoming ? 'Abrir transmissão' : 'Assistir à aula'}</a>}
        </div>
      </>}
    </>
  );
}

export default function Series({ children }) {
  const { currentDevflix: edition, path, headerButtonsConfig: buttons, bannerVisible, toggleBannerVisibility } = useDevflix();
  const location = useLocation();
  const [panel, setPanel] = useState('');
  const [welcome, setWelcome] = useState('');
  const [selected, setSelected] = useState(null);
  const [stuck, setStuck] = useState(false);
  const previewTime = import.meta.env.MODE === 'demo' ? edition.previewTime : null;
  const [now, setNow] = useState(() => previewTime ?? Date.now());
  const sandbox = path.startsWith('previa/');
  const cohort = sandbox ? 'teste:teste' : edition.id + ':' + path;
  const [visitor, setVisitor] = useState(() => visitorFor(cohort));
  const [storageError, setStorageError] = useState(false);
  function consent(enabled) {
    const id = 'devflix:oraculo:' + cohort;
    if (!enabled) setVisitor('');
    try {
      if (enabled) localStorage.setItem(id, 'vk_' + crypto.randomUUID());
      else localStorage.removeItem(id);
      setVisitor(visitorFor(cohort));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  const key = 'devflix:mission:' + cohort;
  function restartDemo() {
    try {
      localStorage.removeItem(key);
      localStorage.removeItem('devflix:intro:serenity:' + cohort);
      localStorage.removeItem('devflix:pilot:' + cohort);
    } catch {
      setStorageError(true);
      return;
    }
    window.location.assign('/previa/teste');
  }
  const [saved, setSaved] = useState(() => readProgress(key));
  const [draftColor, setDraftColor] = useState(saved || 'red');
  const lessons = useMemo(() => getSchedule(edition), [edition]);
  const lessonRoute = useMatch('/:path/aula/:id');
  const currentLesson = lessons.find(item => String(item.id) === lessonRoute?.params.id);
  const dated = lessons.filter(lesson => lesson.start);
  const next = dated.find(lesson => lesson.start > now);
  const started = dated.filter(lesson => lesson.start <= now).at(-1);
  const first = dated.find(lesson => String(lesson.id) === '1');
  const dev23 = path === 'dev23-27';
  const opening = dev23 && firstLessonWindow(first, now);
  const entering = opening && opening.entering;
  const change = opening ? opening.change : next?.start;
  const track = action => { if (!sandbox) recordView(visitor, path, 'clique:' + action + ':1'); };
  const youtube = opening && {
    href: first.videoLink, target: '_blank', rel: 'noreferrer',
    onClick: () => track(entering ? 'sala' : 'lembrete'),
  };
  const entry = opening && {
    label: opening.label,
    text: opening.text,
    button: <a className="btn primary" {...youtube}><Icon name={entering ? 'play' : 'bell'} />{opening.label}</a>,
    calendar: !entering && <a className="textlink agenda" href={calendarLink(first, path)}
      download={'devflix-' + path + '-1.ics'} onClick={() => track('agenda')}><Icon name="calendar" />Adicionar ao calendário</a>,
  };
  const home = '/' + path;
  const ai = buttons?.aiChat?.enabled;
  const students = buttons?.nossosAlunos;
  const { primary, secondary, whatsapp } = edition.homeButtons || {};
  const showMaterials = buttons?.materiais?.enabled && secondary?.enabled !== false;
  const close = () => setPanel('');
  const chat = () => { setWelcome(panel === 'lesson' ? '' : 'once'); setPanel('chat'); };
  const replay = () => { setWelcome('replay'); setPanel('chat'); };
  const mission = () => setPanel('lesson');
  const viewLesson = lesson => { setSelected(lesson); setPanel('reminder'); };
  const remind = () => viewLesson(next);
  const viewed = panel === 'reminder' ? selected : currentLesson;
  const view = viewed ? (viewed.start > now ? 'lembrete:' : 'aula:') + viewed.id
    : panel === 'lesson' ? 'missao' : panel === 'chat' && ai ? 'giovanna'
    : !panel && !children ? 'capa' : '';

  useEffect(() => {
    if (!sandbox) recordView(visitor, path, view);
  }, [visitor, path, view, sandbox]);

  function finishMission(color) {
    setSaved(color);
    if (!sandbox) recordView(visitor, path, 'missao:concluida');
  }
  const link = url => /^https?:\/\//i.test(url) ? url : home + '/' + url.replace(/^\//, '');

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 48);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!change || previewTime != null) return;
    const update = () => setNow(Date.now());
    const timer = setTimeout(update, Math.min(2147483647, change - Date.now() + 10));
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [change, now, previewTime]);

  useEffect(() => {
    setWelcome('');
    if (import.meta.env.DEV && import.meta.env.MODE === 'demo' && location.hash === '#consumo') setPanel('pilot');
    else setPanel(location.hash === '#giovanna' ? 'chat' : '');
    if (location.hash === '#aulas') document.getElementById('aulas')?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location]);

  const menu = (
    <>
      {buttons?.home?.enabled && <Link className={!children && !location.hash ? 'active' : ''} to={home}>{buttons.home.label}</Link>}
      <Link to={home + '#aulas'} className={location.hash === '#aulas' ? 'active' : ''}>Aulas</Link>
      {['materiais', 'cronograma', 'aquecimento'].map(item => buttons?.[item]?.enabled &&
        <Link key={item} className={location.pathname.endsWith('/' + item) ? 'active' : ''} to={home + '/' + item}>{buttons[item].label}</Link>)}
    </>
  );
  const extraLinks = (edition.headerLinks || []).filter(item => item.visible && item.url && !['link-home', 'link-materials', 'link-ai'].includes(item.id)).sort((a, b) => a.order - b.order);
  const studentLink = students?.enabled && <a className="students" href={students.url || 'https://stars.devclub.com.br'} target="_blank" rel="noreferrer"><Icon name="star" />{students.label}</a>;
  const customLinks = extraLinks.map(item => <a key={item.id} href={link(item.url)}>{item.title}</a>);
  const logo = <Link className="logo" to={home} aria-label="DevFlix, início"><span>DEV</span>FLIX</Link>;
  const credits = <button className="credits" aria-haspopup="dialog" onClick={() => setPanel('teachers')}>
    <span className="stack" aria-hidden="true">{teachers.slice(1).map(([id]) => <i key={id} className={'teacherPic ' + id} />)}</span>
    <span className="creditText">Com Stephanie, Mateus e Felipe Clavé</span><Icon name="right" />
  </button>;
  const hasPromo = !entering && edition.bannerEnabled && bannerVisible && edition.banner;
  const showReminder = next && (saved || started || path === 'dev23-27');
  const actionUrl = primary?.url || started?.videoLink;

  return (
    <>
      {sandbox && (
        <section aria-label="Área de teste" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-white/10 bg-[#10141b] px-1 py-1.5 text-xs text-gray-200 sm:gap-x-5">
          <div className="flex items-center gap-2">
            <strong className="hidden text-emerald-300 sm:inline">Área de teste</strong>
            <span className="text-emerald-300 sm:text-gray-300"><span className="hidden sm:inline">Turma fictícia · </span>Chat simulado</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-black/40 p-1">
              {['teste', 'teste-retorno'].map((route, index) => (
                <Link key={route} aria-current={path === 'previa/' + route ? 'page' : undefined} to={'/previa/' + route}
                  className="rounded-md px-2 py-2 hover:bg-white/10 aria-[current=page]:bg-white/15 aria-[current=page]:text-white">
                  {index ? 'Após' : 'Antes'}<span className="sr-only sm:not-sr-only">{index ? ' a Aula 1' : ' da Aula 1'}</span>
                </Link>
              ))}
            </div>
            <button className="px-1 py-2 underline underline-offset-4" onClick={restartDemo}>Recomeçar</button>
          </div>
          {storageError && <span role="alert">O navegador bloqueou a limpeza do teste.</span>}
        </section>
      )}
      {!children && !entering && <InitialBanner bannerData={edition.initialBanner} instancePath={path} />}
      {!children && !entering && <PromoBanner banner={edition.banner} enabled={edition.bannerEnabled} onToggle={toggleBannerVisibility} />}
      <div className={'series' + (hasPromo ? ' withPromo' : '') + (children ? ' subnav' : '')}>
        {entering ? (
          <div id="announcement" className="room">
            <span className="flex"><span className="pulse" />{now < first.start ? 'Hoje às ' + lessonTime(first.start) : opening.live ? 'Ao vivo' : 'Programador do Futuro'}</span>
            <a className="textlink" {...youtube}><Icon name="play" />{opening.label}</a>
          </div>
        ) : next && <Countdown key={next.id} next={next} remind={remind} youtube={youtube} previewTime={previewTime} />}
        <nav aria-label="Menu principal" className={stuck || children ? 'stuck' : ''}>
          {logo}
          <div className="links">{menu}</div>
          <div className="account">
            {studentLink}
            {ai && <button className="profile" onClick={chat}><span className="face" />{buttons.aiChat.label === 'Fale com a IA' ? 'Giovanna' : buttons.aiChat.label}<Icon name="spark" /></button>}
            <button className="round" aria-label="Abrir menu" id="menuOpen" onClick={() => setPanel('menu')}><Icon name="menu" /></button>
          </div>
        </nav>
        {!children && (
          <main>
            <section className="feature">
              <div className="art" />
              <div className="copy">
                <div className="seriesLabel"><span className="redmark">D</span>Série<span className="bar" /><span className="name">Com Rodolfo Mori</span></div>
                <Title title={edition.title} />
                <div className="meta">
                  {dated.length > 0 && <>
                    <span><Icon name="calendar" />{entry ? 'Aula 1 · ' + lessonDay(first.start) : dateRange(dated[0].start, dated.at(-1).start)}</span><small />
                    <span>{lessonTime((opening ? first : next || dated[0]).start)} (Brasília)</span><small />
                  </>}
                  <span>{lessons.length === 1 ? '1 aula' : lessons.length + ' aulas'} ao vivo</span>
                </div>
                {entry ? <>
                  <p className="synopsis">{entry.text}</p>
                  <div className="row actions opening">{entry.button}{entry.calendar}</div>
                  {ai && !entering && <button className="hostIntro" onClick={replay}>
                    <span className="face" /><span><b>Conheça a Giovanna</b><small>Sua assistente nas quatro aulas</small></span><Icon name="play" />
                  </button>}
                </> : <>
                  <p className="synopsis">{saved && next && !started ? 'Missão Zero concluída! Na primeira aula, você e o Rodolfo vão construir a primeira tela do seu projeto.' : edition.subtitle || seriesDefaults.subtitle}</p>
                  <div className="row actions">
                    {actionUrl && (started || !next)
                      ? <a className="btn primary" href={link(actionUrl)}><Icon name="play" />{primary?.url ? primary.text : 'Assistir à ' + lessonLabel(started)}</a>
                      : <button className="btn primary" onClick={showReminder ? remind : mission}><Icon name={showReminder ? 'bell' : 'play'} />{showReminder ? 'Lembrar da ' + lessonLabel(next) : saved ? 'Rever Missão Zero' : 'Começar Missão Zero'}</button>}
                    {showMaterials && <Link className="btn soft" to={link(secondary?.url || 'materiais')}><Icon name="folder" /><span>{secondary?.text && secondary.text.toLowerCase() !== 'materiais de apoio' ? secondary.text : <>Materiais<span className="wide"> de apoio</span></>}</span></Link>}
                  </div>
                </>}
                {(!entry || !ai) && credits}
              </div>
            </section>
            <div className="content">
              <section id="aulas">
                <div className="line sectionHead">
                  <h2>Aulas da série</h2>
                  {buttons?.cronograma?.enabled && <Link className="textlink" to={home + '/cronograma'}><Icon name="calendar" />Ver cronograma<Icon name="right" /></Link>}
                </div>
                <div className="episodeRail">
                  {lessons.map(lesson => {
                    const style = 'c' + (Number(lesson.id) - 1) % 4;
                    const released = lesson.videoLink && (!lesson.start || lesson.start <= now || (entering && lesson === first));
                    return (
                      <button key={lesson.id} className={'episode ' + style} onClick={() => viewLesson(lesson)}>
                        {lesson.coverImage && !lesson.coverImage.startsWith('/images/') ? <img alt="" className="still" src={lesson.coverImage} /> : <span className={'still ' + style} />}
                        <span className="tag">{String(lesson.id) === '5' ? 'BÔNUS' : 'AULA ' + String(lesson.id).padStart(2, '0')}</span>
                        <span className="state"><Icon name={released ? 'play' : lesson === next ? 'bell' : 'lock'} /></span>
                        <span><strong>{lesson.title}</strong><span className="date">{lesson.start ? lessonDay(lesson.start) + ' · ' + lessonTime(lesson.start) : 'Data a confirmar'}</span></span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <section className="lower">
                <div className="line sectionHead"><h2>Aquecimento opcional</h2></div>
                <div className="warm">
                  <button className="starter" onClick={mission}><span className="caps"><Icon name={saved ? 'check' : 'time'} />Missão Zero{saved && ' concluída'}</span><b>Seu primeiro código em 90 segundos</b><span className="textlink">{saved ? 'Ver meu botão' : entry ? 'Começar Missão Zero' : 'Começar agora'}<Icon name="right" /></span></button>
                  {ai && <button className="mentor" onClick={chat}><span className="caps"><Icon name="spark" />Giovanna</span><b>Ficou com uma dúvida?</b><span className="textlink">Conversar agora<Icon name="right" /></span></button>}
                </div>
              </section>
              {entry && ai && credits}
            </div>
          </main>
        )}
        {panel && panel !== 'chat' && (
          <Dialog key={panel} variant={panel === 'lesson' && ai ? 'studio' : panel} close={close}>
            {import.meta.env.DEV && import.meta.env.MODE === 'demo' && panel === 'pilot' && <Pilot cohort={cohort} name={edition.name} />}
            {panel === 'teachers' && <>
              <h2 id="dialogTitle">Professores da série</h2>
              {teachers.map(([id, name, topic, tip]) => <details key={id} name="teacher"><summary><i className={'teacherPic ' + id} /><span>{name}<small>{topic}</small></span><Icon name="right" /></summary><p>{tip}</p></details>)}
            </>}
            {panel === 'menu' && <><h2 id="dialogTitle">Menu</h2><div className="mobileLinks">{menu}{studentLink}{customLinks}</div></>}
            {entering && panel !== 'lesson' && (panel !== 'reminder' || selected.id !== first.id) && entry.button}
            {panel === 'lesson' && <Mission storageKey={key} color={draftColor} setColor={setDraftColor} finish={finishMission} room={entering && entry.button} next={entering ? null : next} remind={remind} ask={ai ? chat : null} />}
            {panel === 'reminder' && <Lesson lesson={selected} path={path} entry={selected.id === first?.id && entry} upcoming={selected.start > now} />}
          </Dialog>
        )}
        {ai && <Giovanna key={cohort} cohort={cohort} lessons={lessons} previewReply={sandbox && edition.previewReply} dev23={dev23} entry={entry} entering={entering} welcome={!started && !entering && welcome} open={panel === 'chat'} close={close} saved={saved} mission={mission} next={next} remind={remind} />}
      </div>
      {currentLesson ? (
        <main className="series">
          <div className="pane">
            <Lesson lesson={currentLesson} path={path} entry={currentLesson === first && entry} upcoming={currentLesson.start > now} />
            <Link className="textlink mt-6" to={home}>Voltar às aulas</Link>
          </div>
        </main>
      ) : children && <div className="seriesSubpage">{children}</div>}
      {!children && edition.aboutCourse && <AboutCourse aboutData={edition.aboutCourse} homeButtons={edition.homeButtons} basePath={home} />}
      <div className="series">
        <footer>
          <div className="flex">{logo}{edition.name}</div>
          {customLinks}
          {whatsapp?.enabled && whatsapp.url && <a href={whatsapp.url} target="_blank" rel="noreferrer">{whatsapp.text}</a>}
          {!sandbox && <SupportBubble />}
          {!sandbox && <label className="shareViews">
            <input type="checkbox" checked={Boolean(visitor)} onChange={event => consent(event.target.checked)} />
            <span>Compartilhar as telas que visitei e meus cliques nos lembretes e na sala desta turma com o Oráculo do DevClub para melhorar as aulas.
              <small>Opcional. Usamos um identificador aleatório, sem enviar suas conversas. Desmarque para interromper.</small>
              {storageError && <small role="alert">O navegador não salvou a preferência. O envio está pausado nesta página.</small>}
            </span>
          </label>}
        </footer>
      </div>
    </>
  );
}
