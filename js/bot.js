// Asistente por reglas: puntúa título, síntomas y keywords, sin depender de red.
import { categorias, soluciones } from './data.js';

const HISTORY_KEY = 'feria-tecnica:asistente-fix:historial';
const stopWords = new Set(['a','al','algun','alguna','algunos','como','con','de','del','el','ella','en','es','esta','este','la','las','lo','los','me','mi','mis','no','para','por','que','se','sin','un','una','y','yo','veo','quiero','necesito','ayuda']);
const greetings = new Set(['hola','buenas','buenos dias','buenas tardes','buenas noches','que tal']);
const thanks = ['gracias','muchas gracias','te agradezco','perfecto gracias','genial gracias'];
const outsideTopics = ['receta','cocinar','clima','pronostico','politica','futbol','pelicula','musica','poema','relacion','novia','novio','mascota'];

export function normalizeText(value) {
  return String(value ?? '').toLocaleLowerCase('es').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function scoreSolution(solution, query) {
  const fields = [solution.titulo, ...solution.sintomas, ...(solution.keywords || [])].map(normalizeText);
  let score = 0;
  if (query.length > 2 && fields.some(field => field.includes(query))) score += 6;
  const tokens = normalizeText(query).split(' ').filter(token => token.length > 1 && !stopWords.has(token));
  for (const token of tokens) {
    if (fields[0].split(' ').includes(token)) score += 3;
    else if ((solution.keywords || []).some(word => normalizeText(word).split(' ').includes(token))) score += 2.5;
    else if (fields.slice(1).some(field => field.split(' ').includes(token))) score += 1.5;
  }
  return score;
}

export function findSolutions(question, { categoryId = null, limit = 3 } = {}) {
  const query = normalizeText(question);
  return soluciones.map(solution => ({ solution, score: categoryId === solution.categoria ? scoreSolution(solution, query) + 4 : scoreSolution(solution, query) }))
    .filter(item => !categoryId || item.solution.categoria === categoryId)
    .sort((a, b) => b.score - a.score).slice(0, limit).filter(item => item.score > 0);
}

export function getBotResponse(question, options = {}) {
  const query = normalizeText(question);
  if (!query) return { type: 'clarify', text: 'Cuéntame qué ocurre con tu equipo, internet, impresora o cuenta. ¿Qué mensaje aparece?', categories: categorias };
  if (greetings.has(query)) return { type: 'greeting', text: 'Hola. Soy Asistente Fix. Cuéntame qué problema técnico tienes y buscamos una guía.' };
  if (thanks.some(phrase => query === normalizeText(phrase) || query.startsWith(`${normalizeText(phrase)} `))) return { type: 'thanks', text: 'Con gusto. Si necesitas otra guía, aquí estaré.' };
  if (outsideTopics.some(topic => query.includes(topic)) && !/(pc|comput|internet|wifi|impresor|cuenta|archivo|red)/.test(query)) {
    return { type: 'out-of-scope', text: 'Puedo ayudar con problemas de computadoras, redes, impresoras, cuentas y comandos de diagnóstico. ¿Tienes una consulta de TI?' };
  }
  const matches = findSolutions(question, options);
  if (matches[0]?.score >= 2.5) return { type: 'solutions', text: `Encontré ${matches.length === 1 ? 'esta guía' : 'estas guías'} que pueden ayudarte:`, solutions: matches.map(match => match.solution) };
  return { type: 'clarify', text: 'Todavía no identifico el problema. ¿En qué equipo ocurre y qué estabas intentando hacer?', categories: categorias };
}

// La conversación persiste localmente; si el almacenamiento falla, no interrumpe el chat.
export function getConversationHistory() {
  try { const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
export function saveConversationHistory(messages) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-80))); } catch { /* El chat sigue disponible durante esta sesión. */ }
}
export function clearConversationHistory() {
  try { localStorage.removeItem(HISTORY_KEY); } catch { /* No bloquea el botón de limpiar. */ }
}
