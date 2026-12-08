// Catálogo local de guías: cinco categorías con cuatro soluciones cada una.
const make=(id,categoria,titulo,sintomas,pasos,comandos=[],dificultad='Básico',minutos=5)=>({id,categoria,titulo,sintomas,pasos,comandos,dificultad,tiempo:`${minutos} min`});
export const categorias=[
 {id:'red',nombre:'Red y Wi-Fi',icono:'wifi',descripcion:'Conectividad, DNS y acceso a internet'},
 {id:'pc',nombre:'PC lenta',icono:'computer',descripcion:'Rendimiento y mantenimiento de Windows'},
 {id:'impresora',nombre:'Impresoras',icono:'printer',descripcion:'Cola, conexión y calidad de impresión'},
 {id:'cuentas',nombre:'Cuentas y permisos',icono:'user',descripcion:'Inicio de sesión, acceso y seguridad'},
 {id:'diagnostico',nombre:'Comandos de diagnóstico',icono:'terminal',descripcion:'Herramientas integradas de Windows'}
];
export const soluciones=[
make('wifi-sin-internet','red','Wi-Fi conectado, sin internet',['Windows indica conectado pero no cargan páginas','Otros equipos sí navegan'],['Confirma que el modo avión esté desactivado.','Desconecta el router 30 segundos y vuelve a encenderlo.','Abre Terminal como administrador y renueva la IP.','Vacía la caché DNS y prueba de nuevo.'],['ipconfig /release && ipconfig /renew','ipconfig /flushdns'],'Básico',8),
make('wifi-no-aparece','red','No aparece mi red Wi-Fi',['La red no figura en la lista','Otros equipos sí la detectan'],['Comprueba que el Wi-Fi esté activado y desactiva modo avión.','Acércate al router y actualiza la lista de redes.','Reinicia el adaptador desde Configuración > Red e Internet > Configuración de red avanzada.','Si persiste, actualiza el controlador desde Administrador de dispositivos.'],[],'Básico',7),
make('wifi-lento','red','Conexión Wi-Fi muy lenta',['Las páginas tardan o las videollamadas se cortan'],['Ejecuta una prueba de velocidad cerca del router.','Pausa descargas y desconecta dispositivos que no uses.','Reinicia router y PC; prueba la banda de 5 GHz si está disponible.','Comprueba pérdida de paquetes con ping al router.'],['ipconfig','ping -n 20 192.168.1.1'],'Básico',10),
make('dns-error','red','Error de DNS al abrir páginas',['El navegador informa que no encuentra el servidor'],['Verifica si puedes abrir la página usando otra red.','Limpia la caché DNS de Windows.','Reinicia el navegador y el router.','Si continúa, solicita al administrador revisar el DNS configurado.'],['ipconfig /flushdns','nslookup example.com'],'Intermedio',6),
make('inicio-lento','pc','Windows tarda mucho en iniciar',['El escritorio demora en responder tras encender'],['Abre Administrador de tareas con Ctrl+Shift+Esc.','En Aplicaciones de inicio, deshabilita lo que no necesites.','Deja al menos 15 % de espacio libre en el disco.','Reinicia el equipo y compara el tiempo de inicio.'],[],'Básico',10),
make('disco-lleno','pc','Poco espacio en disco',['Windows muestra alerta de almacenamiento'],['Abre Configuración > Sistema > Almacenamiento.','Usa Archivos temporales y revisa cada elemento antes de eliminarlo.','Vacía la Papelera si ya no necesitas esos archivos.','Mueve archivos personales a un almacenamiento autorizado.'],[],'Básico',8),
make('pc-se-congela','pc','La PC se congela o responde lento',['Programas dejan de responder'],['Guarda tu trabajo y reinicia el equipo.','En Administrador de tareas identifica procesos con alto uso de CPU o memoria.','Instala actualizaciones pendientes de Windows.','Repara la imagen de Windows y después verifica archivos del sistema.'],['DISM /Online /Cleanup-Image /RestoreHealth','sfc /scannow'],'Intermedio',25),
make('uso-disco-alto','pc','Uso del disco al 100 %',['El equipo tarda en abrir programas y el disco marca actividad alta'],['En Administrador de tareas ordena procesos por Disco.','Espera a que terminen actualizaciones o sincronizaciones activas.','Revisa el estado del volumen con CHKDSK en modo de análisis.','Si aparecen errores recurrentes, respalda datos y solicita revisión técnica.'],['chkdsk C: /scan'],'Intermedio',15),
make('impresora-sin-conexion','impresora','Impresora aparece sin conexión',['Windows no encuentra la impresora'],['Comprueba que esté encendida y sin luces de error.','Verifica que PC e impresora compartan la misma red o cable USB.','En Configuración > Bluetooth y dispositivos > Impresoras, abre la cola y desactiva Usar impresora sin conexión.','Reinicia impresora y PC.'],[],'Básico',7),
make('cola-atascada','impresora','Documento atascado en la cola',['Los trabajos no imprimen y no se pueden cancelar'],['Cancela los trabajos desde la cola de impresión.','Abre Terminal como administrador.','Detén el servicio de cola, borra archivos temporales de impresión y vuelve a iniciar el servicio.','Envía una página de prueba.'],['net stop spooler','net start spooler'],'Intermedio',10),
make('impresora-no-imprime','impresora','La impresora no imprime',['El trabajo desaparece o no sale ninguna hoja'],['Confirma papel, tinta o tóner y que no haya atasco.','Imprime una página de prueba desde Propiedades de impresora.','Asegura que sea la impresora predeterminada correcta.','Actualiza o reinstala el controlador desde el sitio del fabricante.'],[],'Básico',8),
make('impresion-borrosa','impresora','Impresión borrosa o con líneas',['Texto con manchas, líneas o colores incompletos'],['Comprueba niveles de tinta o tóner.','Ejecuta limpieza y alineación desde el software de la impresora.','Usa papel adecuado y configura el tipo de papel correcto.','Repite la página de prueba; si persiste, consulta mantenimiento del fabricante.'],[],'Básico',12),
make('no-puedo-iniciar-sesion','cuentas','No puedo iniciar sesión en Windows',['Contraseña rechazada o perfil temporal'],['Comprueba idioma y distribución del teclado en la pantalla de inicio.','Verifica conexión a internet si la cuenta es institucional o Microsoft.','Usa las opciones oficiales de recuperación de contraseña.','Contacta al administrador si la cuenta pertenece a la institución.'],[],'Básico',10),
make('acceso-denegado','cuentas','Acceso denegado a un archivo',['No tienes permiso para abrir o editar'],['Confirma que abriste la cuenta institucional correcta.','Solicita acceso al propietario del archivo o carpeta.','No cambies permisos del sistema ni tomes propiedad de carpetas compartidas.','Si es un equipo administrado, envía el mensaje de error al soporte TI.'],[],'Básico',5),
make('cuenta-bloqueada','cuentas','Cuenta institucional bloqueada',['El acceso falla tras varios intentos'],['Deja de probar contraseñas para evitar extender el bloqueo.','Revisa el portal institucional de autoservicio.','Restablece la contraseña mediante el canal oficial.','Si no se desbloquea, contacta al área de soporte verificando tu identidad.'],[],'Básico',8),
make('permisos-aplicacion','cuentas','Una aplicación solicita permisos',['La app no puede usar cámara, micrófono o archivos'],['Comprueba que la aplicación provenga de una fuente confiable.','Abre Configuración > Privacidad y seguridad.','Permite solo el recurso que la aplicación necesita.','Cierra y vuelve a abrir la aplicación para verificar.'],[],'Básico',5),
make('ver-configuracion-ip','diagnostico','Consultar configuración de red',['Necesitas conocer IP, puerta de enlace y DNS'],['Abre Símbolo del sistema o Terminal.','Ejecuta el comando y localiza el adaptador activo.','Anota IPv4, puerta de enlace y servidores DNS para soporte.'],['ipconfig /all'],'Básico',3),
make('probar-conectividad','diagnostico','Probar conexión con ping',['Quieres saber si un host responde'],['Abre Terminal.','Prueba primero la puerta de enlace y luego un host conocido.','La pérdida total puede indicar bloqueo ICMP; contrasta con el navegador.'],['ping 192.168.1.1','ping 8.8.8.8'],'Básico',3),
make('ruta-red','diagnostico','Ver la ruta hasta un servidor',['La conexión falla en algún tramo'],['Abre Terminal.','Ejecuta tracert con el nombre del destino.','Comparte el resultado con soporte; no publiques rutas con datos sensibles.'],['tracert example.com'],'Intermedio',4),
make('reparar-red-winsock','diagnostico','Restablecer catálogo Winsock',['La red falla tras instalar software o VPN'],['Guarda tu trabajo y abre Terminal como administrador.','Restablece el catálogo Winsock.','Reinicia Windows para aplicar el cambio y vuelve a probar.'],['netsh winsock reset'],'Intermedio',8)
];
// Términos cotidianos y sinónimos que el asistente usa para encontrar cada guía.
const keywordsBySolution={
 'wifi-sin-internet':['wifi','wi fi','sin internet','no tengo internet','no conecta','no navega','sin conexion','red caida','internet caido'],
 'wifi-no-aparece':['wifi','no aparece','no veo la red','red invisible','no encuentra red','inalambrica'],
 'wifi-lento':['wifi','internet lento','conexion lenta','se corta','videollamada','lento'],
 'dns-error':['dns','no abre paginas','no encuentra servidor','error de pagina','navegador'],
 'inicio-lento':['pc lenta','computadora lenta','compu lenta','arranque lento','tarda en iniciar','demora'],
 'disco-lleno':['disco lleno','poco espacio','almacenamiento','sin espacio','borrar archivos'],
 'pc-se-congela':['se traba','se congela','computadora congelada','no responde','compu lenta','lento'],
 'uso-disco-alto':['disco al 100','disco lento','uso de disco','pc lenta','se demora'],
 'impresora-sin-conexion':['impresora desconectada','sin conexion','offline','no detecta impresora','impresora'],
 'cola-atascada':['cola de impresion','documento atascado','trabajo pendiente','no cancela','impresora trabada'],
 'impresora-no-imprime':['impresora','no imprime','no sale la hoja','no imprime nada','imprimir'],
 'impresion-borrosa':['borroso','borrosa','imprime borroso','impresion borrosa','lineas','manchas','tinta','impresion mala','impresora'],
 'no-puedo-iniciar-sesion':['contrasena','password','no puedo entrar','no inicia sesion','login','cuenta'],
 'acceso-denegado':['acceso denegado','permisos','no puedo abrir','archivo bloqueado','sin acceso'],
 'cuenta-bloqueada':['cuenta bloqueada','contrasena olvidada','olvide mi contrasena','olvide password','restablecer cuenta'],
 'permisos-aplicacion':['permisos app','permiso aplicacion','camara','microfono','privacidad'],
 'ver-configuracion-ip':['ipconfig','direccion ip','ver mi ip','configuracion de red','puerta de enlace'],
 'probar-conectividad':['ping','probar internet','probar conexion','host no responde'],
 'ruta-red':['tracert','ruta de red','trazar ruta','servidor inaccesible'],
 'reparar-red-winsock':['winsock','netsh','restablecer red','red dañada','vpn']
};
soluciones.forEach(solution=>{solution.keywords=keywordsBySolution[solution.id]||[]});
