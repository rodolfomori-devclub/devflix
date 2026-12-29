import { useState } from 'react';
import Icon from './Icon';
import Scene from './Scene';
import { colors } from './progress';
import { lessonDay, lessonTime } from './schedule';

export default function Mission({ storageKey, color, setColor, finish, ask, next, remind, room }) {
  const [status, setStatus] = useState('');
  const stage = content => ask ? <>
    <Scene color={color} side active={Boolean(status)} />
    <div className={'missionGlass' + (status ? ' complete' : '')} key={status || 'edit'}>{content}</div>
  </> : content;

  function complete() {
    try {
      localStorage.setItem(storageKey, color);
      setStatus('Progresso salvo neste navegador para esta turma.');
    } catch {
      setStatus('O navegador bloqueou o armazenamento. O progresso vale só nesta sessão.');
    }
    finish(color);
  }

  if (status) {
    const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Missão Zero</title>
<style>.botao { background: ${color}; color: white; border: 0; padding: 12px 24px; border-radius: 8px; }</style>
<button class="botao">Assistir</button></html>`;
    return stage(
      <>
        <h2 id="dialogTitle"><Icon name="check" /> Missão Zero concluída</h2>
        <p>Você acabou de programar! Usou <b>background</b> para mudar o fundo do botão.</p>
        {next && <p className="nextSlot"><Icon name="calendar" />Aula {next.id} · {lessonDay(next.start)} às {lessonTime(next.start)}</p>}
        <div className="row">
          {room}
          {next && <button className="btn primary" onClick={remind}><Icon name="bell" />Definir lembrete</button>}
          <a className="btn soft" download="meu-botao.html" href={'data:text/html;charset=utf-8,' + encodeURIComponent(html)}>
            <Icon name="download" />Baixar meu código
          </a>
        </div>
        {ask && <button className="textlink backToChat" onClick={ask}><Icon name="spark" />Conversar com a Giovanna</button>}
        <small className="note" role="status">{status}</small>
      </>
    );
  }

  return stage(
    <>
      <h2 id="dialogTitle"><Icon name="code" /> Missão Zero</h2>
      {room}
      <p>Troque <b>red</b> por outra cor para mudar o fundo do botão.</p>
      <div className="workspace">
        <div className="editor">
          <div className="terminal-head"><Icon name="code" />style.css</div>
          <pre>{'.botao {\n  '}<span>background</span>{': '}<b id="ink">{color}</b>{';\n  '}<span>color</span>{': white;\n}'}</pre>
        </div>
        <div className="result">
          <div className="terminal-head"><Icon name="play" />Resultado</div>
          <div id="sampleBox"><span id="sample" style={{ backgroundColor: color }}><Icon name="play" />Assistir</span></div>
        </div>
      </div>
      <div className="colors" role="group" aria-label="Escolher cor">
        {colors.map(c => <button key={c} aria-pressed={color === c} onClick={() => setColor(c)}><i style={{ background: c }} />{c}</button>)}
      </div>
      <p aria-live="polite">{color === 'red' ? 'Qual cor você quer testar?' : ask ? 'Viu? Seu código mudou até a luz daqui.' : 'O fundo mudou. O texto continua branco.'}</p>
      <div className="row">
        <button className="btn primary" disabled={color === 'red'} onClick={complete}><Icon name="check" />Concluir missão</button>
        {ask && <button className="btn soft" onClick={ask}><Icon name="spark" />Pedir ajuda</button>}
      </div>
    </>
  );
}
