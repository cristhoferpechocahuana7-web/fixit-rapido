// Router pequeño basado en hash; conserva compatibilidad con hosting estático.
export function getRoute(){const hash=location.hash||'#/inicio';const detail=hash.match(/^#\/solucion\/([\w-]+)$/);const cat=hash.match(/^#\/categoria\/([\w-]+)$/);if(detail)return{view:'detalle',id:decodeURIComponent(detail[1])};if(cat)return{view:'categoria',id:decodeURIComponent(cat[1])};return{view:hash.slice(2)||'inicio'}}
export function navigate(hash){location.hash=hash}
