# 🗂️ GamesList

Aplicación web **100% Client-Side** e instalable como **PWA** para gestionar tu biblioteca personal de videojuegos alojados en Telegram con **privacidad total**, **aislamiento completo de almacenamiento por repositorio** y **6 arquitecturas profundas de interfaz**.

## 🔒 Aislamiento Total respecto a otros repositorios en GitHub Pages

Aunque varios repositorios compartan el dominio `https://<tu-usuario>.github.io/`, **GamesList** aísla dinámicamente tanto su base de datos `IndexedDB` (`GamesListIsolatedDB__<ruta>`) como todas sus claves en `localStorage` (`gl_isolated__<ruta>__*`) según la ruta del repositorio.
- **100% independiente:** No lee, no migra ni modifica datos de otros proyectos anteriores (como `TeleGames`) ni de otros repositorios que alojes en tu cuenta.

## 🛠️ Controles de Gestión y Restablecimiento

Dentro del **⚙️ Centro de Gestión Local**:
1. **🗑️ Borrar APIs y Proxy:** Elimina únicamente tus claves guardadas de SteamGridDB, RAWG.io y la URL del Micro-Proxy Cloudflare Worker manteniendo intacta tu biblioteca de juegos.
2. **🗑️ Borrar Todos los Juegos:** Vacía únicamente la biblioteca de videojuegos manteniendo intactas tus claves API, el Micro-Proxy y tu diseño elegido.
3. **💣 Reset Completo de la Web:** Restablece **GamesList** de fábrica (borra todos los juegos, carátulas, notas, trofeos, claves API, Micro-Proxy, caché PWA y preferencias de diseño/tema) sin afectar a ningún otro repositorio alojado en tu GitHub Pages.

## 🎨 6 Arquitecturas Profundas de Diseño

1. **💼 GamesList Studio (Moderno y Profesional — Por defecto):** Barra lateral ejecutiva, cabecera de comandos, tarjetas KPI y conmutador entre **Tarjetas** y **Tabla Ejecutiva**.
2. **⚡ GAMESLIST // NEON (Cyber Arcade):** Visor HUD biselado superior + **Dock flotante inferior** con controles rápidos.
3. **🖥️ GamesList Desktop (Estilo Playnite):** Cinta *Ribbon* nativa + **3 paneles fijos a 100vh** (*Explorador | Lista Compacta | Inspector*).
4. **🎬 GAMESLIST+ (Streaming OTT):** Cabecera transparente sobre *Hero Billboard* cinematográfico + carruseles horizontales.
5. **🍿 gameslist MEDIA (Plex / Jellyfin Server):** Rail izquierdo multimedia, muro de pósters y **scrubber alfabético `A–Z`** a la derecha.
6. **🎮 GamesList OS (Consola de Salón PS5 / Switch):** Dashboard TV con reloj digital, *dock* horizontal compatible con mando USB/Bluetooth y barra inferior de botones (`✕ △ ○ □`).

## 🚀 Despliegue en GitHub Pages

1. Sube todos los archivos de este ZIP a la rama `main` de tu repositorio **`GamesList`** (incluyendo `.github` y `.gitignore`).
2. En **Settings → Pages → Build and deployment → Source**, elige **GitHub Actions**.
