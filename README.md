# 🗂️ GamesList v3.0

Aplicación web **100% Client-Side** e instalable como **PWA** para gestionar tu biblioteca personal de videojuegos, tiempos de duración y lista de deseos con **privacidad absoluta**, **aislamiento por repositorio** y **6 arquitecturas profundas de interfaz**.

## ✨ Novedades principales de v3.0

1. **Buscador Multifiltro Avanzado (con soporte Realidad Virtual / PS4 VR / PSVR2):**
   - Filtra simultáneamente por **Plataforma** (incluyendo `PlayStation 4 VR`, `PlayStation VR2`, `PC VR / Meta Quest`), **Tipo de experiencia** (*Un jugador, Multijugador, Cooperativo, Mundo Abierto, Indie, Próximo lanzamiento*), **Género** dinámico, **Modo VR (`🥽 Solo VR` / `Sin VR`)** y **Disponibilidad (`✅ Lo tengo` / `🛒 No lo tengo`)**.
2. **Sección `⏱️ Duraciones` (Atlas Visual por Tramos Horarios):**
   - Infografía interactiva por carriles horarios (`< 5 h`, `5–12 h`, `12–25 h`, `25–50 h`, `50–100 h`, `+100 h`) con barra proporcional de distribución y conmutador en vivo entre **Historia Principal**, **Historia + Extras** y **100% Completista**.
3. **Apartado `🌟 Mi Lista & Descubrir` con Autocompletado en Vivo y Fichas al Vuelo:**
   - Buscador con autocompletado que sugiere coincidencias locales y del catálogo mundial (incluyendo **próximos lanzamientos / juegos pendientes de salir al mercado**).
   - Al elegir un juego que no está en tus `.txt`, genera su ficha completa sobre la marcha indicando si **lo tienes o no**, y permite marcarlo en un clic como **❤️ Favorito**, **🎯 Quiero jugar**, **🎮 Jugando** o **✅ Ya jugado**.
4. **Sincronización Ágil (`🔄 Actualizar / Sync` — Smart Delta-Sync):**
   - Revisa instantáneamente cambios en el almacenamiento local y escanea si a algún juego le falta portada, sinopsis, géneros o duración HLTB, completando **únicamente** los datos ausentes en lotes paralelos ultrarrápidos.
5. **Protección con PIN Aleatorio de 4 Cifras:**
   - Todo borrado o restablecimiento (*Borrar Todos los Juegos*, *Borrar APIs y Proxy*, *Reset Completo de la Web* y *Eliminar ficha individual*) abre una ventana emergente compacta que exige introducir un código aleatorio de 4 dígitos.
6. **Tarjetas limpias y Botón `⚙️ Configuración` / `⚙️ Config`:**
   - Eliminada la palabra *Backup* de todas las tarjetas de juegos y unificado el botón de acceso a ajustes como **Configuración** / **Config**.

## 📱 Optimización Móvil Tipo App Nativa (v3.3)

- **Bottom Tab Bar + Cajón Lateral (*Off-Canvas Drawer*):** Navegación fija al pulgar con soporte `safe-area-inset-bottom` y cajón lateral deslizable (`☰`) para consolas, estados y cambio de interfaz sin apilar menús sobre el catálogo.
- **Multifiltro Plegable:** Chips horizontales táctiles de acceso rápido y bandeja desplegable **`🌪️ Filtros (N)`** bajo demanda.
- **Modales en *Bottom Sheet* (`93dvh`):** Fichas de juegos con cabecera/pestañas fijas y botón principal **✈️ Abrir en Telegram** anclado en la base para uso a una mano.
- **Adaptación Táctil de los 6 Temas y Anti-Zoom iOS:** Flujo Lista → Inspector con botón `← Volver` en *Desktop*, centrado magnético `scroll-snap` en *GamesList OS* y *GAMESLIST+*, inputs a `16px` sin zoom forzado en iPhone y PWA a pantalla completa (`viewport-fit=cover`).

## 👆 Gestos Táctiles Nativos (v3.4)

- **Swipe hacia abajo en *Bottom Sheet*:** Desliza hacia abajo desde la cabecera o con la ficha arriba del todo para cerrar suavemente cualquier ficha o el panel de Configuración con respuesta elástica.
- **Swipe lateral (`←` / `→`) entre juegos:** Desliza a izquierda o derecha dentro de cualquier ficha para pasar al siguiente o anterior juego de tu lista activa sin salir del modal (incluye indicador flotante del título entrante, píldora `N / Total` y soporte con flechas del teclado en PC).
- **Gestos en Cajón Lateral y Capturas:** Desliza desde el borde izquierdo de la pantalla para abrir el menú móvil (`☰`), hacia la izquierda para cerrarlo, y desliza lateralmente o hacia abajo en el visor *Lightbox* para recorrer capturas o cerrarlo.

## ☁️ Sincronización Cifrada PC ↔ Móvil (Cloudflare Worker + KV + AES-256-GCM) (v3.5)

- **Doble Cerradura Zero-Knowledge:**
  1. **Cerradura en el Borde (Cloudflare Worker):** Cabecera `X-Sync-Token` validada en tiempo constante contra tu secreto `SYNC_SECRET` en Cloudflare + soporte opcional `ALLOWED_ORIGIN`.
  2. **Cerradura en tu Dispositivo (Web Crypto API):** Derivación `PBKDF2-SHA256` (`250.000` iteraciones) + cifrado autenticado **`AES-256-GCM`** con `salt` e `IV` aleatorios en cada sincronización. Tu Contraseña Maestra jamás se transmite por la red y Cloudflare KV solo almacena texto cifrado indescifrable.
- **Fusión Inteligente Bidireccional (*Smart Merge*) + Respaldo Previo KV:** Combina juegos nuevos y ediciones por marca de tiempo `updatedAt`, sincroniza bajas individuales (*tombstones*) y conserva automáticamente la versión anterior (`gameslist_vault_v1_prev`) en Cloudflare KV.

## 📱 Diseño Exclusivo Móvil: "GamesList Mobile Pro" (v3.6)

- **Separación Estricta Móvil / PC:**
  - **En Móvil (`data-device="mobile"`):** Se ejecuta exclusivamente la arquitectura **GamesList Mobile Pro**, diseñada desde cero con estética moderna y profesional para uso vertical táctil. Los 6 diseños de escritorio desaparecen por completo en móvil.
  - **En PC (`data-device="desktop"`):** Se mantienen exclusivamente las 6 arquitecturas de escritorio sin mostrar nunca el tema móvil ni sus ajustes.
- **Personalización y Ergonomía Móvil Dedicada (`🎛️` y `⚙️ Config`):**
  - **3 Superficies Profesionales:** *Oscuro Slate Ejecutivo*, *Negro Puro OLED* (ahorro de batería AMOLED) y *Claro Editorial*.
  - **5 Acentos de Color:** *Índigo*, *Cobalto*, *Esmeralda*, *Ámbar* y *Coral*.
  - **3 Densidades Nativas de Catálogo:** *2 Columnas Editorial*, *3 Columnas Compacto* y *Lista Ejecutiva Horizontal* (con botón directo a Telegram).
  - **Ergonomía Táctil:** *Modo Una Mano* (búsqueda flotante inferior junto al pulgar), estante horizontal *En Curso & Destacados*, hoja inferior dedicada **`🌪️ Filtrar y Ordenar`** y micro-vibración háptica.

## 🏆 Novedades v3.7: Ficha Móvil Fullscreen, TrofeosPSN.com, Sinopsis en Español y Botón Atrás Nativo

- **Ficha Móvil a Pantalla Completa (`100dvh`) con *Hero Split*:** Ocupa toda la pantalla sin huecos vacíos ni botones duplicados (portada interactiva a la izquierda + metadatos a la derecha y barra inferior única para abrir Telegram).
- **Sinopsis 100% en Español Automáticas y Plegables (*Leer más*):** Traducción automática al importar/sincronizar y actualización silenciosa en segundo plano de cualquier sinopsis previa en inglés (sin botones manuales).
- **Trofeos PlayStation desde `trofeospsn.com` (`worker.js v5.0`):** Extrae datos de Platino (*Dificultad, Horas, Partidas, PS Plus*), hoja de ruta en castellano y recuento/lista de trofeos PlayStation.
- **Botón "Atrás" Nativo del Móvil (`History API`):** Vuelve atrás cerrando capturas, fichas, filtros, menús o secciones igual que una app instalada.
- **Nuevas Funciones Móviles:** Menú rápido por **Pulsación Larga** en tarjetas, **Índice Alfabético Flotante `A–Z`**, gesto **Pull-to-Sync** activable/desactivable en Config, portadas uniformes `86×129 px` en *Duraciones*, botón `✕` en *Filtros* y corrección del salto del teclado en scroll rápido.

## 🔒 Reglas Estrictas de Posesión y Caché Offline de Portadas (v3.8)

- **Estado Inicial `Sin estado`:** Al buscar y abrir la ficha de cualquier juego que no tienes, su estado inicial es siempre **`Sin estado`** (y si cierras la ficha sin marcarlo en ninguna lista ni añadirle notas, se descarta automáticamente sin ensuciar tu base de datos).
- **Plataformas 100% Exclusivas para Juegos que Tienes (`owned: true`):** Los juegos que no tienes jamás se registran ni suman en los contadores de tus consolas (ej. *PlayStation 5*) ni aparecen sueltos en la portada de *Mi Lista & Descubrir*; únicamente aparecen dentro de las secciones concretas donde tú los marques (*❤️ Favoritos*, *🎯 Quiero Jugar*, *🎮 Jugando* o *✅ Ya Jugados*).
- **Modo Offline Real (Datos + Portadas):** Todos los textos/metadatos viven en `IndexedDB` local y el nuevo `sw.js` (`gameslist-covers-v1`) guarda automáticamente en caché local hasta 1.200 portadas y capturas externas (SteamGridDB / RAWG) para que se vean incluso sin conexión a Internet.

## 🏆 Correcciones v3.9: Copas Oficiales Sony, Anti-Cruce de Trofeos, Dock GamesList OS y Scroll Móvil

- **Copas Oficiales Sony PlayStation (SVG Metálico):** Sustituidos todos los iconos genéricos por cálices vectoriales metálicos con las 4 copas de Sony (*Platino* iridiscente azul-plata, *Oro*, *Plata* y *Bronce*).
- **Verificador Estricto Anti-Cruce de Trofeos (`worker.js v5.1` + Cliente):** Eliminado el raspado de barras laterales de *Últimas Guías* en `trofeospsn.com` y añadida verificación estricta de tokens del título (más limpieza automática de fichas cacheadas con guías erróneas como *Ratchet & Clank*).
- **Dock Completo y Sin Saltos en `GamesList OS`:** Renderizado del 100% del catálogo en el carril (permitiendo ir desde el `#1` hacia la izquierda hasta el último juego) y preservación síncrona de `scrollLeft` para avanzar fluidamente sin volver nunca a pasar por el primer juego.
- **Fix de Solapamiento al Hacer Scroll en Ficha Móvil:** Área de desplazamiento interna dedicada (`.mob-ficha-scroll-area`) para que la cabecera de la portada nunca se superponga con la barra superior `← Volver` ni con las pestañas.

## ⚡ Sincronización Automática Total y Fusión Granular CRDT (v4.0)

- **Auto-Sync al Abrir y al Volver a la App (`startup` + `visibilitychange` + `focus`):** Tanto en PC como en Móvil, GamesList sincroniza automáticamente con tu bóveda cifrada Cloudflare KV nada más abrirse y al volver a la pestaña/desbloquear el teléfono, omitiendo escrituras redundantes en KV si no hay cambios locales que subir.
- **Auto-Guardado en Segundo Plano (*Debounced Auto-Save*):** Cualquier modificación (estado, favorito, nota, trofeo, portada, posesión, borrado individual o importación `.txt`) se cifra y sube sola en segundo plano tras `3,8 s`.
- **Fusión Granular por Campo + Unión de Trofeos (`mergeSingleGameGranular`):** Registra marcas de tiempo independientes por propiedad (`favAt`, `statusAt`, `notesAt`, `ownedAt`, `vrAt`, `tgAt`, `coverAt`, `hltbAt`) y unión `LWW-Element-Set` en `unlockedTrophies` (`trophiesTs`). Si editas una nota en PC sin sincronizar y marcas favoritos/trofeos del **mismo juego** en el móvil, se conservan todos los cambios de ambos dispositivos.
- **Cola Offline Persistente + Aviso de Subida en Vuelo:** Si editas sin Internet, el icono `☁️` pasa a ámbar (`🟠 En Cola Offline`) y sincroniza automáticamente en cuanto vuelve la red (`online`), protegiendo también frente al cierre accidental de pestaña (`beforeunload`).

## 📊 Estadísticas Globales, Iconos Oficiales Multi-Plataforma y Guía Profunda TrofeosPSN (v4.1)

- **Panel de Estadísticas Globales (`📊 Estadísticas`):** 4 KPIs superiores, gráfico de barras por plataforma con iconos oficiales, gráfico Donut SVG de completitud del backlog, distribución por géneros y vitrina global de Trofeos PlayStation (disponible en PC y en *GamesList Mobile*).
- **Iconos Oficiales de Plataforma + Deduplicación en *Todos / General*:** Emblemas vectoriales oficiales de Nintendo Switch / Switch 2, PlayStation (PS5, PS4, PS3, PS4 VR, PS VR2), Xbox, Steam/PC, Meta/PC VR y Retro. Si tienes el mismo juego en varias consolas, en *Todas / General* aparece una sola vez con todos sus iconos oficiales y selector de consola dentro de su ficha.
- **Guía Profunda `trofeospsn.com` (`worker.js v5.2`) + Reintento Solo Manual:** Extrae duración del Platino, dificultad, trofeos perdibles, online, PS Plus, partidas, hoja de ruta y explicación paso a paso de cómo conseguir cada trofeo. Los trofeos se guardan y sincronizan en Cloudflare KV, y si un juego no tiene trofeos nunca vuelve a consultarse solo salvo que pulses el botón manual.
- **Mejoras Visuales en Temas:** Carátulas 100% nítidas en *Neon*, botón `☁️ Nube` cuadrado en rejilla `2×2` en *Studio*, selector de densidad `XL · L · M · S` en *Studio*, scroll lateral con rueda del ratón en los carruseles de *Cinema*, eliminación del botón VR redundante y logotipos limpios `GamesList` (conservando `GamesList Desktop` y `GamesList Mobile`).

## ✨ Refinamientos Visuales y Multi-Plataforma de Lanzamiento (v4.2)

- **Miniaturas Compactas en `GamesList Desktop` y Regla Estricta de Iconos:** Restauradas las miniaturas pequeñas (`28×40 px`) sin icono de plataforma en la lista central de *Desktop*. Los iconos oficiales solo aparecen **dentro de las fichas**, en los **listados laterales de plataformas** y en las portadas de **Neon y Cinema**.
- **Iconos Oficiales Vectoriales en Alta Definición:** Rediseñada la geometría SVG (`fill-rule="evenodd"`, trazos enteros nítidos y colores planos oficiales sin bordes turbios) para máxima nitidez en Nintendo Switch, PlayStation, Xbox y Steam/PC.
- **Plataformas de Lanzamiento en Juegos Buscados (No Poseídos):** Al consultar o seguir un juego que no tienes en tu colección, muestra automáticamente todas las consolas/plataformas donde va a salir o está publicado.
- **Tamaños `XL · L · M · S` en `Diseño Neon`:** Añadido selector de densidad de cuadrícula en *Neon* idéntico al de *Studio*.
- **Cabecera Móvil Limpia y Botones en 1 Línea en `⚙️ Config`:** Eliminado el icono superior derecho de apariencia móvil para evitar cualquier solape con `☁️` y ajustados los botones *Oscuro Slate / Negro OLED / Claro Pro* para mostrarse siempre en una única línea dentro de *Config*.

## 🎯 Limpieza Total de Plataformas en Tarjetas y Barra A–Z con Onda Magnética (v4.3)

- **Solo Iconos Oficiales en `Neon` y `Cinema` (Sin Iniciales):** En las portadas de *Neon* y *Cinema* se muestra exclusivamente el logotipo oficial limpio (`22×22 px`) sin siglas como `NSW`, `PS4` o `PC`.
- **Cero Referencias a Plataformas Fuera de las Fichas:** Eliminadas todas las menciones textuales o etiquetas de plataforma en las tarjetas/tablas de *Studio*, *Mobile*, *Desktop* (lista central), *Media*, *Consola*, *Duraciones* y *Mi Lista*. La plataforma de un juego solo se muestra **dentro de su ficha** (salvo los iconos de *Neon* y *Cinema*).
- **Barra Alfabética Móvil (`A–Z`) Reposicionada + Efecto Onda y Círculo Emergente:** Situada más abajo para no solaparse con los botones de vista (`2 / 3 / ☰`). Al mantener el dedo pulsado se agranda, permite deslizar arriba y abajo creando un efecto onda progresivo (letra bajo el dedo más grande, letras contiguas medianas y resto normal) y muestra un círculo emergente lateral con la letra seleccionada en tiempo real.
