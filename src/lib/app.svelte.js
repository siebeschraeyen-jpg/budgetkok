// Alles wat van de website een app maakt: offline, installeren en vernieuwen.
export const app = $state({ installeer: null, nieuw: null, geinstalleerd: matchMedia('(display-mode: standalone)').matches, pagina: new URLSearchParams(location.search).has('installeer') && !matchMedia('(display-mode: standalone)').matches });

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); app.installeer = e; });
addEventListener('appinstalled', () => { app.installeer = null; app.geinstalleerd = true; });

export function verderInBrowser() { app.pagina = false; history.replaceState(history.state, '', location.pathname); }
export async function installeer() {
  const v = app.installeer; if (!v) return;
  app.installeer = null; await v.prompt();
}
export function vernieuw() { app.nieuw?.postMessage('neem-over'); }

export async function startOffline() {
  navigator.storage?.persist?.().catch(() => {}); // vraagt Android om je gegevens niet op te ruimen
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const hadAl = !!navigator.serviceWorker.controller; let herladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadAl && !herladen) { herladen = true; location.reload(); } });
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const meld = () => { if (reg.waiting && navigator.serviceWorker.controller) app.nieuw = reg.waiting; };
    const volg = (w) => w?.addEventListener('statechange', () => w.state === 'installed' && meld());
    // Stond er bij het openen al een nieuwe versie klaar, neem ze dan meteen. Je bent nog nergens mee bezig.
    if (reg.waiting && hadAl) reg.waiting.postMessage('neem-over');
    volg(reg.installing); reg.addEventListener('updatefound', () => volg(reg.installing));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch (e) { console.warn('Offline gebruik niet beschikbaar', e); }
}
