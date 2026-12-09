// Asistente amable: pasos cortos, controles grandes y funcionamiento local.
import { categorias, soluciones } from './data.js';
import { getRoute } from './router.js';
import { getBotResponse, getConversationHistory, saveConversationHistory, clearConversationHistory, normalizeText } from './bot.js';
import { askAI, aiEnabled } from './ai-adapter.js';
import { toggleFavorite, getFavorites } from './favorites.js';

const svg = {
  chat: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.5-.8L4 20l1.8-4.2A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  speak: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  restart: '<path d="M3 12a9 9 0 1 0 2.64-6.36L3 8"/><path d="M3 3v5h5"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${svg[name]}</svg>`;
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const sourceMarkup = sources => {
  const links = (sources || []).filter(source => typeof source?.url === 'string' && source.url.startsWith('https://'));
  return links.length ? `<div class="assistant-sources"><strong>Fuentes de referencia</strong>${links.map(source => `<a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.nombre || 'Guía del fabricante')}</a>`).join('')}</div>` : '';
};
const startChoices = [
  { label: 'Computadora', category: 'pc' },
  { label: 'Celular o tableta', category: 'movil' },
  { label: 'Red Wi-Fi', category: 'red' },
  { label: 'Impresora', category: 'impresora' },
  { label: 'Pantalla o accesorios', category: 'dispositivos' },
  { label: 'Televisor u otro aparato', category: 'otros-equipos' },
  { label: 'Aplicación', category: 'aplicaciones' },
  { label: 'Cuenta', category: 'cuentas' }
];
const replyOptions = ['Sí', 'No', 'No entiendo', 'Ya lo hice'];

export function setupAssistant() {
  document.body.insertAdjacentHTML('beforeend', `
    <button class="assistant-fab" type="button" aria-label="Abrir Asistente Fix" aria-expanded="false">${icon('chat')}<span>Asistente Fix</span></button>
    <section class="assistant-panel" role="dialog" aria-modal="true" aria-labelledby="assistant-title" aria-hidden="true" hidden>
      <header class="assistant-header"><div class="assistant-heading"><img class="assistant-mark" src="./icons/fix-hello.jpg" alt=""><div><h2 id="assistant-title">Asistente Fix</h2><p>Vamos paso a paso</p></div></div><div class="assistant-header-actions"><button type="button" class="assistant-icon-button" data-close-chat aria-label="Cerrar asistente">${icon('close')}</button></div></header>
      <nav class="assistant-tools" aria-label="Opciones de lectura"><button type="button" data-font="down" aria-label="Disminuir letra">A−</button><button type="button" data-font="up" aria-label="Aumentar letra">A+</button><button type="button" data-technical aria-pressed="false">Más detalle técnico</button><button type="button" data-simplify>No entiendo</button><button type="button" data-clear-chat>Empezar de nuevo</button></nav>
      <div class="assistant-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <form class="assistant-form"><label class="sr-only" for="assistant-input">Escribe tu problema técnico</label><input id="assistant-input" name="message" maxlength="500" autocomplete="off" placeholder="Cuéntame qué ocurre…" required><button type="submit" class="assistant-send" aria-label="Enviar mensaje">${icon('send')}</button></form>
    </section>`);

  const fab = document.querySelector('.assistant-fab');
  const panel = document.querySelector('.assistant-panel');
  const log = panel.querySelector('.assistant-messages');
  const form = panel.querySelector('.assistant-form');
  const input = panel.querySelector('#assistant-input');
  let messages = getConversationHistory()
    .filter(message => message && ['user','assistant'].includes(message.role) && typeof message.text === 'string')
    .map(message => ({ ...message,
      solutionIds: Array.isArray(message.solutionIds) ? message.solutionIds.filter(id => typeof id === 'string') : [],
      categories: Array.isArray(message.categories) ? message.categories.filter(id => typeof id === 'string') : [],
      quickReplies: Array.isArray(message.quickReplies) ? message.quickReplies.filter(reply => typeof reply === 'string') : []
    }));
  let isTyping = false;
  const lastSavedAssistant = [...messages].reverse().find(message => message.role === 'assistant');
  const savedGuide = lastSavedAssistant?.guide;
  const savedGuideSolution = savedGuide && soluciones.find(item => item.id === savedGuide.solutionId);
  let activeGuide = savedGuide && savedGuideSolution
    && Number.isInteger(savedGuide.stepIndex) && savedGuide.stepIndex >= 0
    && Number.isInteger(savedGuide.total) && savedGuide.total > 0
    ? { ...savedGuide, steps: Array.isArray(savedGuide.steps) ? savedGuide.steps.filter(step => typeof step === 'string').slice(0, 6) : undefined }
    : null;
  let activeSafety = lastSavedAssistant?.flowType === 'safety';
  let fontSize = 17;
  let technicalMode = false;

  function routeContext() {
    const route = getRoute();
    if (route.view === 'detalle') {
      const solution = soluciones.find(item => item.id === route.id);
      if (solution) return { title: solution.titulo, symptoms: solution.sintomas, steps: solution.pasos, system: '' };
    }
    if (route.view === 'categoria') {
      const category = categorias.find(item => item.id === route.id);
      if (category) return { title: category.nombre, symptoms: soluciones.filter(item => item.categoria === category.id).map(item => item.titulo), steps: [], system: '' };
    }
    return null;
  }

  function welcomeMarkup() {
    return `<div class="chat-welcome"><div class="chat-welcome-intro"><img src="./icons/fix-hello.jpg" alt="Fix, tu compañero de soporte" class="welcome-mascot"><div class="welcome-copy"><p>Hola, soy Fix. Vamos a revisarlo juntos.</p><h3>Para empezar, ¿qué equipo tiene el problema?</h3><span>Elige una opción o escríbeme con tus palabras.</span></div></div><div class="chat-chips chat-start-choices">${startChoices.map(choice => `<button class="chat-chip" type="button" data-start-category="${choice.category}" data-start-label="${escapeHTML(choice.label)}">${escapeHTML(choice.label)}</button>`).join('')}</div></div>`;
  }

  // Cambia la expresión de Fix según la respuesta para dar contexto visual.
  function mascotExpression(message) {
    const type = message.flowType;
    if (type === 'emergency' || type === 'safety') return 'fix-warning.jpg';
    if (type === 'greeting') return 'fix-hello.jpg';
    if (type === 'thanks') return 'fix-happy.jpg';
    if (/bien hecho|se soluciono|resuelto|perfecto/i.test(message.text)) return 'fix-success.jpg';
    if (type === 'guide') return 'fix-pointing.jpg';
    if (message.progress) return 'fix-helpful.jpg';
    if (type === 'simplify') return 'fix-thinking.jpg';
    if (type === 'clarify' && /raro|rojo|desconocido/i.test(message.text)) return 'fix-surprised.jpg';
    if (type === 'clarify' || type === 'out-of-scope') return 'fix-curious.jpg';
    if (message.solutionIds?.length) return 'fix-working.jpg';
    return 'fix-curious.jpg';
  }

  function solutionMarkup(id) {
    const solution = soluciones.find(item => item.id === id);
    if (!solution) return '';
    const favorite = getFavorites().includes(id);
    const commands = solution.comandos.map(command => `<div class="assistant-command"><code>${escapeHTML(command)}</code><button type="button" class="assistant-copy" data-copy="${escapeHTML(command)}" aria-label="Copiar comando ${escapeHTML(command)}">${icon('copy')}<span>Copiar</span></button></div>`).join('');
    const steps = technicalMode ? solution.pasos : solution.pasos.slice(0, 3);
    return `<article class="assistant-solution"><p class="assistant-solution-category">${escapeHTML(categorias.find(category => category.id === solution.categoria)?.nombre || 'Soporte TI')}</p><h3>${escapeHTML(solution.titulo)}</h3><p class="assistant-meta">${escapeHTML(solution.dificultad)} · ${escapeHTML(solution.tiempo)}</p><ol>${steps.map(step => `<li>${escapeHTML(step)}</li>`).join('')}</ol><p class="assistant-meta"><strong>Si no funciona:</strong> ${escapeHTML(solution.siNoFunciona || 'Pide ayuda a una persona de soporte.')}</p>${commands}${sourceMarkup(solution.fuentes)}<div class="assistant-solution-actions"><a class="assistant-full-solution" data-assistant-solution href="#/solucion/${encodeURIComponent(id)}">Ver guía completa</a><button class="assistant-save" type="button" data-assistant-favorite="${escapeHTML(id)}" aria-pressed="${favorite}">${icon('star')}<span>${favorite ? 'Guardado' : 'Guardar en favoritos'}</span></button></div></article>`;
  }

  function messageMarkup(message, isLastAssistant) {
    const paragraphs = escapeHTML(message.text).split('\n').map(line => `<p>${line}</p>`).join('');
    const solutions = message.role === 'assistant' ? (message.solutionIds || []).map(solutionMarkup).join('') : '';
    const progress = message.progress ? `<p class="assistant-progress" aria-label="Paso ${message.progress.step} de ${message.progress.total}">Paso ${message.progress.step} de ${message.progress.total}</p>` : '';
    const categoriesMarkup = message.categories?.length ? `<div class="chat-chips">${message.categories.map(id => { const category = categorias.find(item => item.id === id); return category ? `<button type="button" class="chat-chip" data-category-id="${category.id}">${escapeHTML(category.nombre)}</button>` : ''; }).join('')}</div>` : '';
    const choices = Array.isArray(message.quickReplies) ? message.quickReplies : (message.progress ? replyOptions : []);
    const replies = isLastAssistant ? `${choices.length ? `<div class="assistant-replies">${choices.map(reply => `<button type="button" class="assistant-reply" data-reply="${escapeHTML(reply)}">${escapeHTML(reply)}</button>`).join('')}</div>` : ''}<div class="assistant-message-tools"><button type="button" data-speak="${escapeHTML(message.text)}">${icon('speak')}<span>Leer respuesta</span></button></div>` : '';
    const bubble = `<div class="message-bubble">${paragraphs}${progress}${solutions}${categoriesMarkup}${replies}</div>`;
    const assistantMessage = `<img class="assistant-mascot" src="./icons/${mascotExpression(message)}" alt="" loading="lazy">${bubble}`;
    return `<div class="chat-message ${message.role === 'user' ? 'from-user' : 'from-assistant'}"><span class="message-author">${message.role === 'user' ? 'Tú' : 'Asistente Fix'}</span>${message.role === 'user' ? bubble : `<div class="assistant-message-row">${assistantMessage}</div>`}</div>`;
  }

  function renderMessages() {
    const lastAssistant = messages.findLastIndex ? messages.findLastIndex(message => message.role === 'assistant') : messages.map(message => message.role).lastIndexOf('assistant');
    log.innerHTML = `${messages.length ? messages.map((message, index) => messageMarkup(message, index === lastAssistant)).join('') : welcomeMarkup()}${isTyping ? '<div class="typing-indicator" aria-label="Fix está escribiendo"><img src="./icons/fix-tool.jpg" alt="" class="typing-mascot"><span></span><span></span><span></span><span class="typing-label">Fix está escribiendo</span></div>' : ''}`;
    log.scrollTop = log.scrollHeight;
  }

  function open() {
    panel.hidden = false; panel.setAttribute('aria-hidden', 'false'); fab.setAttribute('aria-expanded', 'true');
    document.body.classList.add('assistant-open'); renderMessages(); input.focus();
  }
  function close() {
    panel.hidden = true; panel.setAttribute('aria-hidden', 'true'); fab.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('assistant-open'); fab.focus();
  }
  function addMessage(message) {
    messages.push({ ...message, time: Date.now() });
    messages = messages.slice(-80);
    saveConversationHistory(messages);
  }
  function guideStep(guide, intro = false) {
    const solution = soluciones.find(item => item.id === guide.solutionId);
    const steps = guide.steps || solution?.pasos;
    if (!steps?.length) return { text: 'No encuentro esa guía. Cuéntame de nuevo qué está pasando.' };
    const index = Math.min(guide.stepIndex, steps.length - 1);
    guide.stepIndex = index;
    guide.confirming = false;
    return {
      text: `${intro ? 'Tranquilo, esto es común y tiene solución.' : 'Gracias por intentarlo. Vamos con calma.'}\nPaso ${index + 1} de ${steps.length}: ${steps[index]}\n¿Pudiste hacerlo?`,
      solutionIds: solution ? [solution.id] : [], progress: { step: index + 1, total: steps.length }, guide
    };
  }
  function guidedReply(answer) {
    const normalized = normalizeText(answer);
    if (activeSafety) {
      if (/desaparecieron|pedido de dinero/.test(normalized)) {
        activeSafety = false;
        return { type: 'emergency', text: 'Apaga el equipo y no conectes memorias ni discos. No pagues ni borres archivos. Pide ayuda a un técnico de confianza.' };
      }
      if (/^no se$/.test(normalized)) {
        activeSafety = false;
        return { text: 'No abras avisos ni descargues nada. Pide a una persona de confianza que revise el equipo.' };
      }
    }
    if (!activeGuide) return null;
    if (/no entiendo|explica|mas simple/.test(normalized)) {
      const solution = soluciones.find(item => item.id === activeGuide.solutionId);
      const step = (activeGuide.steps || solution?.pasos)?.[activeGuide.stepIndex] || 'Haz solo el paso que aparece en pantalla.';
      const simpler = step.replace(/^Abre /i, 'Busca y toca ').replace(/^Comprueba /i, 'Mira si ').replace(/^Reinicia /i, 'Apaga y vuelve a encender ');
      return { text: `Claro, no hay problema.\nDicho de otra forma: ${simpler}\n¿Qué ves ahora? A) Lo encontré B) No lo encuentro`, solutionIds: [activeGuide.solutionId], progress: { step: activeGuide.stepIndex + 1, total: activeGuide.total } };
    }
    if (/^(si|ya se soluciono|funciono)$/.test(normalized)) {
      if (!activeGuide.confirming) { activeGuide.confirming = true; return { text: 'Bien. ¿Se solucionó el problema?' }; }
      activeGuide = null;
      return { text: '¡Bien hecho! Guarda tus cambios. Para prevenirlo, reinicia el equipo de vez en cuando y mantén tus cables bien conectados.' };
    }
    if (/^(no)$/.test(normalized) && !activeGuide.confirming) {
      return { text: 'Está bien. ¿Qué ves ahora? A) No encuentro el botón B) Apareció un aviso', progress: { step: activeGuide.stepIndex + 1, total: activeGuide.total } };
    }
    if (/^(ya lo hice|listo|hecho)$/.test(normalized) && !activeGuide.confirming) {
      activeGuide.confirming = true;
      return { text: 'Gracias. ¿Se solucionó el problema?' };
    }
    if (/^(no|ya lo hice|listo|hecho)$/.test(normalized) && activeGuide.confirming) {
      activeGuide.attempts += 1;
      if (activeGuide.attempts >= 2) {
        const summary = `Resumen para soporte: “${activeGuide.issue}”; probé los pasos iniciales y el problema continúa.`;
        activeGuide = null;
        return { text: `Gracias por probar. Puedes mostrar esto a un técnico:\n${summary}\nNo compartas contraseñas ni códigos.` };
      }
      activeGuide.stepIndex += 1;
      const solution = soluciones.find(item => item.id === activeGuide.solutionId);
      const steps = activeGuide.steps || solution?.pasos;
      if (steps && activeGuide.stepIndex < steps.length) return guideStep(activeGuide);
      activeGuide = null;
      return { text: 'Gracias por intentarlo. Si sigue igual, muéstrale el mensaje a una persona de soporte.' };
    }
    return null;
  }

  async function send(text, categoryId = null, startCategory = false) {
    const cleanText = String(text).trim().slice(0, 500);
    if (!cleanText || isTyping) return;
    const previousHistory = messages.slice(-8).map(message => ({ role: message.role, text: message.text }));
    addMessage({ role: 'user', text: cleanText }); input.value = ''; isTyping = true; renderMessages();
    await new Promise(resolve => setTimeout(resolve, 260));

    const followed = guidedReply(cleanText);
    const localReply = followed || getBotResponse(cleanText, categoryId ? { categoryId, startCategory } : {});
    if (localReply.type === 'safety') activeSafety = true;
    if (localReply.type === 'emergency') activeSafety = false;
    if (localReply.guide) {
      activeGuide = { ...localReply.guide };
      localReply.progress = { step: activeGuide.stepIndex + 1, total: activeGuide.total };
    }
    let replyText = localReply.text;
    let context = routeContext();
    const system = normalizeText(cleanText).match(/\b(windows|android|iphone|ios|ipad|mac|macos|linux|chromeos)\b/)?.[0] || '';
    if (context && system) context.system = system;
    const matchedSolutions = (localReply.solutions || localReply.solutionIds || []).map(solution => typeof solution === 'string' ? soluciones.find(item => item.id === solution) : solution).filter(Boolean).slice(0, 3);
    const relatedGuides = matchedSolutions.map(solution => ({ title: solution.titulo, symptoms: solution.sintomas, steps: solution.pasos, sources: solution.fuentes || [] }));
    if (context) context.relatedGuides = relatedGuides;
    else if (relatedGuides.length) context = { title: relatedGuides[0].title, symptoms: relatedGuides[0].symptoms, steps: relatedGuides[0].steps, system, relatedGuides };
    if (!followed && !startCategory && aiEnabled && !['greeting','thanks','out-of-scope','emergency','safety','simplify'].includes(localReply.type)) {
      try {
        const aiReply = await askAI({ message: cleanText, context, history: previousHistory });
        if (aiReply) replyText = aiReply;
      } catch { /* El guía local responde si falla la red o el servicio. */ }
    }
    addMessage({ role: 'assistant', text: replyText, quickReplies: localReply.quickReplies, solutionIds: (localReply.solutions || localReply.solutionIds || []).map(solution => typeof solution === 'string' ? solution : solution.id), categories: (localReply.categories || []).map(category => category.id), progress: localReply.progress, guide: activeGuide ? { ...activeGuide } : null, flowType: localReply.type });
    isTyping = false; renderMessages();
  }

  fab.addEventListener('click', open);
  panel.addEventListener('click', event => {
    if (event.target.closest('[data-close-chat]')) { close(); return; }
    if (event.target.closest('[data-clear-chat]')) { messages = []; activeGuide = null; activeSafety = false; clearConversationHistory(); renderMessages(); input.focus(); return; }
    const prompt = event.target.closest('[data-prompt]');
    if (prompt) { send(prompt.dataset.prompt); return; }
    const startChoice = event.target.closest('[data-start-category]');
    if (startChoice) { send(startChoice.dataset.startLabel, startChoice.dataset.startCategory, true); return; }
    const reply = event.target.closest('[data-reply]');
    if (reply) { send(reply.dataset.reply); return; }
    if (event.target.closest('[data-simplify]')) { send('No entiendo'); return; }
    const font = event.target.closest('[data-font]');
    if (font) { fontSize = Math.max(16, Math.min(24, fontSize + (font.dataset.font === 'up' ? 2 : -2))); panel.style.setProperty('--assistant-font-size', `${fontSize}px`); return; }
    const technical = event.target.closest('[data-technical]');
    if (technical) { technicalMode = !technicalMode; technical.setAttribute('aria-pressed', String(technicalMode)); technical.textContent = technicalMode ? 'Menos detalle técnico' : 'Más detalle técnico'; renderMessages(); return; }
    const speak = event.target.closest('[data-speak]');
    if (speak) {
      if (!('speechSynthesis' in window)) { speak.querySelector('span').textContent = 'Lectura no disponible'; return; }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speak.dataset.speak);
      utterance.lang = 'es-ES'; window.speechSynthesis.speak(utterance); return;
    }
    const copy = event.target.closest('[data-copy]');
    if (copy) { navigator.clipboard?.writeText(copy.dataset.copy).then(() => { copy.querySelector('span').textContent = 'Copiado'; }).catch(() => { copy.querySelector('span').textContent = 'Copia manual'; }); return; }
    const categoryChip = event.target.closest('[data-category-id]');
    if (categoryChip) { const category = categorias.find(item => item.id === categoryChip.dataset.categoryId); if (category) send(`Quiero ayuda en ${category.nombre}`, category.id); return; }
    const favorite = event.target.closest('[data-assistant-favorite]');
    if (favorite) { const id = favorite.dataset.assistantFavorite; toggleFavorite(id); const saved = getFavorites().includes(id); favorite.setAttribute('aria-pressed', String(saved)); favorite.querySelector('span').textContent = saved ? 'Guardado' : 'Guardar en favoritos'; return; }
    if (event.target.closest('[data-assistant-solution]')) close();
  });
  form.addEventListener('submit', event => { event.preventDefault(); send(input.value); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) close(); });
  renderMessages();
}
