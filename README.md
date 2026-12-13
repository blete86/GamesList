# 🗂️ GamesList

Aplicación web **100% Client-Side** e instalable como **PWA** para gestionar tu biblioteca personal de videojuegos alojados en Telegram con **privacidad total**, alto rendimiento y **6 arquitecturas completas de interfaz**.

## 🌐 Compatible con `GamesList` o cualquier nombre de repositorio

Toda la aplicación utiliza rutas dinámicas relativas (`./`) y alcance automático de *Service Worker* (`self.registration.scope`). Puedes llamarle al repositorio **`GamesList`** (ej. `https://tu-usuario.github.io/GamesList/`), renombrarlo en el futuro o alojarlo en un dominio propio sin tocar una sola línea de código.

> **Migración automática:** Si ya tenías juegos o claves guardadas de versiones anteriores (*TeleGames*), `GamesList` migra automáticamente tus claves API, URL del Worker y toda tu base de datos IndexedDB/`localStorage` al abrirla.

## 🎨 6 Arquitecturas Profundas de Diseño

Cada arquitectura transforma **el logotipo vectorial, el nombre/identidad de marca, la tipografía, la posición y estructura de los menús/botones y la disposición visual**:

1. **💼 GamesList Studio (Moderno y Profesional — Por defecto):** Barra lateral izquierda ejecutiva estilo SaaS moderno (*Linear / Notion*), cabecera superior de comandos, tarjetas KPI de métricas y conmutador entre **Tarjetas Editoriales** y **Tabla Ejecutiva de Datos**.
2. **⚡ GAMESLIST // NEON (Cyber Arcade):** Visor superior de telemetría con esquinas biseladas + **Dock flotante inferior** estilo HUD con todos los botones de acción.
3. **🖥️ GamesList Desktop (Estilo Playnite):** Cinta superior (*Ribbon*) de aplicación nativa de escritorio + ventana dividida en **3 paneles a pantalla completa** (*Árbol Explorador | Lista Compacta | Inspector Integrado*).
4. **🎬 GAMESLIST+ (Streaming OTT):** Cabecera transparente de cine flotando sobre una cartelera gigante *Hero Billboard* a sangre completa + carruseles horizontales por categoría y consola.
5. **🍿 gameslist MEDIA (Plex / Jellyfin Server):** Rail izquierdo de servidor multimedia, muro de pósters con indicador dorado de pendiente y **scrubber alfabético vertical `A–Z`** en el borde derecho.
6. **🎮 GamesList OS (Consola de Salón PS5 / Switch):** Interfaz de TV a pantalla completa con reloj digital, *dock* horizontal animado compatible con teclado/mando USB-Bluetooth y **barra inferior de botones de mando (`✕ △ ○ □`)**.

## ⚡ Optimizaciones de Rendimiento y Apertura Instantánea de Fichas

- **Renderizado Virtualizado por Bloques (`IntersectionObserver`):** Carga instantánea en `< 8 ms` incluso con bibliotecas de miles de títulos.
- **Delegación Global de Eventos con `UID` O(1):** Las fichas detalladas se abren siempre al primer clic sin verse afectadas por caracteres especiales en los títulos ni por descargas en segundo plano.
- **Importación No Bloqueante:** Al importar un `.txt`, todos los juegos aparecen y son clicables al instante mientras las portadas y metadatos se actualizan tarjeta por tarjeta en vivo sin reconstruir la página ni congelar el navegador.

## 🚀 Despliegue en GitHub Pages

1. Crea un repositorio en GitHub llamado **`GamesList`** (o el nombre que prefieras).
2. Sube todos los archivos de este ZIP a la rama `main` (incluyendo `.github` y `.gitignore`).
3. En GitHub ve a **Settings → Pages → Build and deployment → Source** y elige **GitHub Actions**.
