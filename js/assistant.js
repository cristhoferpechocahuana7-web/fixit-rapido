// Interfaz del chat y unión entre el bot local, favoritos y adaptador IA opcional.
import { categorias, soluciones } from './data.js';
import { getBotResponse, getConversationHistory, saveConversationHistory, clearConversationHistory } from './bot.js';
import { askAI, aiEnabled } from './ai-adapter.js';
import { toggleFavorite, getFavorites } from './favorites.js';

const svg = {
  chat: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.5-.8L4 20l1.8-4.2A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${svg[name]}</svg>`;
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const quickPrompts = ['Sin internet', 'PC lenta', 'Impresora no imprime', 'Olvidé mi contraseña'];

export function setupAssistant() {
  document.body.insertAdjacentHTML('beforeend', `
    <button class="assistant-fab" type="button" aria-label="Abrir Asistente Fix" aria-expanded="false">${icon('chat')}<span>Asistente Fix</span></button>
    <section class="assistant-panel" role="dialog" aria-modal="true" aria-labelledby="assistant-title" aria-hidden="true" hidden>
      <header class="assistant-header"><div class="assistant-heading"><img class="assistant-mark" src="./icons/logo.png" alt=""><div><h2 id="assistant-title">Asistente Fix</h2><p>Ayuda técnica paso a paso</p></div></div><div class="assistant-header-actions"><button type="button" class="assistant-icon-button" data-clear-chat aria-label="Limpiar conversación">${icon('trash')}</button><button type="button" class="assistant-icon-button" data-close-chat aria-label="Cerrar asistente">${icon('close')}</button></div></header>
      <div class="assistant-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <form class="assistant-form"><label class="sr-only" for="assistant-input">Escribe tu problema técnico</label><input id="assistant-input" name="message" maxlength="500" autocomplete="off" placeholder="Describe tu problema…" required><button type="submit" class="assistant-send" aria-label="Enviar mensaje">${icon('send')}</button></form>
    </section>`);

  const fab = document.querySelector('.assistant-fab');
  const panel = document.querySelector('.assistant-panel');
  const log = panel.querySelector('.assistant-messages');
  const form = panel.querySelector('.assistant-form');
  const input = panel.querySelector('#assistant-input');
  let messages = getConversationHistory().filter(message => ['user','assistant'].includes(message.role));
  let isTyping = false;

  function welcomeMarkup() {
    return `<div class="chat-welcome"><p>Soy Asistente Fix. Cuéntame qué problema tienes o elige una consulta frecuente.</p><div class="chat-chips">${quickPrompts.map(prompt => `<button class="chat-chip" type="button" data-prompt="${escapeHTML(prompt)}">${escapeHTML(prompt)}</button>`).join('')}</div></div>`;
  }

  function solutionMarkup(id) {
    const solution = soluciones.find(item => item.id === id);
    if (!solution) return '';
    const favorite = getFavorites().includes(id);
    const commands = solution.comandos.map(command => `<div class="assistant-command"><code>${escapeHTML(command)}</code><button type="button" class="assistant-copy" data-copy="${escapeHTML(command)}" aria-label="Copiar ${escapeHTML(command)}">${icon('copy')}<span>Copiar</span></button></div>`).join('');
    return `<article class="assistant-solution"><p class="assistant-solution-category">${escapeHTML(categorias.find(category => category.id === solution.categoria)?.nombre || 'Soporte TI')}</p><h3>${escapeHTML(solution.titulo)}</h3><p class="assistant-meta">${escapeHTML(solution.dificultad)} · ${escapeHTML(solution.tiempo)}</p><ol>${solution.pasos.slice(0, 3).map(step => `<li>${escapeHTML(step)}</li>`).join('')}</ol>${commands}<div class="assistant-solution-actions"><a class="assistant-full-solution" data-assistant-solution href="#/solucion/${encodeURIComponent(id)}">Ver solución completa</a><button class="assistant-save" type="button" data-assistant-favorite="${escapeHTML(id)}" aria-pressed="${favorite}">${icon('star')}<span>${favorite ? 'Guardado' : 'Guardar en favoritos'}</span></button></div></article>`;
  }

  function messageMarkup(message) {
    const content = message.role === 'user' ? `<p>${escapeHTML(message.text)}</p>` : `<p>${escapeHTML(message.text)}</p>${(message.solutionIds || []).map(solutionMarkup).join('')}${message.categories?.length ? `<div class="chat-chips">${message.categories.map(id => { const category = categorias.find(item => item.id === id); return category ? `<button type="button" class="chat-chip" data-category-id="${category.id}">${escapeHTML(category.nombre)}</button>` : ''; }).join('')}</div>` : ''}`;
    return `<div class="chat-message ${message.role === 'user' ? 'from-user' : 'from-assistant'}"><span class="message-author">${message.role === 'user' ? 'Tú' : 'Asistente Fix'}</span><div class="message-bubble">${content}</div></div>`;
  }

  function renderMessages() {
    log.innerHTML = `${messages.length ? messages.map(messageMarkup).join('') : welcomeMarkup()}${isTyping ? '<div class="typing-indicator" aria-label="Asistente Fix está escribiendo"><span></span><span></span><span></span><span class="typing-label">Asistente Fix está escribiendo</span></div>' : ''}`;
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

  async function send(text, categoryId = null) {
    const cleanText = String(text).trim().slice(0, 500);
    if (!cleanText || isTyping) return;
    addMessage({ role: 'user', text: cleanText }); input.value = ''; isTyping = true; renderMessages();
    await new Promise(resolve => setTimeout(resolve, 320));
    const localReply = getBotResponse(cleanText, categoryId ? { categoryId } : {});
    let replyText = localReply.text;
    if (aiEnabled && !['greeting', 'thanks', 'out-of-scope'].includes(localReply.type)) {
      try { replyText = await askAI(cleanText) || replyText; }
      catch { /* Si falla el endpoint o no hay red, conservamos la respuesta local. */ }
    }
    addMessage({ role: 'assistant', text: replyText, solutionIds: (localReply.solutions || []).map(solution => solution.id), categories: (localReply.categories || []).map(category => category.id) });
    isTyping = false; renderMessages();
  }

  fab.addEventListener('click', open);
  panel.addEventListener('click', event => {
    if (event.target.closest('[data-close-chat]')) { close(); return; }
    if (event.target.closest('[data-clear-chat]')) { messages = []; clearConversationHistory(); renderMessages(); input.focus(); return; }
    const prompt = event.target.closest('[data-prompt]');
    if (prompt) { send(prompt.dataset.prompt); return; }
    const categoryChip = event.target.closest('[data-category-id]');
    if (categoryChip) { const category = categorias.find(item => item.id === categoryChip.dataset.categoryId); if (category) send(`Quiero ayuda en ${category.nombre}`, category.id); return; }
    const favorite = event.target.closest('[data-assistant-favorite]');
    if (favorite) { const id = favorite.dataset.assistantFavorite; toggleFavorite(id); const saved = getFavorites().includes(id); favorite.setAttribute('aria-pressed', String(saved)); favorite.querySelector('span').textContent = saved ? 'Guardado' : 'Guardar en favoritos'; return; }
    const solutionLink = event.target.closest('[data-assistant-solution]');
    if (solutionLink) close();
  });
  form.addEventListener('submit', event => { event.preventDefault(); send(input.value); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) close(); });
  renderMessages();
}
