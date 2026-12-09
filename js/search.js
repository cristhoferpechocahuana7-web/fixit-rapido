// El buscador comparte los sinónimos del asistente para encontrar frases cotidianas.
const normalize=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim().replace(/\bwi fi\b/g,'wifi');
export function searchSolutions(items,categories,query,category='todos'){
  const q=normalize(query.trim());
  return items.filter(item=>{
    if(category!=='todos'&&item.categoria!==category)return false;
    if(!q)return true;
    const cat=categories.find(c=>c.id===item.categoria);
    return normalize([item.titulo,...item.sintomas,...(item.keywords||[]),cat?.nombre,cat?.descripcion].join(' ')).includes(q);
  });
}
