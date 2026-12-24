const icons = {
  mic: <><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></>,
  volume: <path d="M11 4 5.5 9H2v6h3.5l5.5 5ZM15.5 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>,
  play: <><path d="M5 4a1.4 1.4 0 0 1 2-1.2l14 8a1.4 1.4 0 0 1 0 2.4l-14 8A1.4 1.4 0 0 1 5 20Z" stroke="none" fill="currentColor"/></>,
  bell: <><path d="M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7M10 21h4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M7.5 3v4M16.5 3v4M3 10h18M8 14h.5M12 14h.5M16 14h.5M8 17h.5M12 17h.5"/></>,
  star: <><path d="M12 2.8 15 9l6.8 1-5 4.7 1.3 7-6.1-3.4-6.1 3.4 1.3-7-5-4.7L9 9Z"/></>,
  folder: <><path d="M21.5 18V8.5a2 2 0 0 0-2-2h-8l-2-2.6H4.4a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h15.1a2 2 0 0 0 2-2ZM3 10h18"/></>,
  close: <><path d="m6 6 12 12M6 18 18 6"/></>,
  right: <><path d="m9 5 7 7-7 7"/></>,
  check: <><path d="m4 12 5 5L20 6"/></>,
  menu: <><path d="M3 5h18M3 12h18M3 19h18"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v1"/></>,
  spark: <><path d="M10 4c.8 6.4 2.2 8.2 8 9-5.7 1-7 2.2-8 9-1-6.8-2.3-8-8-9 5.8-.8 7.2-2.6 8-9ZM19 2v6M16 5h6"/></>,
  send: <><path d="m5 11 7-7 7 7M12 4v16"/></>,
  code: <><path d="M7 6 1 12l6 6M17 6l6 6-6 6M14 4l-4 16"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/></>,
  time: <><circle cx="12" cy="12" r="9.4"/><path d="M12 6.5V12l3.8 2.4"/></>,
};

export default function Icon({ name }) {
  return <i className="ico" aria-hidden="true"><svg viewBox="0 0 24 24">{icons[name]}</svg></i>;
}
