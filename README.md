# FixIT

PWA académica para la carrera APSTI del IESTPH. **FixIT** reúne 73 guías breves en nueve categorías para redes, computadoras, impresoras, cuentas, pantallas, accesorios, móviles, aplicaciones y otros equipos conectados. Incluye búsqueda en vivo, favoritos locales, diagnóstico guiado, una prueba de conectividad y una página explicativa de arquitectura. Está construida con HTML5, CSS3 y JavaScript vanilla usando ES modules, sin frameworks ni compilación.

Incluye **Asistente Fix**, un chat offline basado en reglas locales, sinónimos y palabras clave del catálogo. Recomienda hasta tres guías, ofrece preguntas de aclaración y conserva la conversación en el dispositivo. El catálogo es una selección mantenida de procedimientos seguros y referencias oficiales; no descarga ni indexa todos los foros de Internet. El chat usa frases sencillas, pasos cortos, letra ajustable, respuestas rápidas y lectura en voz alta.

El robot **Fix** es la mascota de soporte: sus ilustraciones se usan en la bienvenida, mientras escribe y en respuestas de saludo, guía, éxito, duda y advertencia. Las poses optimizadas están en `icons/fix-*.jpg` y el Service Worker las precarga para mostrarlas también sin conexión.

## Ejecutar localmente

La paleta de FixIT usa azul niebla `#E3E8F8`, gris `#C0C5CD`, azul `#3E588F` y azul noche `#203562`. Los fondos permanecen claros incluso si el celular está en modo oscuro.

El navegador debe servir los módulos desde un servidor HTTP; no abras `index.html` directamente como `file://`. En ese modo el navegador bloquea los módulos y el Service Worker; la página ahora explica cómo abrir el enlace correcto.

1. Entra a la carpeta del proyecto.
2. Ejecuta `python -m http.server 8000` (o `npx serve .`).
3. Abre `http://localhost:8000`.

El Service Worker está habilitado en localhost. En despliegues públicos, usa HTTPS.

## Desplegar en GitHub Pages

Versión publicada: https://cristhoferpechocahuana7-web.github.io/fixit-rapido/. El sitio usa HTTPS y se redespliega en cada push a main.

1. Crea un repositorio y copia el contenido completo de esta carpeta a su raíz.
2. En GitHub, ve a **Settings > Pages**.
3. En **Build and deployment**, elige **GitHub Actions** como fuente.
4. El flujo `.github/workflows/pages.yml` publica la raíz del proyecto en cada push a `main`.
5. Espera la acción **Publicar FixIT en GitHub Pages** y abre la URL HTTPS indicada por GitHub Pages. Los enlaces usan rutas relativas para funcionar también en repositorios de proyecto.

Netlify y Vercel también pueden publicar directamente esta carpeta como sitio estático, sin comando de build.

## Generar APK con PWABuilder

1. Publica primero la aplicación bajo una URL HTTPS accesible.
2. Abre [PWABuilder](https://www.pwabuilder.com/) e introduce la URL pública.
3. Revisa el informe PWA y confirma que `manifest.webmanifest`, iconos y Service Worker se detectan correctamente.
4. Selecciona **Package for Stores > Android** y sigue el asistente para generar el paquete Android (TWA).
5. Conserva de forma segura las claves de firma y sigue las instrucciones de PWABuilder para probar o publicar el APK/AAB.

En iPhone y iPad se instala desde Safari con **Compartir > Añadir a pantalla de inicio**.

## Instalar FixIT en el celular

Abre [FixIT](https://cristhoferpechocahuana7-web.github.io/fixit-rapido/) con conexión. En Android, usa Chrome y toca **Instalar FixIT**; si el navegador no muestra el aviso, abre el menú y elige **Instalar app**. En iPhone, abre la página con Safari, toca **Compartir** y selecciona **Añadir a pantalla de inicio**. Después de la primera carga, el shell queda disponible sin conexión.

## Descargar APK Android

También puedes descargar el paquete Android firmado desde [FixIT-Android.apk](https://cristhoferpechocahuana7-web.github.io/fixit-rapido/downloads/FixIT-Android.apk). Instálalo desde el teléfono Android después de descargarlo. El paquete abre la versión web publicada de FixIT y conserva el modo sin conexión de la PWA; en iPhone se instala desde Safari, no mediante APK.

## Arquitectura

- `js/app.js`: arranque, renderizado y eventos.
- `js/router.js`: navegación por hash.
- `js/data.js`: categorías y soluciones.
- `js/search.js`: filtrado con normalización de tildes.
- `js/favorites.js`: favoritos con manejo de errores de `localStorage`.
- `js/diagnostic.js`: árbol de decisiones Sí/No.
- `js/install.js`: instalación y orientación para iOS.
- `js/bot.js`: normalización, coincidencia por puntuación, respuestas y almacenamiento del chat.
- `js/assistant.js`: panel del asistente, sugerencias, tarjetas de solución y acciones del chat.
- `js/wifi-test.js`: comprobación puntual de salida a Internet con límite de tiempo.
- `js/ai-adapter.js`: cliente opcional para un endpoint propio; apagado por defecto.
- `css/assistant.css`: botón flotante, panel fullscreen móvil, burbujas y controles del chat.
- `serverless-example/netlify/functions/chat.mjs`: función de ejemplo con secreto de servidor.
- `sw.js`: precaché del shell y estrategia cache-first para estáticos.
- `manifest.webmanifest`: metadatos de instalación.

## Probar Asistente Fix

1. Ejecuta el servidor local según la sección anterior y abre la app.
2. Pulsa **Asistente Fix** y prueba una sugerencia o escribe un síntoma.
3. En una respuesta con guías, prueba **Ver solución completa**, **Guardar en favoritos** y **Copiar** para los comandos disponibles.
4. Cierra y vuelve a abrir el panel: el historial se recupera desde `localStorage`. El botón de limpiar borra esa conversación.
5. Para probar el modo offline, carga una vez la app con conexión; después desconecta la red. El bot local y los recursos precargados no requieren endpoint.

La búsqueda y las guías locales cubren fallas comunes de computadoras, celulares, pantallas, periféricos, impresoras, redes y aplicaciones. Si no aparece una coincidencia, el bot pide más contexto en vez de asegurar un diagnóstico. Las referencias de fabricantes enlazan a instrucciones que pueden cambiar. No se recomienda abrir equipos ni manipular baterías, enchufes o circuitos.

Al abrir el chat, Fix pregunta qué equipo tiene la falla. Puedes tocar una categoría o escribir con tus palabras. Las respuestas rápidas ayudan a precisar el problema en el siguiente turno.

## Probar una red Wi-Fi

1. Abre **Inicio > Probar mi red Wi-Fi**.
2. Conecta el teléfono o computadora a la red que quieres revisar. Si quieres probar Wi-Fi y no datos móviles, desactiva temporalmente los datos del celular.
3. Pulsa **Probar conexión a Internet**. FixIT revisa si el navegador detecta una red y envía una solicitud pequeña al endpoint de conectividad de Google; no envía el chat ni archivos.
4. El tiempo mostrado es la respuesta a ese servidor, no una medición de megabits ni de la fuerza de señal. La página ofrece pasos manuales y comandos opcionales para Windows.

La prueba necesita Internet y no estará disponible sin conexión. El navegador no permite a una página medir directamente la intensidad del Wi-Fi, consultar la clave, o hacer ping al router. La guía local del resto de la aplicación sí funciona offline.

## Activar el modo IA opcional

El modo IA se mantiene apagado por defecto y requiere Internet y un servicio de servidor configurado. No es un buscador web ni una descarga de bases de datos: el modelo recibe la pregunta y las guías relacionadas del catálogo, y puede responder de forma más flexible. Despliega primero la función `serverless-example/netlify/functions/chat.mjs` como función Netlify y configura en el panel del sitio las variables `FIXIT_AI_API_KEY` (secreta, requerida), `FIXIT_AI_API_URL` (opcional) y `FIXIT_AI_MODEL` (opcional). No escribas la clave en el cliente.

Antes de `js/app.js` en `index.html`, configura el endpoint y habilita el adaptador:

```html
<script>
  window.FIXIT_AI_CONFIG = {
    enabled: true,
    endpoint: '/.netlify/functions/chat'
  };
</script>
```

Si usas otra función, apunta `endpoint` a su ruta. El adaptador envía la consulta, los mensajes recientes y las guías relacionadas al endpoint del sitio y vuelve automáticamente al bot local si falla la petición, se agota el tiempo de espera o no hay conexión. La conversación nunca incluye una API key del cliente.

## Lista de verificación

- [x] Catálogo ampliado: 73 guías organizadas en nueve categorías para TI y equipos electrónicos de uso común.
- [x] Sintaxis de los módulos JavaScript validada y todos los archivos requeridos presentes.
- [x] Manifest parseado y configuración de instalación e iconos (incluido maskable) comprobada.
- [x] Inicio y vista de primera pregunta del diagnóstico cargados en Chrome desde servidor local.
- [x] Revisados en código los filtros de búsqueda, almacenamiento de favoritos y pasos del árbol Sí/No.
- [x] Revisada la estrategia cache-first, rutas del shell y el fallback de navegación del Service Worker.
- [x] Revisadas reglas CSS mobile-first, safe area, tema claro/oscuro y objetivos táctiles de 44 px o más.
- [x] Asistente Fix funciona con reglas locales y el adaptador IA queda desactivado por defecto.
- [x] El chat inicia preguntando qué tipo de equipo presenta la falla y ofrece categorías como respuestas rápidas.
- [x] Nueva vista para probar conexión a Internet desde Wi-Fi, ver la respuesta del endpoint y copiar comandos de diagnóstico de Windows.
- [x] Chat y página de prueba revisados a 320 px: el contenido no excede el ancho de pantalla.
- [x] Probadas 20 consultas representativas del bot local (conectividad, equipos, impresoras, cuentas, comandos, saludo, agradecimiento y fuera de alcance).
- [x] Abierto el chat en navegador local y comprobada una respuesta con tres guías, comandos copiables y accesos a detalle/favoritos.
- [x] UI: respuesta con tres guías, acceso al detalle, controles de favorito y botones de copiar.
- [x] Favorito guardado desde el chat, visible en Favoritos y luego quitado.
- [x] Panel abierto a 320 px: pantalla completa y sin desborde horizontal.
- [x] Modo sin conexión: después de precargar el shell y detener el servidor local, Inicio cargó y el asistente contestó.
- [x] Guías en lenguaje cotidiano con una sección “Si no funciona” en las 20 soluciones iniciales.
- [x] Probados los escenarios de internet, PC lenta, impresora, contraseña de correo, aviso rojo, persona confundida y posible virus.
- [x] Controles del asistente: letra A+/A−, lectura en voz alta, respuestas grandes y botón “Empezar de nuevo”.
- [x] Botón de instalación disponible en la app publicada, con instrucciones para Safari en iPhone.
- [ ] Completar en móvil Android la instalación desde el navegador y abrir la app instalada.
- [ ] En iPhone/iPad, añadir desde Safari a la pantalla de inicio y verificar el acceso.

La instalación en Android/iOS requiere validar en teléfonos reales. El modo offline necesita una primera carga conectada para almacenar el shell.
