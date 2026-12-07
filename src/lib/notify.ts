/**
 * Show a notification without ever throwing. iOS only allows notifications through
 * a service worker registration (`new Notification()` throws "Illegal constructor").
 */
export async function notify(title: string, body: string): Promise<void> {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: 'icon-192.png' })
    else new Notification(title, { body })
  } catch (e) {
    console.warn('Notification failed', e)
  }
}
