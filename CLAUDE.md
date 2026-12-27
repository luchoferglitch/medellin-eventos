# Medellín Vibra

Agregador de eventos culturales de Medellín y sus alrededores. Público: gente que quiere
saber qué hacer esta semana en la ciudad. El sitio vive en https://www.medellinvibra.co

Responde siempre en español.

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite |
| Base de datos y auth | Supabase (proyecto `jtbqaqugnqkympwnfsod`) |
| Imágenes | Cloudflare R2, bucket `medellin-vibra-eventos` |
| Correo transaccional | Resend, dominio `hola@medellinvibra.co` |
| Hosting | Vercel |

**Despliegue: cada push a `main` publica en producción automáticamente.** No hay staging.
Un error en `main` está en vivo en menos de un minuto. Trata cada commit en consecuencia.

Componentes principales en `src/`: `App.jsx` (home, filtros y listado), `EventoPage.jsx`,
`OrganizadorPage.jsx`, `CategoriaPage.jsx`, `HoyPage.jsx`, `OrganizadoresLanding.jsx`, `FaqPage.jsx`.

---

## Reglas que no se rompen

1. **Nunca inventes datos de un evento.** Ni precios, ni horarios, ni direcciones, ni nombres
   de organizador. Si un dato no está confirmado en la fuente, se deja vacío o se usa el valor
   de respaldo indicado más abajo. Un evento con información inventada destruye la confianza
   del usuario y la relación con el venue.
2. **Nunca escribas secretos en archivos versionados.** Las claves viven en variables de
   entorno del sistema y en los secrets de Supabase. Si necesitas una, pídela; no la busques
   en el código ni la pegues en un archivo.
3. **Antes de insertar un evento, revisa duplicados** por título con `ILIKE`.
4. **Verifica antes de dar por hecho.** Ha pasado que una tanda de inserciones se dio por
   completada sin estarlo. Después de insertar, consulta el conteo real.
5. **No toques** los cron jobs `actualizar-tags-semanal` ni `archivar-eventos-pasados`.

---

## Tabla `events`: convenciones

Estas reglas existen porque cada una corresponde a un error ya cometido.

### `zona` — solo tres valores

```
"Medellín" | "Área Metropolitana" | "Oriente Cercano"
```

La zona se determina por el **venue real**, no por lo que diga la fuente. Ticketmaster
etiqueta como "Medellín" eventos que ocurren en Llanogrande (Oriente Cercano) o en Envigado
(Área Metropolitana). Verifica siempre la dirección del venue.

### `category` — solo diez valores

```
Música | Arte | Comedia | Tech | Gastronomía | Baile | Deportes | Teatro | Bienestar | Académicos
```

### `tag` — dos clases de valores

**Automáticos** (los pone el cron `actualizar-tags-semanal`, que llama a la función
`actualizar-tags-v2` los domingos 08:00 UTC; solo pisa filas con tag `NULL` o automático):

```
"HOY" | "ESTA SEMANA" | "PRÓXIMO"
```

Al insertar: `NULL` si el evento empieza en los próximos 7 días, `"PRÓXIMO"` si es posterior
(así lo hacen las búsquedas programadas y así está la mayoría de los eventos vigentes). El
frontend los muestra con `tagLabelProximoCron` y cambia "PRÓXIMO" por el año si el evento no es
de este año.

**Manuales** (los pone Luis Fernando o el admin; el cron no los toca):

```
"Destacado" | "Últimas entradas" | "Agotado" | "Nuevo"
```

"Destacado" solo cuando Luis Fernando lo pide (es el espacio pagado del banner). Cualquier otro
valor fuera de estas dos listas rompe el filtrado. En la duda, `NULL`.

### Fechas

- `date` **siempre** se sincroniza con `fecha_real` al insertar. Son dos campos que deben
  coincidir. Es el error de inserción más frecuente.
- `fecha_fin` siempre se llena.
- **Fechas puntuales no contiguas** (un evento que ocurre el 3, el 10 y el 17):
  `fecha_fin = fecha_real` de la fecha más próxima. Si se pone el rango completo, el
  recordatorio diario satura al suscriptor con un evento que no ocurre esos días.
- **Rango real** solo cuando el evento efectivamente ocurre todos los días del rango.

### `recurrencia`

Solo soporta dos patrones:

- `"semanal"` — requiere `dia_semana`
- `"mensual"` — día fijo del mes

**No** soporta patrones tipo "segundo viernes de cada mes". Si un evento tiene ese patrón,
se insertan las ocurrencias como eventos puntuales.

### `precio`

Si no está confirmado: `"Consultar boletería"`. Nunca una cifra estimada.

### `ticket_link`

Nunca reutilices el mismo enlace en eventos distintos. Si no hay página de venta, se deja
vacío o se usa el canal real (WhatsApp del organizador, por ejemplo).

### `organizer_name`

Obligatorio. El formulario de creación lo valida. Su ausencia genera advertencias de
schema.org en Search Console.

### `place`

Dirección real del venue. Poner solo "Medellín" no sirve: rompe el filtro "Cerca de mí" y
empobrece el schema Event. (Quedan ~33 eventos históricos con este problema, pendientes de
limpieza.)

---

## Tabla `proveedores`

Directorio de proveedores de servicios para eventos (sillas, sonido, carpas, etc.), gratuito
por ahora. Página única `/proveedores` con filtros por tipo y zona — sin páginas individuales
por proveedor (ver sección SEO). Convenciones:

- `tipo_servicio` — solo diez valores, lista cerrada igual que `category` en events:
  `Sillas y Mesas | Sonido e Iluminación | Carpas y Toldos | Pantallas y Video | Catering |
  Decoración | Fotografía y Video | Mobiliario Lounge | Transporte | Seguridad`. Fijada con el
  usuario antes de construir — cambiarla implica migrar datos.
- `zona` — mismo dominio que events: `"Medellín" | "Área Metropolitana" | "Oriente Cercano"`.
- `estado` — mismo patrón que events: `pendiente | aprobado | rechazado`. La autopublicación
  requiere cuenta (RLS solo permite INSERT a `authenticated`, `estado='pendiente'` salvo admin)
  y dispara la Edge Function `alerta-proveedor`, que solo envía el correo de aviso — la
  aprobación es manual en el Table Editor de Supabase, igual que events (ver Edge Functions).
- La tabla tiene CHECK constraints en `tipo_servicio`, `zona` y `estado` a nivel de base de
  datos — al ser tabla nueva sin datos legacy, se optó por reforzarlo ahí desde el inicio.
  `events.category` también tiene CHECK constraint (agregado después de un caso real: Chrome
  Translate reescribió el texto de un `<option>` sin `value` explícito y mandó "Academics" en
  vez de "Académicos"), pero `events.zona` y `events.tag` siguen siendo solo convención de
  app, sin CHECK — no asumas que toda la tabla `events` está reforzada a nivel de base de datos.
- Schema JSON-LD: `Service`/`Organization` envueltos en `ItemList`, no `Event` — un proveedor
  de renta no es un evento.

---

## RLS: quién puede leer qué

Las políticas SELECT de `events` y `proveedores` son:

```
events:      estado IN ('aprobado','archivado') OR auth.email() = 'luchofer2001@gmail.com'
proveedores: estado = 'aprobado' OR auth.email() = 'luchofer2001@gmail.com'
```

`events` incluye `archivado` desde el 2026-10-14: con solo `aprobado`, los ~850
eventos pasados quedaron ilegibles para la anon key — `EventoPage` los mandaba
al home, `api/og.js` le servía a Googlebot el shell con canonical al home, y
Search Console empezó a reportar "Duplicada: Google ha elegido una versión
canónica diferente". Los archivados ya fueron públicos cuando estaban
aprobados, así que no exponen nada nuevo; `pendiente`/`rechazado` siguen ocultos.
Todo listado público filtra `estado = 'aprobado'` explícitamente en su query,
así que los archivados no aparecen en home, categorías, hoy, etc.

Antes eran `true` (sin filtro) — cualquiera con la anon key podía leer filas
`pendiente`/`rechazado` directo por la REST API de Supabase, sin pasar por el
sitio, exponiendo WhatsApp/correo de proveedores no aprobados. Se corrigió
sin tocar INSERT/UPDATE/DELETE (que ya tenían este mismo patrón de admin).

El panel admin lee pendientes (`fetchPendingEvents` en `App.jsx`) con la
sesión normal del navegador del admin (anon key + su JWT), nunca con
service_role — `service_role` no toca `src/` en ningún punto, solo vive
dentro de las Edge Functions vía `Deno.env.get(...)`. Por eso la excepción
del admin en SELECT usa `auth.email()`, el mismo mecanismo ya probado en
UPDATE/DELETE, en vez de forzar una Edge Function nueva con service_role.

---

## Imágenes

**Toda imagen se sube a R2 antes del INSERT.** El campo `image_url` nunca apunta a Supabase
Storage — ese bucket se vació y esas URLs están muertas.

Script de subida: `C:\Users\lucho\Documents\upload-temp\upload-compressed.mjs`
Compresión: sharp, JPEG calidad 78, máximo 1000px de ancho.

URL pública del bucket:
`https://pub-c5ba255ea192436da56e91e3ef3ecfa5.r2.dev/`

Imagen de respaldo (cuando un evento no tiene imagen propia):
`https://pub-c5ba255ea192436da56e91e3ef3ecfa5.r2.dev/default-fallback-medellin`

Este fallback está referenciado en `api/og.js` y `src/EventoPage.jsx`. Si cambia, se cambia
en ambos.

Las imágenes que suben los organizadores desde el formulario pasan por la Edge Function
`upload-imagen`, que comprime en el navegador de forma progresiva (1000px q0.78 → 900px q0.65
→ 800px q0.55) hasta bajar de 480KB. Máximo original: 10MB.

---

## Edge Functions y crons

Activas:

- `newsletter-semanal` — boletín de los viernes, 8:00 a.m. hora Colombia (cron `newsletter-semanal-viernes`)
- `recordatorio-eventos-v2` — recordatorio diario, 9:00 a.m. hora Colombia (cron `recordatorio-diario`)
- `alerta-evento` — envía el correo de aviso a `hola@medellinvibra.co` cuando alguien publica un evento no-admin
- `alerta-proveedor` — mismo patrón que `alerta-evento`, pero para la tabla `proveedores`; lee `RESEND_API_KEY` de los secrets de Supabase (no la tiene escrita en código, a diferencia de `alerta-evento`)
- `upload-imagen` — subida de imágenes desde el formulario público (`verify_jwt: true`)
- `enviar-push` — notificaciones push a `push_subscriptions`. Por cron corre en modo `frecuencia`
  (`diaria`/`semanal`/`destacados`, un query fijo y un texto genérico por cada una); el cron diario
  (`push-diario`) corre a las 9:00 a.m. hora Colombia, igual que `recordatorio-diario`. Además tiene
  un modo `anuncio` para un push manual dedicado a un solo evento (festival, feria grande), fuera
  del ciclo de cron — pensado para casos como la Fiesta del Libro o Altavoz.

**`cron.timezone` de este proyecto está en UTC**, no en hora Colombia — un schedule de pg_cron tipo
`0 9 * * *` corre a las 9:00 UTC, no a las 9:00 a.m. Colombia. Para agendar algo a una hora Colombia
dada hay que sumarle 5 horas antes de escribir el schedule (Colombia es UTC-5 fijo todo el año, sin
horario de verano — verificado con `Intl`/IANA tz, no solo aritmética a mano). Este descuido hizo que
`recordatorio-diario` y `push-diario` corrieran en la práctica a las 4:00 a.m. Colombia en vez de las
9:00 a.m. documentadas, hasta que se corrigió el 2026-09-05 (schedule `0 14 * * *` en ambos, verificado
después con `select schedule from cron.job`). `newsletter-semanal-viernes` (`0 13 * * 5` = 8:00 a.m.
Colombia) siempre estuvo bien calculado y sirvió de referencia para el fix — si agregas o tocas un
cron nuevo, parte de ahí.

**La aprobación de eventos hoy es manual**: `alerta-evento` solo notifica por correo con un
enlace al Table Editor de Supabase; el cambio de `estado` a `aprobado`/`rechazado` se hace ahí
a mano. Existe una función `aprobar-evento` desplegada (aprobación de un clic firmada con HMAC,
lee `APROBAR_EVENTO_SECRET`) pero **el correo de `alerta-evento` no la enlaza** — quedó huérfana.
No asumas que el flujo de un clic está activo hasta que `alerta-evento` de hecho genere esos
enlaces. La aprobación de proveedores sigue el mismo patrón manual, a propósito — no se
construyó nada más sofisticado que lo que ya existe para eventos.

`alerta-proveedor` verifica el status de la respuesta de Resend (a diferencia de
`alerta-evento`, que no lo hace): si Resend rechaza el envío, la función responde 502 y
loguea el error con `console.error` en vez de devolver 200 a ciegas. Probado en vivo con el
secret `RESEND_API_KEY` ya configurado a nivel de proyecto — el correo sí sale.

El modo `anuncio` de `enviar-push` se activa mandando `{ eventoId, titulo?, cuerpo?, segmentos? }`
en el body con el header `x-anuncio-secret` igual al secret `ANUNCIO_PUSH_SECRET`; sin ese header
responde 401. Si no se pasan `titulo`/`cuerpo` los arma desde el evento real (título, fecha,
lugar) — nunca un texto genérico. `segmentos` por defecto son las tres frecuencias juntas
(`diaria`, `semanal`, `destacados`), o sea le llega a toda la base activa; se puede acotar
pasando un subconjunto. Reutiliza el mismo loop de envío y el mismo manejo de `fail_count`/
desactivación por fallo permanente (404/410) que el modo cron — no hay lógica de envío
duplicada entre los dos modos. Se dispara a mano con el script `enviar-anuncio.mjs`
(mismo patrón que `upload-compressed.mjs`: vive fuera del repo, en
`C:\Users\lucho\Documents\upload-temp\`, no en `supabase/functions/`). No hay panel admin para
esto a propósito — es un caso de uso de pocas veces al año, dispararlo desde un script es
suficiente. Probado en vivo contra un evento real (20ª Fiesta del Libro): confirmado en los
logs de la función y en `push_subscriptions.last_sent_at` que el envío ocurrió.

Preexistentes, activos, **no tocar**: `actualizar-tags-semanal`, `archivar-eventos-pasados`.

`newsletter-semanal` soporta un patrocinador pagado opcional ($100.000 COP/mes, un espacio fijo
tipo "Este boletín es presentado por [marca]"), guardado en la tabla `newsletter_patrocinador`
(nombre, mensaje, link, logo_url, fecha_inicio, fecha_fin). Se asigna a mano en Table Editor —
sin autopublicación ni pasarela de cobro, mismo patrón que `destacado_hasta` en proveedores. La
vigencia se resuelve en cada envío (`fecha_inicio <= hoy <= fecha_fin`), sin cron propio. Una
constraint de exclusión (`no_solape_patrocinadores`, requiere `btree_gist`) impide en la base de
datos tener dos patrocinios con fechas superpuestas. El mensaje del patrocinador nunca se
traduce — como el contenido de cada evento, va tal cual lo escribió, siempre en español; solo la
etiqueta ("Este boletín es presentado por") se traduce a los 4 idiomas vía `NEWSLETTER_I18N`. Sin
patrocinador vigente (el caso normal hoy) el bloque no deja ningún rastro en el HTML.

---

## SEO

El tráfico del sitio es 100% orgánico. El SEO no es un extra, es el canal de adquisición.
Cualquier cambio que afecte metadatos, rutas o renderizado debe considerarse un cambio de
alto riesgo.

Lo que ya está implementado y no se debe romper:

- Canonical dinámico **con `www`** en Home, `EventoPage`, `OrganizadorPage`, `FaqPage`,
  `OrganizadoresLanding`, `HoyPage` y `EventosPorRangoPage` (`EstaSemanaPage`/`FindePage`).
  Cada página con ruta propia fija su propio `<link rel="canonical">` — `App.jsx` tiene una
  lista (`STANDALONE_BASE_PATHS`) para no pisarlo con el canonical del home/zona en cada
  navegación. Si agregas una página nueva con su propia ruta, súmala a esa lista o su
  canonical va a quedar siempre apuntando al home.
- Schema `Event` completo por evento (performer, organizer, offers, endDate)
- Schema `Organization` / `WebSite` en `index.html`
- Schema `FAQPage` en `/preguntas-frecuentes`
- Open Graph vía Edge Function `api/og.js`
- Sitemap dinámico; `/hoy` con priority 0.9 y changefreq daily
- `robots.txt` da bienvenida explícita a bots de IA (GPTBot, ClaudeBot, PerplexityBot)
- `llms.txt` en la raíz
- Eventos inexistentes o no públicos (borrados, pendientes, rechazados): `api/og.js` le responde
  **410 Gone** con `noindex` a los bots, solo si Supabase respondió bien y no encontró el id (un
  fallo de la base sigue sirviendo la página normal). Las personas siguen llegando al home por
  `EventoPage`. Antes se servía 200 + redirección por JS al home, y Search Console lo reportaba
  como "Página con redirección" sin sacar nunca la URL del índice (cambio del 2026-11-10).
- Eventos archivados muestran "Ya finalizó" con enlace a próximos, no un 404 genérico
  (también en `api/og.js` para bots, con canonical propio y sin JSON-LD de Event)
- El canonical de un evento se arma siempre desde `slugify(title)-id`, nunca desde el
  slug de la URL. Un slug viejo o distinto con el mismo id hace 301 a la URL canónica
  en `api/og.js` y `navigate(replace)` en `EventoPage` — editar el título de un evento
  no deja URLs duplicadas.
- Páginas de categoría (`/categoria/:slug`, `CategoriaPage.jsx`) — SEO programático por
  intención de búsqueda ("conciertos en Medellín", "eventos de teatro en Medellín"), solo
  para categorías con **≥15 eventos aprobados** (umbral calculado en vivo, no una lista fija
  — si una categoría cruza el umbral aparece sola, tanto en la ruta como en el sitemap). Hoy
  califican Música, Comedia, Académicos, Teatro, Arte y Baile; Deportes, Gastronomía,
  Bienestar y Tech se quedan fuera hasta que crucen las 15. El umbral vive duplicado en
  `src/CategoriaPage.jsx` (`MIN_EVENTS_FOR_CATEGORY_PAGE`) y `api/sitemap.js` — si lo cambias,
  cámbialo en los dos. Solo español por ahora, sin cruce con zona (ver razones en el plan
  original). Cada página tiene meta description e intro propios mencionando venues reales
  (sacados de consulta a la tabla, nunca inventados) y JSON-LD `ItemList` de `Event`.

---

## Variables de entorno

Nombres, no valores. Configuradas en el sistema del usuario vía `setx` y en los secrets de
Supabase para las Edge Functions.

```
SUPABASE_SERVICE_ROLE_KEY
R2_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY
R2_ENDPOINT
R2_PUBLIC_URL
APROBAR_EVENTO_SECRET
ANUNCIO_PUSH_SECRET
```

Confirma que `.env` está en `.gitignore` antes de cualquier commit que toque configuración.

---

## Estilo y tono del producto

- Los íconos son de **lucide-react**. No se usan emojis en la interfaz.
- Copy en español de Colombia, registro conversacional, sin relleno.
- El sitio tiene modo oscuro: todo componente nuevo debe funcionar en ambos modos.
- Accesibilidad mínima: foco visible por teclado, `aria-label` en controles de solo ícono,
  `prefers-reduced-motion` respetado.
- Responsive hasta móvil. La mayoría del tráfico llega de búsqueda en celular.
- Nunca insinúes alianzas que no existen. La sección de aliados se llama "Lugares para
  explorar" precisamente por eso.

---

## Comandos

```bash
npm run dev      # desarrollo local
npm run build    # verificar que compila antes de hacer push
```

Corre `npm run build` antes de cualquier push. Un fallo de build en `main` deja el sitio
sin actualizar y no siempre es evidente.

---

## Estado actual

> Esta sección envejece. Actualízala cuando cambie algo relevante.

- ~203 eventos aprobados
- 8.000+ visitas acumuladas; 900 clics orgánicos desde Google en 28 días
- 10 suscriptores activos del newsletter
- Supabase en plan Pro con Micro compute
- Contador de clics en "Comprar boleta" escribiendo en la tabla `clicks` (sin panel de
  lectura todavía)

Pendientes conocidos:

1. Filtro por calendario en el home (diseño aprobado, componente escrito, falta integrar)
2. Verificar si GA4 está instalado; definir cómo medir retención
3. Panel para leer la tabla `clicks`
4. Limpiar los ~33 eventos con `place` genérico
