// Comprueba si el navegador puede llegar a Internet sin enviar datos del chat.
const CONNECTIVITY_URL = 'https://connectivitycheck.gstatic.com/generate_204';

export async function checkInternetReachability(timeoutMs = 8000, fetchRequest = fetch) {
  const networkAvailable = navigator.onLine;
  if (!networkAvailable) {
    return { networkAvailable, internetReachable: false, elapsedMs: null, reason: 'offline' };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = performance.now();

  try {
    // La prueba es una solicitud pequeña de conectividad, sin cookies ni referente.
    await fetchRequest(CONNECTIVITY_URL, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    return {
      networkAvailable,
      internetReachable: true,
      elapsedMs: Math.round(performance.now() - startedAt),
      reason: 'reachable'
    };
  } catch (error) {
    return {
      networkAvailable,
      internetReachable: false,
      elapsedMs: null,
      reason: error.name === 'AbortError' ? 'timeout' : 'unreachable'
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
