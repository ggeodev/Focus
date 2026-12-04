/**
 * Notificações locais da PWA.
 *
 * Importante: sem um servidor de push, o navegador só dispara estas notificações enquanto o
 * Focus estiver aberto (aba ou app instalado, mesmo em segundo plano). Com o app totalmente
 * fechado nada é entregue — isso exigiria Web Push com backend.
 */

export type NotifPermission = NotificationPermission | 'unsupported';

export const isNotificationSupported = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

export const getNotificationPermission = (): NotifPermission =>
  isNotificationSupported() ? Notification.permission : 'unsupported';

export const requestNotificationPermission = async (): Promise<NotifPermission> => {
  if (!isNotificationSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    // Safari antigo usa callback em vez de Promise
    return new Promise(resolve => Notification.requestPermission(p => resolve(p)));
  }
};

export interface NotifyOptions {
  title: string;
  body: string;
  tag?: string;           // mesma tag substitui a notificação anterior (evita empilhar)
  tab?: string;           // aba do app aberta ao tocar na notificação
  requireHidden?: boolean; // só notifica se a aba estiver em segundo plano
}

export const notify = async ({ title, body, tag, tab = 'hoje', requireHidden = false }: NotifyOptions): Promise<boolean> => {
  if (getNotificationPermission() !== 'granted') return false;
  if (requireHidden && typeof document !== 'undefined' && document.visibilityState === 'visible') return false;

  const options: NotificationOptions & { renotify?: boolean } = {
    body,
    tag,
    icon: './icons/icon-192.png',
    badge: './icons/badge-96.png',
    data: { tab },
    renotify: !!tag,
  };

  try {
    // Preferimos o service worker: funciona em celular/PWA instalada e permite tratar o clique.
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch (err) {
    console.warn('Falha ao exibir notificação', err);
    return false;
  }
};

// ---- Deduplicação: cada aviso só dispara uma vez por dia ----
const SENT_KEY = 'focus-notifications-sent';

interface SentStore { day: string; keys: string[] }

const readSent = (day: string): SentStore => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SENT_KEY) || 'null') as SentStore | null;
    if (parsed && parsed.day === day && Array.isArray(parsed.keys)) return parsed;
  } catch { /* storage indisponível ou corrompido */ }
  return { day, keys: [] };
};

export const wasSent = (day: string, key: string): boolean => readSent(day).keys.includes(key);

export const unmarkSent = (day: string, key: string): void => {
  try {
    const store = readSent(day);
    store.keys = store.keys.filter(k => k !== key);
    localStorage.setItem(SENT_KEY, JSON.stringify(store));
  } catch { /* ignora */ }
};

export const markSent = (day: string, key: string): void => {
  try {
    const store = readSent(day);
    if (!store.keys.includes(key)) store.keys.push(key);
    localStorage.setItem(SENT_KEY, JSON.stringify(store));
  } catch { /* sem armazenamento: pior caso, o aviso pode repetir */ }
};
