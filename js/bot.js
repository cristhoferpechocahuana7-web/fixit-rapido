// Guía local amable para continuar ayudando aunque la IA del servidor no esté activa.
import { categorias, soluciones } from './data.js';

const HISTORY_KEY = 'feria-tecnica:asistente-fix:historial';
const stopWords = new Set(['a','al','algo','como','con','de','del','el','en','es','esta','la','las','lo','los','me','mi','no','para','por','que','se','sin','un','una','y','yo','tengo','tiene','muy']);
const greetings = new Set(['hola','buenas','buenos dias','buenas tardes','buenas noches','que tal']);
const thanks = ['gracias','muchas gracias','te agradezco','perfecto gracias','genial gracias'];
const outsideTopics = ['receta','cocinar','clima','pronostico','politica','futbol','pelicula','musica','poema','relacion','novia','novio','mascota'];

export function normalizeText(value) {
  return String(value ?? '').toLocaleLowerCase('es').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function scoreSolution(solution, query) {
  const fields = [solution.titulo, ...solution.sintomas, ...(solution.keywords || [])].map(normalizeText);
  let score = fields.some(field => field.includes(query) && query.length > 2) ? 5 : 0;
  for (const word of query.split(' ').filter(item => item.length > 1 && !stopWords.has(item))) {
    if (fields[0].split(' ').includes(word)) score += 3;
    else if ((solution.keywords || []).some(keyword => normalizeText(keyword).split(' ').includes(word))) score += 2.5;
    else if (fields.slice(1).some(field => field.split(' ').includes(word))) score += 1.5;
  }
  return score;
}

export function findSolutions(question, { categoryId = null, limit = 3 } = {}) {
  const query = normalizeText(question);
  return soluciones.map(solution => ({ solution, score: scoreSolution(solution, query) + (categoryId === solution.categoria ? 4 : 0) }))
    .filter(item => !categoryId || item.solution.categoria === categoryId)
    .sort((a, b) => b.score - a.score).slice(0, limit).filter(item => item.score > 0);
}

function oneQuestion(text) {
  return { type: 'clarify', text, quickReplies: ['Windows', 'Android', 'iPhone'] };
}

export function getBotResponse(question, options = {}) {
  const query = normalizeText(question);
  if (!query) return oneQuestion('Tranquilo, lo revisamos juntos. ¿Qué ocurre con tu equipo?');
  if (greetings.has(query)) return { type: 'greeting', text: 'Hola, soy tu asistente. Cuéntame qué problema tienes, con tus palabras.' };
  if (thanks.some(phrase => query === normalizeText(phrase) || query.startsWith(`${normalizeText(phrase)} `))) {
    return { type: 'thanks', text: 'Con gusto. ¿Quieres revisar otro problema?' };
  }
  if (/no entiendo|no entendi|no comprendo|no comprendi|estoy perdido/.test(query)) {
    return { type: 'simplify', text: 'No te preocupes, vamos despacio. Dime solo esto: ¿qué equipo quieres arreglar? A) Computadora B) Teléfono C) Impresora' };
  }
  if (/chispa|humo|olor a quemado|bateria hinchada|bateria inflada/.test(query)) {
    return { type: 'emergency', text: 'Apaga el equipo ahora. No lo cargues ni vuelvas a conectarlo. Aléjate si hay humo y pide ayuda a un técnico.' };
  }
  if (/virus|archivos cifrados|archivos desaparecieron|archivos desaparecidos|pide dinero|pedido de dinero|ransomware/.test(query)) {
    if (/desaparec|borrad|cifr|pide dinero|pedido de dinero|no puedo abrir mis archivos/.test(query)) {
      return { type: 'emergency', text: 'Apaga el equipo y no conectes memorias ni discos. No pagues ni borres archivos. Pide ayuda a un técnico de confianza.' };
    }
    return { type: 'safety', text: 'Tranquilo, vamos a cuidar tus archivos. No escribas contraseñas ni abras avisos. ¿Qué ves?', quickReplies: ['Archivos desaparecieron','Veo un pedido de dinero','No sé'] };
  }
  if (/correo|email|gmail|outlook/.test(query) && /contrasena|password|olvide|olvidada|no puedo entrar/.test(query)) {
    return { type: 'guide', text: 'Tranquilo, esto es común y tiene solución.\nAbre la app o página oficial de tu correo y toca “Olvidé mi contraseña”.\n¿Pudiste hacerlo?', quickReplies: ['Sí', 'No', 'No entiendo'] };
  }
  const system = query.match(/\b(windows|android|iphone|ios)\b/)?.[0] || '';
  if (/(internet|wifi|wi fi|conexion|conecta)/.test(query) && ['android','iphone','ios'].includes(system)) {
    const steps = system === 'android'
      ? ['Desliza el dedo desde arriba y toca el símbolo de Wi-Fi para apagarlo y encenderlo.','Abre una página para comprobar la conexión.']
      : ['Abre el Centro de control y toca el símbolo de Wi-Fi para apagarlo y encenderlo.','Abre una página para comprobar la conexión.'];
    return { type: 'guide', text: `Tranquilo, revisémoslo juntos.\nPaso 1 de ${steps.length}: ${steps[0]}\n¿Pudiste hacerlo?`, quickReplies: ['Sí', 'No', 'No entiendo'], guide: { solutionId: 'wifi-sin-internet', steps, stepIndex: 0, total: steps.length, attempts: 0, issue: String(question).slice(0, 120) } };
  }
  if (/mensaje raro|mensaje rojo|aviso rojo|error raro|pantalla negra/.test(query)) {
    return { type: 'clarify', text: 'Tranquilo, esto es común. ¿Qué ves en la pantalla?', quickReplies: ['Está negra','Hay un aviso rojo','Todo va lento'] };
  }
  if (outsideTopics.some(topic => query.includes(topic)) && !/(pc|comput|internet|wifi|impresor|cuenta|archivo|red)/.test(query)) {
    return { type: 'out-of-scope', text: 'Puedo ayudarte con computadoras, internet, impresoras y cuentas. ¿Tienes un problema con alguno de ellos?' };
  }

  const matches = findSolutions(question, options);
  if (matches[0]?.score >= 2.5) {
    const best = matches[0].solution;
    const mentionedSystem = system;
    if (['android','iphone','ios'].includes(mentionedSystem) && ['pc','diagnostico'].includes(best.categoria)) {
      return oneQuestion('Veo que usas un teléfono. Esta guía es para Windows. ¿Quieres revisar una computadora con Windows?');
    }
    if (best.categoria === 'diagnostico' && !mentionedSystem) {
      return oneQuestion('Para darte pasos que coincidan con tu equipo, ¿cuál usas? A) Windows B) Android C) iPhone');
    }
    if (best.categoria === 'diagnostico' && /android|iphone|ios/.test(mentionedSystem)) {
      return oneQuestion('Estos comandos son para Windows. ¿Quieres revisar una computadora con Windows?');
    }
    return {
      type: 'guide',
      text: `Tranquilo, esto es común y tiene solución.\nPaso 1 de ${best.pasos.length}: ${best.pasos[0]}\n¿Pudiste hacerlo?`,
      solutions: matches.map(match => match.solution),
      guide: { solutionId: best.id, stepIndex: 0, total: best.pasos.length, attempts: 0, issue: String(question).slice(0, 120) }
    };
  }

  return { type: 'clarify', text: 'No pasa nada. ¿Qué equipo está fallando? A) Computadora B) Teléfono C) Impresora', categories: categorias };
}

// Lee solo opciones permitidas del historial; un fallo de almacenamiento no bloquea el chat.
export function getConversationHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
export function saveConversationHistory(messages) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-80))); } catch { /* El chat sigue disponible en esta sesión. */ }
}
export function clearConversationHistory() {
  try { localStorage.removeItem(HISTORY_KEY); } catch { /* No bloquea el botón de reinicio. */ }
}
