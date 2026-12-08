// Árbol breve de conectividad que termina en una recomendación práctica.
export const questions=[
 {id:'internet',text:'¿Este equipo tiene acceso a internet?',yes:'ok',no:'otros'},
 {id:'otros',text:'¿Otros equipos de la misma red sí tienen internet?',yes:'equipo',no:'router'},
 {id:'router',text:'¿Las luces de Internet/WAN del router están estables?',yes:'proveedor',no:'reiniciar-router'},
 {id:'equipo',text:'¿La conexión funciona al acercarte al router o usar cable?',yes:'wifi',no:'dns'},
 {id:'ok',text:'¿Puedes abrir varios sitios y mantener conexión estable?',yes:'fin-ok',no:'lento'}
];
export const outcomes={ok:{title:'Conexión operativa',text:'La conexión responde. Si solo falla una aplicación, revisa su estado y configuración.'},'reiniciar-router':{title:'Reinicia el router',text:'Desconecta la alimentación durante 30 segundos. Si las luces WAN siguen apagadas, contacta al proveedor.'},proveedor:{title:'Posible incidencia del proveedor',text:'Reinicia el router una vez. Si los demás equipos siguen sin conexión, informa la incidencia al proveedor de internet.'},equipo:{title:'Revisa este equipo',text:'Olvida y vuelve a conectar la red. Después renueva la IP y limpia DNS desde la guía Red y Wi-Fi.'},wifi:{title:'Señal Wi-Fi débil',text:'Acércate al punto de acceso. Comprueba interferencias o solicita revisar la cobertura.'},dns:{title:'Renueva IP y DNS',text:'Prueba ipconfig /renew y ipconfig /flushdns en Terminal. Consulta la guía de conexión Wi-Fi.'},'fin-ok':{title:'Sin fallas detectadas',text:'La red funciona. Revisa si el problema se limita a un servicio o sitio web.'},lento:{title:'Conexión inestable o lenta',text:'Pausa descargas, acércate al router y ejecuta una prueba ping. Revisa la guía Wi-Fi lento.'}};
