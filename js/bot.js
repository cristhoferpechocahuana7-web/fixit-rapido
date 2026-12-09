// Asistente local: busca por síntomas, sinónimos y frases de un catálogo técnico curado.
import { categorias, soluciones } from './data.js';

const HISTORY_KEY = 'feria-tecnica:asistente-fix:historial';
const stopWords = new Set(['a','al','algo','alguien','algunos','como','con','cual','cuando','de','del','desde','donde','el','ella','ellas','ellos','en','es','esa','ese','eso','esta','este','esto','la','las','le','les','lo','los','mas','me','mi','mis','muy','no','o','para','pero','por','porque','que','se','si','sin','su','sus','un','una','unas','unos','y','ya','yo','tengo','tiene','tienen','puedo','puede','quiero','ayuda','problema','falla','falla','funciona','funcionando']);
const greetings = new Set(['hola','buenas','buenos dias','buenas tardes','buenas noches','que tal','hey']);
const thanks = ['gracias','muchas gracias','te agradezco','perfecto gracias','genial gracias'];
const outsideTopics = ['receta','cocinar','clima','pronostico','politica','futbol','pelicula','musica','poema','relacion','novia','novio','mascota'];

export function normalizeText(value) {
  return String(value ?? '').toLocaleLowerCase('es').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\bwi fi\b/g, 'wifi');
}

// Distancia pequeña de edición: ayuda con errores de una letra sin equiparar palabras distintas.
function similarWord(left, right) {
  if (left === right) return true;
  if (Math.min(left.length, right.length) < 5 || Math.abs(left.length - right.length) > 1) return false;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let minimum = row;
    for (let column = 1; column <= right.length; column += 1) {
      current[column] = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1));
      minimum = Math.min(minimum, current[column]);
    }
    if (minimum > 1) return false;
    previous = current;
  }
  return previous[right.length] <= 1;
}

function scoreSolution(solution, query) {
  const title = normalizeText(solution.titulo);
  const symptoms = (solution.sintomas || []).map(normalizeText);
  const keywords = (solution.keywords || []).map(normalizeText);
  const fields = [title, ...symptoms, ...keywords];
  const words = query.split(' ').filter(word => word.length > 1 && !stopWords.has(word));
  let score = 0;

  // Refuerza expresiones completas aunque la persona añada “mi”, “el” o “no”.
  const queryWords = new Set(words);
  if (keywords.some(field => {
    const phraseWords = field.split(' ').filter(word => word.length > 1 && !stopWords.has(word));
    return phraseWords.length >= 2 && phraseWords.every(word => queryWords.has(word));
  })) score += 8;

  // Las frases exactas pesan más que palabras sueltas.
  if (query.length > 3) {
    if (keywords.some(field => {
      const meaningfulWords = field.split(' ').filter(word => word.length > 1 && !stopWords.has(word));
      return meaningfulWords.length >= 2 && (field.includes(query) || query.includes(field));
    })) score += 9;
    else if (title.includes(query) || symptoms.some(field => field.includes(query))) score += 7;
  }

  let matched = 0;
  for (const word of words) {
    const titleWords = title.split(' ');
    const keywordWords = keywords.flatMap(field => field.split(' '));
    const symptomWords = symptoms.flatMap(field => field.split(' '));
    if (titleWords.some(candidate => similarWord(word, candidate))) { score += 3; matched += 1; }
    else if (keywordWords.some(candidate => similarWord(word, candidate))) { score += 2.6; matched += 1; }
    else if (symptomWords.some(candidate => similarWord(word, candidate))) { score += 1.7; matched += 1; }
  }
  if (words.length) score += (matched / words.length) * 1.5;
  return score;
}

export function findSolutions(question, { categoryId = null, limit = 3 } = {}) {
  const query = normalizeText(question);
  const catalog = soluciones.filter(solution => !categoryId || solution.categoria === categoryId);
  const queryWords = new Set(query.split(' ').filter(word => word.length > 1 && !stopWords.has(word)));
  const exactPhrases = catalog.flatMap(solution => (solution.keywords || []).map(keyword => ({
    solution,
    phraseLength: normalizeText(keyword).split(' ').filter(word => word.length > 1 && !stopWords.has(word)).length,
    words: normalizeText(keyword).split(' ').filter(word => word.length > 1 && !stopWords.has(word))
  }))).filter(item => item.phraseLength >= 2 && item.words.every(word => queryWords.has(word)));
  if (exactPhrases.length) {
    const bestPhraseLength = Math.max(...exactPhrases.map(item => item.phraseLength));
    const exactIds = new Set(exactPhrases.filter(item => item.phraseLength === bestPhraseLength).map(item => item.solution.id));
    return [...exactIds].map(id => ({ solution: catalog.find(item => item.id === id), score: 100 + bestPhraseLength }))
      .slice(0, limit);
  }

  const matches = catalog.map(solution => ({ solution, score: scoreSolution(solution, query) }))
    .sort((a, b) => b.score - a.score);
  const bestScore = matches[0]?.score || 0;
  return matches.filter(item => item.score >= Math.max(3.5, bestScore * 0.52)).slice(0, limit);
}

function categoryPrompt(categoryId) {
  const prompts = {
    red: { text: 'Vamos a ubicar la falla. ¿Qué ocurre con internet?', quickReplies: ['Ningún equipo tiene internet','Wi-Fi lento','No aparece mi red'] },
    pc: { text: '¿Qué le pasa a la computadora?', quickReplies: ['No enciende','Está lenta','Se congela'] },
    impresora: { text: '¿Qué ocurre con la impresora?', quickReplies: ['No imprime','Aparece sin conexión','La impresión sale mal'] },
    cuentas: { text: '¿Qué problema tienes con tu cuenta?', quickReplies: ['No puedo entrar','Olvidé mi contraseña','No reconozco un acceso'] },
    diagnostico: { text: '¿Qué quieres revisar en Windows?', quickReplies: ['Ver mi dirección IP','Probar internet','Ver la ruta de red'] },
    dispositivos: { text: '¿Qué accesorio o pantalla falla?', quickReplies: ['Pantalla negra','Teclado no funciona','No hay sonido','USB no aparece'] },
    movil: { text: '¿Qué ocurre con el celular o tableta?', quickReplies: ['No enciende','No carga','Está lento','Se congela'] },
    aplicaciones: { text: '¿Qué falla en el programa o archivo?', quickReplies: ['La aplicación no abre','La página no carga','Windows no actualiza','No puedo abrir el archivo'] },
    'otros-equipos': { text: '¿Qué equipo necesitas revisar y qué le ocurre?', quickReplies: ['Televisor','Consola','Proyector','Cámara','Reloj inteligente','Otro aparato'] }
  };
  const prompt = prompts[categoryId];
  return prompt
    ? { type: 'clarify', text: `Tranquilo, lo revisamos juntos. ${prompt.text}`, quickReplies: prompt.quickReplies }
    : null;
}

function simpleQuestion(text, quickReplies) {
  return { type: 'clarify', text, quickReplies };
}

export function getBotResponse(question, options = {}) {
  const query = normalizeText(question);
  if (!query) return simpleQuestion('Cuéntame qué aparato falla y qué ves en la pantalla.', ['Computadora','Celular o tableta','Pantalla o televisor']);
  if (greetings.has(query)) return { type: 'greeting', text: 'Hola, soy Fix. Puedo ayudarte con computadoras, celulares, tabletas, pantallas, impresoras, redes y aplicaciones. ¿Qué ocurre?' };
  if (thanks.some(phrase => query === normalizeText(phrase) || query.startsWith(`${normalizeText(phrase)} `))) {
    return { type: 'thanks', text: 'Con gusto. ¿Quieres revisar otro equipo o problema?' };
  }
  if (/no entiendo|no entendi|no comprendo|no comprendi|estoy perdido/.test(query)) {
    return { type: 'simplify', text: 'No pasa nada. Dime solo qué aparato falla: computadora, celular, pantalla, impresora u otro.' };
  }

  // Primero se atienden riesgos eléctricos y físicos; nunca se proponen reparaciones internas.
  if (/chispa|humo|olor a quemado|bateria hinchada|bateria inflada|cable derretido|enchufe caliente/.test(query)) {
    return { type: 'emergency', text: 'Apaga y desconecta el equipo si puedes hacerlo sin tocar la parte dañada. No lo cargues, abras ni vuelvas a conectar. Aléjate si hay humo y pide ayuda a un técnico.' };
  }
  if (/virus|archivos cifrados|archivos desaparecieron|archivos desaparecidos|pide dinero|pedido de dinero|ransomware/.test(query)) {
    if (/desaparec|borrad|cifr|pide dinero|pedido de dinero|no puedo abrir mis archivos/.test(query)) {
      return { type: 'emergency', text: 'Apaga el equipo y no conectes memorias ni discos. No pagues ni borres archivos. Pide ayuda a un técnico de confianza.' };
    }
    return { type: 'safety', text: 'Tranquilo, vamos a cuidar tus archivos. No escribas contraseñas ni abras avisos. ¿Qué ves?', quickReplies: ['Archivos desaparecieron','Veo un pedido de dinero','No sé'] };
  }

  if (/correo|email|gmail|outlook/.test(query) && /contrasena|password|olvide|olvidada|no puedo entrar/.test(query)) {
    return { type: 'guide', text: 'Tranquilo, esto es común y tiene solución.\nAbre la app o página oficial de tu correo y toca “Olvidé mi contraseña”.\n¿Pudiste hacerlo?', quickReplies: ['Sí','No','No entiendo'] };
  }

  if (options.categoryId && /^(quiero ayuda en|ayuda en|categoria)\b/.test(query)) {
    return categoryPrompt(options.categoryId);
  }
  if (options.startCategory && options.categoryId) return categoryPrompt(options.categoryId);

  if (/mensaje raro|mensaje rojo|aviso rojo|error raro|pantalla azul|codigo de error/.test(query)
    && !/windows|pc|computadora|computador|laptop|celular|telefono|iphone|android|impresora|televisor/.test(query)) {
    return simpleQuestion('¿Qué aparato muestra el aviso?', ['Computadora','Celular o tableta','Televisor u otro equipo']);
  }

  if (outsideTopics.some(topic => query.includes(topic)) && !/(pc|comput|internet|wifi|impresor|cuenta|archivo|red|telefono|celular|pantalla|usb|teclado|televisor)/.test(query)) {
    return { type: 'out-of-scope', text: 'Puedo orientar fallas de computadoras, celulares, tabletas, pantallas, impresoras, redes y aplicaciones. Cuéntame si tu consulta trata de uno de esos equipos.' };
  }

  const system = query.match(/\b(windows|android|iphone|ios|ipad|mac|macos)\b/)?.[0] || '';
  const matches = findSolutions(question, options);
  const best = matches[0];
  const second = matches[1];

  // Frases sin dispositivo (“no prende”) necesitan una sola aclaración antes de dar pasos.
  if (/^(no prende|no enciende|no arranca|pantalla negra)$/.test(query) || (/^(no prende|no enciende)$/.test(query) && !best)) {
    return simpleQuestion('¿Qué aparato no enciende?', ['Computadora','Celular o tableta','Pantalla o televisor','Otro equipo']);
  }

  if (best?.score >= 4 && !(second?.score >= 4 && best.score - second.score < 1.25)) {
    const solution = best.solution;
    if (['android','iphone','ios','ipad'].includes(system) && solution.categoria === 'diagnostico') {
      return simpleQuestion('Veo que usas un dispositivo móvil. ¿Quieres revisar una computadora con Windows?', ['Sí','No','No entiendo']);
    }
    return {
      type: 'guide',
      text: `Tranquilo, vamos paso a paso.\nPaso 1 de ${solution.pasos.length}: ${solution.pasos[0]}\n¿Pudiste hacerlo?`,
      solutions: matches.map(match => match.solution),
      guide: { solutionId: solution.id, stepIndex: 0, total: solution.pasos.length, attempts: 0, issue: String(question).slice(0, 120) }
    };
  }

  if (options.categoryId) return categoryPrompt(options.categoryId);
  return { type: 'clarify', text: 'No quiero adivinar. ¿Qué tipo de aparato está fallando?', categories: categorias };
}

// El historial se guarda localmente. Si el navegador lo bloquea, el chat sigue funcionando.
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
