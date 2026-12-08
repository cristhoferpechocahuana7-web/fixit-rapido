// Función Netlify de ejemplo. Configura FIXIT_AI_API_KEY en el panel del sitio.
// No expongas la clave en HTML, JavaScript cliente ni repositorio.
export default async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Método no permitido.' }, { status: 405, headers: { Allow: 'POST' } });
  }

  const apiKey = process.env.FIXIT_AI_API_KEY;
  if (!apiKey) return Response.json({ error: 'El servicio de IA no está configurado.' }, { status: 503 });

  try {
    const body = await request.json();
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 500) : '';
    if (!message) return Response.json({ error: 'Escribe una consulta.' }, { status: 400 });

    const apiUrl = process.env.FIXIT_AI_API_URL || 'https://api.openai.com/v1/chat/completions';
    const model = process.env.FIXIT_AI_MODEL || 'gpt-4o-mini';
    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 350,
        messages: [
          { role: 'system', content: 'Eres Asistente Fix para soporte técnico básico. Responde en español, de forma breve y segura. Ayuda solo con Windows, redes, Wi-Fi, impresoras, cuentas y diagnóstico. Da pasos reversibles y nunca pidas contraseñas ni claves.' },
          { role: 'user', content: message }
        ]
      })
    });
    if (!upstream.ok) return Response.json({ error: 'El proveedor de IA no respondió correctamente.' }, { status: 502 });
    const data = await upstream.json();
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) return Response.json({ error: 'Respuesta vacía del proveedor.' }, { status: 502 });
    return Response.json({ reply }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'No se pudo procesar la consulta.' }, { status: 500 });
  }
};
