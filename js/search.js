// Filtrado tolerante a tildes en título, síntomas y categoría.
const normalize=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
export function searchSolutions(items,categories,query,category='todos'){const q=normalize(query.trim());return items.filter(item=>(category==='todos'||item.categoria===category)&&(!q||normalize([item.titulo,...item.sintomas,categories.find(c=>c.id===item.categoria)?.nombre].join(' ')).includes(q)))}
