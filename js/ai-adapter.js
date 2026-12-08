// IA opcional y apagada por defecto. La clave vive siempre en el servicio del servidor.
const config = window.FIXIT_AI_CONFIG || {};
export const aiEnabled = config.enabled === true;
const endpoint = config.endpoint || '/api/chat';

export async function askAI({ message, context = null, history = [] }) {
  if (!aiEnabled) return null;
  if (!navigator.onLine) throw new Error('Sin conexión; se usará el asistente local.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context, history }), signal: controller.signal
    });
    if (!response.ok) throw new Error(`El endpoint respondió ${response.status}.`);
    const result = await response.json();
    if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('Respuesta del endpoint no válida.');
    return result.reply.trim();
  } finally { clearTimeout(timeout); }
}
