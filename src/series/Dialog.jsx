import { useEffect, useRef } from 'react';
import Icon from './Icon';

export default function Dialog({ variant, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} id="panel" className={variant} aria-labelledby="dialogTitle" onCancel={close}
      onClick={event => { if (event.target === ref.current) close(); }}>
      <button className="close" aria-label="Fechar" onClick={close}><Icon name="close" /></button>
      <div className={variant === 'chat' ? 'chatLayout' : 'pane'}>{children}</div>
    </dialog>
  );
}
