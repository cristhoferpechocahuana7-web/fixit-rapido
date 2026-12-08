// Persistencia de favoritos con fallback seguro si localStorage está bloqueado.
const KEY='feria-tecnica:favoritos';
export function getFavorites(){try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value:[]}catch{return[]}}
export function toggleFavorite(id){const items=getFavorites();const next=items.includes(id)?items.filter(x=>x!==id):[...items,id];try{localStorage.setItem(KEY,JSON.stringify(next))}catch{}return next}
