// Ofrece una ruta de instalación clara en Android, iOS y navegadores compatibles.
export function setupInstall(button, showMessage) {
  let promptEvent = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    || navigator.standalone === true;

  // El botón queda visible aunque el navegador no ofrezca el evento automático.
  button.hidden = isStandalone;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    button.hidden = true;
    showMessage('FixIT quedó instalada en este teléfono.');
  });

  button.addEventListener('click', async () => {
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      promptEvent = null;
      if (choice.outcome === 'accepted') button.hidden = true;
      return;
    }
    if (isIOS) {
      showMessage('En Safari: toca Compartir y luego “Añadir a pantalla de inicio”.');
    } else {
      showMessage('Abre el menú del navegador y toca “Instalar FixIT” o “Añadir a pantalla de inicio”.');
    }
  });
}
