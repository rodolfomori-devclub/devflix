import { useEffect, useRef } from 'react';
import Icon from './Icon';
import './scene.css';

const glow = { red: '#ff5969', purple: '#c586ff', blue: '#57abff', green: '#56ffc1' };

// Projeta faixas ao redor dos ombros, ocultando o trecho que passa atrás da cabeça.
function Halo({ tint, active }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 28;
    const dot = sprite.getContext('2d');
    const gradient = dot.createRadialGradient(14, 14, 0, 14, 14, 14);
    gradient.addColorStop(0, 'white');
    gradient.addColorStop(.11, tint);
    gradient.addColorStop(.3, tint + '52');
    gradient.addColorStop(1, tint + '00');
    dot.fillStyle = gradient;
    dot.fillRect(0, 0, 28, 28);
    let frame;
    let last = 0;
    function paint(time) {
      if (time && time - last < 33) {
        frame = requestAnimationFrame(paint);
        return;
      }
      last = time;
      const { width, height } = el;
      const t = time * .00032;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 1800; i++) {
        const theta = i * 2.39996 + t;
        const z = Math.sin(theta);
        const x = Math.cos(theta);
        if (z < 0 && Math.abs(x) < .49) continue;
        const wave = Math.sin(17.37 * i + t) * Math.cos(i * 1.731);
        const spread = .065 + .05 * Math.sin(theta * 2 + t);
        const u = x * (.445 + wave * .02) + .5;
        const v = .48 + .30 * z - x * .105 + wave * spread + .035 * Math.sin(4 * theta - t);
        const size = (10 + wave * 4 + 1.5 * z) * (active ? 1.18 : 1);
        ctx.globalAlpha = .62 + .36 * Math.sin(i * 5 + t * 3);
        ctx.drawImage(sprite, width * u - size / 2, height * v - size / 2, size, size);
      }
      if (!reduced.matches) frame = requestAnimationFrame(paint);
    }
    const reset = () => { cancelAnimationFrame(frame); paint(0); };
    reset();
    reduced.addEventListener('change', reset);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener('change', reset);
    };
  }, [tint, active]);
  return <canvas className="halo" width="1344" height="400" aria-hidden="true" ref={canvas} />;
}

export default function Scene({ color = 'green', side = false, active = false, title = false, controls = null, children = null }) {
  const tint = glow[color] || glow.green;
  /** @type {import('react').CSSProperties & { '--light': string }} */
  const style = { '--light': tint };
  return (
    <div className={'gioScene' + (side ? ' side' : '')} data-color={color} style={style}>
      <div className="gioPhoto" aria-hidden="true"><img src="/series/giovanna.jpg" alt="" />{children}<Halo tint={tint} active={active} /></div>
      <div className="gioBrand">
        <span className="logo" aria-hidden="true"><span>DEV</span>FLIX</span>
        <span id={title ? 'dialogTitle' : undefined}>Giovanna</span><Icon name="spark" />
      </div>
      {controls}
    </div>
  );
}
