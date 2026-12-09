'use client';
// Carrega a interface do Life Control (módulos em /public/legacy) e liga as integrações do servidor.
import { useEffect } from 'react';
import './legacy.css';

const MODULES = ['core', 'ui', 'exporter', 'views-a', 'views-b', 'app'];

declare global { interface Window { LC_BACKEND?: boolean; LCPluggy?: { open(token: string, onSuccess: (item: { id: string }) => void): void }; jspdf?: unknown } }

function load(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => resolve(); s.onerror = () => reject(new Error(src));
    document.body.appendChild(s);
  });
}

export default function Home() {
  useEffect(() => {
    if (document.getElementById('lc-loaded')) return;
    const mark = document.createElement('meta'); mark.id = 'lc-loaded'; document.head.appendChild(mark);
    window.LC_BACKEND = true;
    (async () => {
      const [{ jsPDF }, { PluggyConnect }] = await Promise.all([import('jspdf'), import('pluggy-connect-sdk')]);
      window.jspdf = { jsPDF };
      window.LCPluggy = {
        open(token, onSuccess) {
          const w = new PluggyConnect({ connectToken: token, includeSandbox: process.env.NEXT_PUBLIC_PLUGGY_SANDBOX === '1', onSuccess: (data: { item: { id: string } }) => onSuccess(data.item), onError: (e: unknown) => console.error('Pluggy', e) });
          w.init();
        },
      };
      for (const m of MODULES) await load(`/legacy/${m}.js?v=${process.env.NEXT_PUBLIC_BUILD_ID ?? '1'}`);
    })().catch(err => { const r = document.getElementById('root'); if (r) r.textContent = 'Não foi possível carregar o Life Control. Recarregue a página.'; console.error(err); });
  }, []);
  return (
    <>
      <div id="root"><div className="loading"><div>Carregando Life Control…</div></div></div>
      <div className="toasts" id="toasts" aria-live="polite" />
    </>
  );
}
