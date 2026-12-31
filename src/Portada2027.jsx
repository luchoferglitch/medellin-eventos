// Portada 2027 (rediseño). Solo se monta cuando esRediseno2027() es verdadero.
// Piezas aprobadas: menú región → ciudad, banner rotativo de destacados sobre
// negro translúcido, "Qué hacer hoy" con mapa real de pines, fondo carbón cálido.
//
// Las tarjetas abren el mismo modal de detalle que el resto del home (onOpenEvent):
// el clic en "Comprar boleta" sigue pasando por registrarClic sin ningún cambio.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { REGIONES_2027, conteosPorRegion, hoyBogota, ocurreHoy, vigente, municipioDelEvento } from "./rediseno2027";
import { MIN_EVENTS_FOR_CIUDAD_PAGE, rutaCiudad } from "./ciudades";
import { trackEvent } from "./analytics";

const TXT = {
  es: { regiones: "Regiones", ciudades: "Ciudades", todas: "Todas", destacados: "Destacados", destacado: "DESTACADO · PAGADO", proximos: "PRÓXIMAMENTE", hoyTitulo: "Qué hacer hoy", hoySub: "Eventos de hoy. Toca un pin del mapa para ver el evento.", verHoy: "Ver todos los de hoy", sinHoy: "Hoy no hay eventos publicados. Mira lo que viene esta semana.", verSemana: "Ver esta semana", mapa: "Mapa de los eventos de hoy", anterior: "Anterior", siguiente: "Siguiente", irA: "Ir al destacado", sinCoords: "sin ubicación en el mapa", regionLabel: { "Medellín": "Medellín", "Área Metropolitana": "Área Metropolitana", "Oriente Cercano": "Oriente Cercano" } },
  en: { regiones: "Regions", ciudades: "Towns", todas: "All", destacados: "Featured", destacado: "FEATURED · PAID", proximos: "COMING UP", hoyTitulo: "What to do today", hoySub: "Today's events. Tap a pin on the map to see the event.", verHoy: "See all of today", sinHoy: "No events published for today. See what's on this week.", verSemana: "See this week", mapa: "Map of today's events", anterior: "Previous", siguiente: "Next", irA: "Go to featured event", sinCoords: "not on the map", regionLabel: { "Medellín": "Medellín", "Área Metropolitana": "Metro Area", "Oriente Cercano": "Near East" } },
  pt: { regiones: "Regiões", ciudades: "Cidades", todas: "Todas", destacados: "Destaques", destacado: "DESTAQUE · PAGO", proximos: "EM BREVE", hoyTitulo: "O que fazer hoje", hoySub: "Eventos de hoje. Toque num pino do mapa para ver o evento.", verHoy: "Ver todos de hoje", sinHoy: "Não há eventos publicados para hoje. Veja o que vem esta semana.", verSemana: "Ver esta semana", mapa: "Mapa dos eventos de hoje", anterior: "Anterior", siguiente: "Próximo", irA: "Ir ao destaque", sinCoords: "sem local no mapa", regionLabel: { "Medellín": "Medellín", "Área Metropolitana": "Área Metropolitana", "Oriente Cercano": "Oriente Próximo" } },
  fr: { regiones: "Régions", ciudades: "Villes", todas: "Toutes", destacados: "À la une", destacado: "À LA UNE · PAYÉ", proximos: "BIENTÔT", hoyTitulo: "Que faire aujourd'hui", hoySub: "Les événements du jour. Touchez une épingle pour voir l'événement.", verHoy: "Voir tout aujourd'hui", sinHoy: "Aucun événement publié aujourd'hui. Voyez ce qui arrive cette semaine.", verSemana: "Voir cette semaine", mapa: "Carte des événements du jour", anterior: "Précédent", siguiente: "Suivant", irA: "Aller à l'événement", sinCoords: "pas sur la carte", regionLabel: { "Medellín": "Medellín", "Área Metropolitana": "Aire métropolitaine", "Oriente Cercano": "Orient proche" } },
};

const slugify = (str) =>
  str?.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/\s+/g, "-")
    .slice(0, 80) || "";

// Mismo comportamiento que handleCardLinkClick en App.jsx: <a> real para
// rastreo y nueva pestaña, modal de detalle en el clic izquierdo normal.
const clicTarjeta = (e, abrir) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  abrir();
};

const fechaCorta = (ev, lang) => {
  if (!ev.fechaReal) return ev.date || "";
  const d = new Date(`${ev.fechaReal}T12:00:00`);
  const locale = { es: "es-CO", en: "en-US", pt: "pt-BR", fr: "fr-FR" }[lang] || "es-CO";
  return d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
};

const css = `
  .p27 { --p27-bg: #F5F3EF; --p27-card: #FFFFFF; --p27-line: rgba(0,0,0,0.08); --p27-text: #1a1a1a; --p27-muted: #6b6152; }
  .dark-mode .p27 { --p27-bg: #1C1915; --p27-card: #2A251F; --p27-line: rgba(255,244,224,0.10); --p27-text: #FFF4E0; --p27-muted: #e6d9bf; }
  .p27 { color: var(--p27-text); font-family: var(--font-body); }

  /* Menú región → ciudad */
  .p27-menu { padding: 12px 24px 10px; border-bottom: 1px solid var(--p27-line); background: var(--p27-bg); }
  .p27-scroll { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; padding-bottom: 2px; }
  .p27-scroll::-webkit-scrollbar { display: none; }
  .p27-region { flex-shrink: 0; display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 999px; font-weight: 700; font-size: 14px; text-decoration: none; color: var(--p27-text); border: 1px solid var(--p27-line); background: var(--p27-card); white-space: nowrap; min-height: 40px; box-sizing: border-box; }
  .p27-region.activa { background: #E0A21B; border-color: #E0A21B; color: #1a1205; }
  .p27-region .n { font-weight: 500; opacity: 0.75; }
  .p27-ciudades { margin-top: 10px; align-items: center; }
  .p27-ciudades-label { flex-shrink: 0; font-size: 13px; font-weight: 700; color: var(--gold-text); }
  .p27-ciudad { flex-shrink: 0; background: none; border: none; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; padding: 6px 4px; font: inherit; font-size: 14px; color: var(--p27-text); white-space: nowrap; min-height: 36px; }
  .p27-ciudad:hover, .p27-ciudad:focus-visible { text-decoration: underline; }
  .p27-ciudad .n { color: var(--p27-muted); }
  .p27-ciudades-sep { flex-shrink: 0; width: 1px; height: 18px; background: var(--p27-muted); opacity: .5; margin: 0 6px; }

  /* Banner de destacados: negro translúcido sobre color, siempre oscuro */
  .p27-banner { margin: 20px 24px 0; padding: 16px; border-radius: 28px; color: #FFF4E0;
    background: linear-gradient(rgba(20,18,16,.82), rgba(20,18,16,.82)),
      radial-gradient(circle at 20% 15%, #8a5a0c 0%, transparent 45%),
      radial-gradient(circle at 85% 80%, #14361F 0%, transparent 50%),
      radial-gradient(circle at 70% 20%, #5a2340 0%, transparent 40%), #1a1612; }
  .p27-banner-head { display: flex; align-items: center; justify-content: space-between; margin: 2px 4px 12px; }
  .p27-banner-head h2 { font-family: var(--font-display); font-weight: 400; letter-spacing: 1px; font-size: 26px; color: #E0A21B; margin: 0; }
  .p27-flechas { display: flex; gap: 8px; }
  .p27-flecha { width: 40px; height: 40px; border-radius: 50%; border: 1px solid rgba(255,244,224,.3); background: rgba(255,244,224,.06); color: #FFF4E0; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .p27-track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; -webkit-overflow-scrolling: touch; border-radius: 20px; }
  .p27-track::-webkit-scrollbar { display: none; }
  /* 23-dic: el título ya no va encima del afiche (se pisaba con el texto propio del afiche).
     Arriba el afiche completo (contain) sobre una copia desenfocada; abajo una franja oscura fija con el texto,
     igual en modo claro y oscuro, así que el contraste no depende del tema ni de la imagen. */
  .p27-slide { position: relative; flex: 0 0 100%; scroll-snap-align: start; height: 400px; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; color: #FFF4E0; text-decoration: none; background: #141210; border: 1px solid rgba(255,244,224,.10); box-sizing: border-box; }
  .p27-slide:focus-visible { outline: 3px solid #E0A21B; outline-offset: 2px; }
  .p27-slide-img { position: relative; flex: 1; min-height: 0; overflow: hidden; background: #2A251F; }
  .p27-slide-img .fondo { position: absolute; inset: -24px; width: calc(100% + 48px); height: calc(100% + 48px); object-fit: cover; filter: blur(20px) brightness(.5); }
  .p27-slide-img .afiche { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
  .p27-slide-txt { flex-shrink: 0; text-align: left; background: #141210; border-top: 1px solid rgba(224,162,27,.30); padding: 12px 18px 14px; }
  .p27-badge { display: inline-block; background: #FFF4E0; color: #1a1205; font-weight: 700; font-size: 12px; padding: 5px 11px; border-radius: 999px; letter-spacing: .5px; }
  .p27-slide h3 { font-family: var(--font-display); font-weight: 400; letter-spacing: .5px; font-size: clamp(24px, 2.4vw, 32px); line-height: 1; margin: 6px 0 6px; color: #FFF4E0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .p27-slide .p27-badge { font-size: 11px; padding: 4px 10px; }
  .p27-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 15px; color: #f3e6cc; }
  .p27-meta span { display: inline-flex; align-items: center; gap: 5px; }
  .p27-puntos { display: flex; justify-content: center; gap: 4px; margin-top: 10px; }
  .p27-punto { width: 24px; height: 24px; border: none; background: none; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .p27-punto span { display: block; width: 10px; height: 6px; border-radius: 6px; background: rgba(255,244,224,.3); transition: width .2s; }
  .p27-punto.activo span { width: 30px; background: #E0A21B; }

  /* Qué hacer hoy + mapa */
  .p27-hoy { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.1fr); gap: 24px; padding: 28px 24px 8px; align-items: stretch; }
  .p27-hoy > div:first-child { text-align: left; }
  .p27-hoy h2 { font-family: var(--font-display); font-weight: 400; letter-spacing: 1px; font-size: 40px; margin: 0; color: var(--p27-text); }
  .p27-hoy-sub { color: var(--p27-muted); font-size: 15px; margin: 6px 0 16px; line-height: 1.5; }
  .p27-lista { display: flex; flex-direction: column; gap: 10px; }
  .p27-item { text-align: left; display: flex; gap: 14px; align-items: center; background: var(--p27-card); border: 1px solid var(--p27-line); border-radius: 16px; padding: 10px; color: inherit; text-decoration: none; }
  .p27-item-img { width: 64px; height: 64px; border-radius: 12px; background: #2b2418 center/cover no-repeat; flex-shrink: 0; }
  .p27-item-t { font-weight: 700; font-size: 15px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .p27-item-m { font-size: 13px; color: var(--p27-muted); margin-top: 3px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .p27-ver { display: inline-block; margin-top: 14px; font-weight: 700; color: var(--gold-text); text-decoration: none; }
  .p27-mapa { height: auto; min-height: 360px; border-radius: 22px; overflow: hidden; border: 1px solid var(--p27-line); background: #2e2619; position: relative; z-index: 0; }
  .dark-mode .p27-mapa .leaflet-tile-pane { filter: brightness(.72) contrast(1.08) saturate(.85); }
  .p27-pin { width: 18px; height: 18px; border-radius: 50%; background: #E0A21B; border: 2px solid #1a1205; box-shadow: 0 0 0 6px rgba(224,162,27,.28); }

  @media (min-width: 900px) {
    /* Tercios exactos (con 14 px de separación): la primera ocupa dos tercios y las demás uno.
       Así, al llegar al final del carrusel, el borde izquierdo siempre cae en una tarjeta y ninguna queda cortada. */
    .p27-slide { flex-basis: calc((100% - 28px) * 2 / 3 + 14px); height: 430px; }
    .p27-slide + .p27-slide { flex-basis: calc((100% - 28px) / 3); }
    .p27-slide + .p27-slide h3 { font-size: 22px; }
    .p27-slide + .p27-slide .p27-meta { font-size: 13px; }
  }
  @media (max-width: 768px) {
    .p27-menu { padding: 10px 14px 8px; }
    .p27-banner { margin: 14px 12px 0; padding: 12px; border-radius: 22px; }
    .p27-slide { height: 380px; }
    .p27-slide-txt { padding: 12px 14px 14px; }
    .p27-slide h3 { font-size: 24px; }
    .p27-meta { font-size: 13px; }
    .p27-flechas { display: none; }
    .p27-hoy { grid-template-columns: 1fr; padding: 22px 14px 4px; gap: 18px; }
    .p27-hoy h2 { font-size: 34px; }
    .p27-mapa { height: 300px; min-height: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .p27-track { scroll-behavior: auto; } }
`;

// Carbón cálido (#1C1915) en modo oscuro para todo el sitio mientras el rediseño está activo.
// Solo cambia colores de fondo; ningún componente ni flujo cambia de comportamiento.
export const css2027Global = `
  .rediseno-2027.dark-mode { --surface: #2A251F; --surface2: #332D25; --dark: #141210; --border: rgba(255,244,224,0.10); --text: #FFF4E0; --muted: #b9ad95; }
  .rediseno-2027.dark-mode body, body.rediseno-2027.dark-mode { background: #1C1915; }
  .rediseno-2027.dark-mode .app { background: #1C1915; }
  .rediseno-2027.dark-mode .nav { background: rgba(28,25,21,0.95); }
  .rediseno-2027.dark-mode .bottom-nav { background: rgba(28,25,21,0.97); }
  .rediseno-2027.dark-mode .filters-bar, .rediseno-2027.dark-mode .tags-bar,
  .rediseno-2027.dark-mode .detail-panel, .rediseno-2027.dark-mode .auth-modal,
  .rediseno-2027.dark-mode .intention-grid, .rediseno-2027.dark-mode .zona-group-wrap { background: #24201B; }
  .rediseno-2027.dark-mode .filter-chip { background: #332D25; }
  .rediseno-2027 .hero { min-height: 0; }
  .rediseno-2027 .hero-bg::after { background: linear-gradient(to right, rgba(28,25,21,0.88) 40%, rgba(28,25,21,0.55) 100%); }
  .rediseno-2027 .hero-content { padding: 36px 24px 32px; }
  /* Portada compacta (opción B, 21-dic): frase, fecha de nacimiento, buscador y contadores. El h1 se queda (es el título SEO de cada
     página de zona), pero en tamaño de encabezado, no de portada. Solo se oculta la etiqueta de ubicación. */
  .rediseno-2027 .hero-title { font-size: clamp(26px, 3.2vw, 36px); line-height: 1.05; margin-bottom: 6px; }
  .rediseno-2027 .hero-title br { display: none; }
  .rediseno-2027 .hero-title .accent, .rediseno-2027 .hero-title .accent-red { margin-left: .22em; }
  /* Se conservan (pedido del 21-dic) la fecha de nacimiento y los cuatro contadores, en versión compacta. */
  .rediseno-2027 .hero-tag { display: none; }
  .rediseno-2027 .hero-born { margin-bottom: 14px !important; padding: 5px 14px !important; } /* lleva estilos en línea */
  .rediseno-2027 .hero .stats { margin-top: 16px; }
  .rediseno-2027 .hero .stat-num { font-size: 28px; }
  @media (min-width: 769px) { .rediseno-2027 .hero-title { text-align: left; } }
  .rediseno-2027 .hero-sub { margin-bottom: 16px; }
  @media (max-width: 768px) { .rediseno-2027 .hero-content { padding: 20px 16px 20px; } }
`;

export function MenuRegiones2027({ events, lang, langPrefix, zonaActiva, onCiudad }) {
  const tx = TXT[lang] || TXT.es;
  const hoy = hoyBogota();
  const conteos = useMemo(() => conteosPorRegion(events, hoy), [events, hoy]);
  const ciudades = useMemo(() => {
    const fuente = zonaActiva ? [zonaActiva] : REGIONES_2027.map(r => r.zona);
    const lista = [];
    for (const z of fuente) {
      for (const [nombre, n] of Object.entries(conteos[z]?.ciudades || {})) {
        if (nombre === "Medellín") continue; // Medellín ya es su propio botón de región
        lista.push({ nombre, n, zona: z });
      }
    }
    // Regla (PDR-014): primero por región, en el orden de los botones de arriba
    // (Área Metropolitana, luego Oriente Cercano); dentro de cada región, de más a
    // menos eventos vigentes; en empate, alfabético.
    const ordenRegion = z => REGIONES_2027.findIndex(r => r.zona === z);
    return lista.sort((a, b) => ordenRegion(a.zona) - ordenRegion(b.zona) || b.n - a.n || a.nombre.localeCompare(b.nombre, "es")).slice(0, zonaActiva ? 30 : 12);
  }, [conteos, zonaActiva]);

  return (
    <nav className="p27 p27-menu" aria-label={tx.regiones}>
      <div className="p27-scroll">
        <Link to={langPrefix || "/"} className={`p27-region ${!zonaActiva ? "activa" : ""}`} aria-current={!zonaActiva ? "page" : undefined}>{tx.todas}</Link>
        {REGIONES_2027.map(({ zona, path }) => (
          <Link key={zona} to={`${langPrefix}${path}`} className={`p27-region ${zonaActiva === zona ? "activa" : ""}`} aria-current={zonaActiva === zona ? "page" : undefined}
            onClick={() => trackEvent({ action: "filtro_zona", category: "Portada2027", label: zona })}>
            {tx.regionLabel[zona]} <span className="n">· {conteos[zona]?.total || 0}</span>
          </Link>
        ))}
      </div>
      {ciudades.length > 0 && (
        <div className="p27-scroll p27-ciudades">
          <span className="p27-ciudades-label">{zonaActiva ? `${tx.regionLabel[zonaActiva]}:` : `${tx.ciudades}:`}</span>
          {ciudades.map((c, i) => [
            i > 0 && ciudades[i - 1].zona !== c.zona && <span key={`sep-${c.zona}`} className="p27-ciudades-sep" aria-hidden="true" />,
            c.n >= MIN_EVENTS_FOR_CIUDAD_PAGE ? (
            // Ciudad con página propia (/ciudad/:slug, solo español): enlace real, indexable.
            <Link key={`${c.zona}-${c.nombre}`} to={rutaCiudad(c.nombre)} className="p27-ciudad"
              onClick={() => trackEvent({ action: "filtro_ciudad", category: "Filtros", label: c.nombre })}>
              {c.nombre} <span className="n">({c.n})</span>
            </Link>
          ) : (
            <button key={`${c.zona}-${c.nombre}`} type="button" className="p27-ciudad" onClick={() => onCiudad(c.nombre, c.zona)}>
              {c.nombre} <span className="n">({c.n})</span>
            </button>
          )])}
        </div>
      )}
    </nav>
  );
}

export function BannerDestacados2027({ events, lang, langPrefix, onOpenEvent }) {
  const tx = TXT[lang] || TXT.es;
  const hoy = hoyBogota();
  const trackRef = useRef(null);
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(false);

  const { slides, sonDestacados } = useMemo(() => {
    const vig = events.filter(e => vigente(e, hoy));
    const dest = vig.filter(e => e.tag === "Destacado").sort((a, b) => (a.fechaReal || "").localeCompare(b.fechaReal || ""));
    if (dest.length > 0) return { slides: dest.slice(0, 8), sonDestacados: true };
    // Sin destacados vigentes: los próximos eventos con foto, marcados como "Próximamente", no como destacados.
    // Sin la imagen de respaldo: en el banner solo van eventos con pieza propia.
    return { slides: vig.filter(e => e.imageUrl && !e.imageUrl.includes("default-fallback") && (e.fechaReal || "") >= hoy).slice(0, 5), sonDestacados: false };
  }, [events, hoy]);

  const irA = (i) => {
    const el = trackRef.current;
    if (!el || !el.children[i]) return;
    el.scrollTo({ left: el.children[i].offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  // Rotación automática cada 6 s; se detiene si la persona interactúa o pidió menos movimiento.
  useEffect(() => {
    if (pausado || slides.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => irA((activo + 1) % slides.length), 6000);
    return () => clearInterval(id);
  }, [activo, pausado, slides.length]);

  const onScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    // Las tarjetas no miden lo mismo en computador (66 % / 34 %): se toma la más cercana al borde izquierdo.
    let mejor = 0, dist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - el.offsetLeft - el.scrollLeft);
      if (d < dist) { dist = d; mejor = i; }
    });
    setActivo(mejor);
  };

  if (slides.length === 0) return null;

  return (
    <section className="p27 p27-banner" aria-roledescription="carrusel" aria-label={tx.destacados}
      onPointerDown={() => setPausado(true)} onFocus={() => setPausado(true)}>
      <div className="p27-banner-head">
        <h2>{sonDestacados ? tx.destacados : tx.proximos}</h2>
        {slides.length > 1 && (
          <div className="p27-flechas">
            <button type="button" className="p27-flecha" aria-label={tx.anterior} onClick={() => { setPausado(true); irA((activo - 1 + slides.length) % slides.length); }}><ChevronLeft size={18} /></button>
            <button type="button" className="p27-flecha" aria-label={tx.siguiente} onClick={() => { setPausado(true); irA((activo + 1) % slides.length); }}><ChevronRight size={18} /></button>
          </div>
        )}
      </div>
      <div className="p27-track" ref={trackRef} onScroll={onScroll}>
        {slides.map((ev, i) => (
          <a key={ev.id} className="p27-slide" href={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
            aria-label={`${ev.title}, ${i + 1} / ${slides.length}`}
            onClick={(e) => clicTarjeta(e, () => onOpenEvent(ev, "destacado", i + 1))}>
            <div className="p27-slide-img" aria-hidden="true">
              {ev.imageUrl && <img className="fondo" src={ev.imageUrl} alt="" loading={i === 0 ? "eager" : "lazy"} />}
              {ev.imageUrl && <img className="afiche" src={ev.imageUrl} alt="" loading={i === 0 ? "eager" : "lazy"} />}
            </div>
            <div className="p27-slide-txt">
              {sonDestacados && <span className="p27-badge">{tx.destacado}</span>}
              <h3>{ev.title}</h3>
              <div className="p27-meta">
                <span><Calendar size={14} />{fechaCorta(ev, lang)}{ev.time && ev.time !== "Por confirmar" ? ` · ${ev.time}` : ""}</span>
                {ev.place && <span><MapPin size={14} />{municipioDelEvento(ev.place, ev.zona) || ev.zona}</span>}
              </div>
            </div>
          </a>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="p27-puntos">
          {slides.map((ev, i) => (
            <button key={ev.id} type="button" className={`p27-punto ${i === activo ? "activo" : ""}`} aria-label={`${tx.irA} ${i + 1}`} aria-current={i === activo ? "true" : undefined}
              onClick={() => { setPausado(true); irA(i); }}><span /></button>
          ))}
        </div>
      )}
    </section>
  );
}

function cargarLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (window.__mvLeafletPromise) return window.__mvLeafletPromise;
  window.__mvLeafletPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    s.onload = () => resolve(window.L);
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return window.__mvLeafletPromise;
}

export function HoyYMapa2027({ events, lang, langPrefix, zonaActiva, onOpenEvent }) {
  const tx = TXT[lang] || TXT.es;
  const hoy = hoyBogota();
  const mapaRef = useRef(null);
  const instanciaRef = useRef(null);
  const capaRef = useRef(null);
  // El callback se guarda en una ref para que redibujar el home no vuelva a pintar los pines.
  const abrirRef = useRef(onOpenEvent);
  useEffect(() => { abrirRef.current = onOpenEvent; }, [onOpenEvent]);
  const [visible, setVisible] = useState(() => typeof window !== "undefined" && !("IntersectionObserver" in window));

  const deHoy = useMemo(() => events.filter(e => ocurreHoy(e, hoy) && (!zonaActiva || e.zona === zonaActiva)), [events, hoy, zonaActiva]);

  // Lista de 4 (23-dic): primero lo que pasa hoy (puntual o que empieza hoy) y al final las temporadas
  // largas ya empezadas; un solo evento por lugar, para que un museo con varias salas no llene la lista.
  // El mapa sigue mostrando todos los eventos de hoy.
  const listaHoy = useMemo(() => {
    const largo = (e) => !e.recurrencia && e.fechaReal && e.fechaReal < hoy ? 1 : 0;
    const vistos = new Set();
    return [...deHoy]
      .sort((x, y) => largo(x) - largo(y))
      .filter(e => {
        const k = String(e.place || "").split(",")[0].trim().toLowerCase();
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
      })
      .slice(0, 4);
  }, [deHoy, hoy]);

  // El mapa se carga solo cuando la sección entra en pantalla (no pesa en el primer render del celular).
  useEffect(() => {
    const el = mapaRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((ents) => { if (ents.some(x => x.isIntersecting)) { setVisible(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelado = false;
    cargarLeaflet().then((L) => {
      if (cancelado || !mapaRef.current) return;
      if (!instanciaRef.current) {
        instanciaRef.current = L.map(mapaRef.current, { center: [6.2442, -75.5812], zoom: 11, scrollWheelZoom: false });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 19 }).addTo(instanciaRef.current);
      }
      const map = instanciaRef.current;
      if (capaRef.current) capaRef.current.remove();
      const capa = L.layerGroup().addTo(map);
      capaRef.current = capa;
      const icono = L.divIcon({ className: "", html: '<div class="p27-pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
      const puntos = [];
      deHoy.filter(e => e.lat != null && e.lng != null).forEach(ev => {
        const m = L.marker([ev.lat, ev.lng], { icon: icono, title: ev.title, keyboard: true }).addTo(capa);
        m.on("click", () => abrirRef.current(ev, "mapa"));
        puntos.push([ev.lat, ev.lng]);
      });
      if (puntos.length > 1) map.fitBounds(puntos, { padding: [30, 30], maxZoom: 14 });
      else if (puntos.length === 1) map.setView(puntos[0], 14);
      setTimeout(() => map.invalidateSize(), 120);
    }).catch(() => {});
    return () => { cancelado = true; };
  }, [visible, deHoy]);

  // El mapa toma la altura de la columna de eventos (21-dic): si esa altura cambia, Leaflet debe recalcular.
  useEffect(() => {
    const el = mapaRef.current;
    if (!el || !("ResizeObserver" in window)) return;
    const ro = new ResizeObserver(() => instanciaRef.current?.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => { instanciaRef.current?.remove(); instanciaRef.current = null; }, []);

  const conMapa = deHoy.filter(e => e.lat != null && e.lng != null).length;

  return (
    <section className="p27 p27-hoy" aria-labelledby="p27-hoy-titulo">
      <div>
        <h2 id="p27-hoy-titulo">{tx.hoyTitulo}</h2>
        <p className="p27-hoy-sub">{deHoy.length > 0 ? tx.hoySub : tx.sinHoy}</p>
        <div className="p27-lista">
          {listaHoy.map((ev, i) => (
            <a key={ev.id} className="p27-item" href={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
              onClick={(e) => clicTarjeta(e, () => onOpenEvent(ev, "hoy", i + 1))}>
              <div className="p27-item-img" style={ev.imageUrl ? { backgroundImage: `url(${ev.imageUrl})` } : undefined} aria-hidden="true" />
              <div style={{ minWidth: 0 }}>
                <div className="p27-item-t">{ev.title}</div>
                <div className="p27-item-m">
                  {[municipioDelEvento(ev.place, ev.zona) || ev.zona, ev.time && ev.time !== "Por confirmar" ? ev.time : null].filter(Boolean).join(" · ")}
                  {(ev.lat == null || ev.lng == null) ? ` · ${tx.sinCoords}` : ""}
                </div>
              </div>
            </a>
          ))}
        </div>
        {deHoy.length > 0
          ? <Link className="p27-ver" to={`${langPrefix}/hoy`}>{tx.verHoy} ({deHoy.length}) →</Link>
          : <Link className="p27-ver" to={`${langPrefix}/esta-semana`}>{tx.verSemana} →</Link>}
      </div>
      <div ref={mapaRef} className="p27-mapa" role="region" aria-label={`${tx.mapa} (${conMapa})`} />
    </section>
  );
}

export function Estilos2027() {
  return <style>{css + css2027Global}</style>;
}
