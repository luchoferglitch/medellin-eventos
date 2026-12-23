// Rediseño 2027 — resto del home (debajo de la portada) y pie de página nuevo.
// Maqueta aprobada el 23-dic-2026 (tableros Resto2027 y Resto2027Movil): barra de filtros fija,
// carriles horizontales (fin de semana, gratis, teatro y comedia, en familia), franja para
// organizadores y proveedores, cuadrícula "Todos los eventos" con "Cargar más" y pie en 4 columnas.
//
// Solo se monta cuando esRediseno2027() es verdadero. El filtrado sigue siendo el de App.jsx
// (mismos estados y misma lógica de matchesEvent): este archivo solo cambia la presentación.
// Las tarjetas abren el mismo modal de detalle (onOpenEvent); el clic en "Comprar boleta"
// sigue pasando por registrarClic sin cambios.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, SlidersHorizontal, ChevronLeft, ChevronRight, Heart, LayoutGrid, List, Mail, X, Megaphone, Store, CalendarDays } from "lucide-react";
import { hoyBogota, vigente, municipioDelEvento } from "./rediseno2027";
import { esGratis, formatPriceLabel } from "./priceLabel";
import { trackEvent } from "./analytics";

// Mismo número de WhatsApp que OrganizadoresLanding.jsx.
const WHATSAPP_NUMBER = "573113151542";
const whatsappLink = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

const LOCALE = { es: "es-CO", en: "en-US", pt: "pt-BR", fr: "fr-FR" };

const TXT = {
  es: {
    filtros: "Filtros", todo: "Todo", hoy: "Hoy", finde: "Este fin de semana", findeCorto: "Finde", semana: "Esta semana", semanaCorto: "Semana",
    mes: "Este mes", gratis: "Gratis", masFiltros: "Más filtros", cerrar: "Cerrar filtros", categorias: "Categorías", planesPara: "Planes para…",
    otrosFiltros: "Fecha y ubicación",
    findeTitulo: "Este fin de semana", gratisTitulo: "Gratis esta semana", gratisSub: (a, b) => `Planes sin pagar entrada, ${a === b ? `el ${a}` : `del ${a} al ${b}`}`,
    teatroTitulo: "Teatro y comedia", teatroSub: "Lo que viene en las salas", familiaTitulo: "En familia", familiaSub: "Planes para ir con niños",
    verTodos: "Ver todos", anterior: "Anterior", siguiente: "Siguiente",
    todos: "Todos los eventos", resultados: (q) => `Resultados para "${q}"`, conFiltros: "Eventos con los filtros elegidos",
    vigentes: (n) => `${n} ${n === 1 ? "evento" : "eventos"} · ordenados por fecha`, cuadricula: "Cuadrícula", lista: "Lista",
    cargarMas: (n) => `Cargar más · quedan ${n}`, limpiar: "Quitar filtros", hasta: "HASTA", cargando: "Cargando eventos…",
    sinResultados: "No encontramos eventos con esos filtros.", guardar: "Guardar evento", quitarGuardado: "Quitar de guardados",
    nuevo: "NUEVO EN 2027", franjaTitulo: "¿Organizas eventos o rentas para eventos?", franjaTituloCorto: "¿Organizas eventos?",
    franjaTexto: "Publicar es gratis. Si quieres que más gente vea tu evento, destácalo en el banner de la portada.",
    destaca: "Destaca tu evento", porSemana: "por semana", destacaDetalle: "o $150.000 el mes · precio de lanzamiento hasta el 31 de marzo. Sale marcado como \"Destacado · Pagado\".",
    quieroDestacar: "Quiero destacar", publicaGratis: "Publica gratis",
    publicaTexto: "Tu evento con página propia, en Google, en el mapa y en el boletín de los viernes. ¿Rentas sillas, sonido o carpas? Entra al directorio de proveedores.",
    publicarEvento: "Publicar evento", soyProveedor: "Soy proveedor",
    msjDestacar: "Hola, quiero destacar un evento en el banner de Medellín Vibra.",
    pieTexto: "La agenda que vibra sin fronteras. Nacimos en Medellín y hoy reunimos los planes del Área Metropolitana y el Oriente Cercano en un solo lugar, actualizados a diario.",
    explora: "Explora", participa: "Participa", mapa: "Mapa", paraOrganizadores: "Para organizadores", proveedores: "Proveedores", nosotros: "Nosotros",
    faq: "Preguntas frecuentes", boletin: "Los planes, cada viernes", boletinTexto: "Recibe el boletín semanal con lo mejor de la agenda.",
    tuCorreo: "Tu correo", tuNombre: "Tu nombre (opcional)", suscribirme: "Suscribirme", suscribiendo: "Enviando…",
    gracias: "¡Listo! Revisa tu correo para confirmar.", legal: "Agenda cultural de Medellín, el Área Metropolitana y el Oriente Cercano",
  },
  en: {
    filtros: "Filters", todo: "All", hoy: "Today", finde: "This weekend", findeCorto: "Weekend", semana: "This week", semanaCorto: "Week",
    mes: "This month", gratis: "Free", masFiltros: "More filters", cerrar: "Close filters", categorias: "Categories", planesPara: "Plans for…",
    otrosFiltros: "Date and location",
    findeTitulo: "This weekend", gratisTitulo: "Free this week", gratisSub: (a, b) => `No ticket needed, ${a === b ? a : `${a} to ${b}`}`,
    teatroTitulo: "Theater and comedy", teatroSub: "Coming up on stage", familiaTitulo: "Family plans", familiaSub: "Things to do with kids",
    verTodos: "See all", anterior: "Previous", siguiente: "Next",
    todos: "All events", resultados: (q) => `Results for "${q}"`, conFiltros: "Events matching your filters",
    vigentes: (n) => `${n} ${n === 1 ? "event" : "events"} · sorted by date`, cuadricula: "Grid", lista: "List",
    cargarMas: (n) => `Load more · ${n} left`, limpiar: "Clear filters", hasta: "UNTIL", cargando: "Loading events…",
    sinResultados: "No events match those filters.", guardar: "Save event", quitarGuardado: "Remove from saved",
    nuevo: "NEW IN 2027", franjaTitulo: "Do you organize events or rent event gear?", franjaTituloCorto: "Do you organize events?",
    franjaTexto: "Publishing is free. If you want more people to see your event, feature it in the homepage banner.",
    destaca: "Feature your event", porSemana: "per week", destacaDetalle: "or $150,000 COP a month · launch price until March 31. Labeled \"Featured · Paid\".",
    quieroDestacar: "Feature my event", publicaGratis: "Publish for free",
    publicaTexto: "Your event gets its own page, on Google, on the map and in the Friday newsletter. Rent chairs, sound or tents? Join the vendor directory.",
    publicarEvento: "Publish event", soyProveedor: "I'm a vendor",
    msjDestacar: "Hi, I'd like to feature an event in the Medellín Vibra banner.",
    pieTexto: "The agenda that vibrates without borders. Born in Medellín, today we bring together plans across the Metropolitan Area and Eastern Antioquia, updated daily.",
    explora: "Explore", participa: "Get involved", mapa: "Map", paraOrganizadores: "For organizers", proveedores: "Vendors", nosotros: "About us",
    faq: "FAQ", boletin: "Plans every Friday", boletinTexto: "Get the weekly newsletter with the best of the agenda.",
    tuCorreo: "Your email", tuNombre: "Your name (optional)", suscribirme: "Subscribe", suscribiendo: "Sending…",
    gracias: "Done! Check your email to confirm.", legal: "Cultural agenda for Medellín, the Metropolitan Area and Eastern Antioquia",
  },
  pt: {
    filtros: "Filtros", todo: "Tudo", hoy: "Hoje", finde: "Este fim de semana", findeCorto: "Fim de semana", semana: "Esta semana", semanaCorto: "Semana",
    mes: "Este mês", gratis: "Grátis", masFiltros: "Mais filtros", cerrar: "Fechar filtros", categorias: "Categorias", planesPara: "Programas para…",
    otrosFiltros: "Data e localização",
    findeTitulo: "Este fim de semana", gratisTitulo: "Grátis esta semana", gratisSub: (a, b) => `Sem pagar entrada, ${a === b ? a : `de ${a} a ${b}`}`,
    teatroTitulo: "Teatro e comédia", teatroSub: "O que vem por aí nas salas", familiaTitulo: "Em família", familiaSub: "Programas com crianças",
    verTodos: "Ver todos", anterior: "Anterior", siguiente: "Próximo",
    todos: "Todos os eventos", resultados: (q) => `Resultados para "${q}"`, conFiltros: "Eventos com os filtros escolhidos",
    vigentes: (n) => `${n} ${n === 1 ? "evento" : "eventos"} · por data`, cuadricula: "Grade", lista: "Lista",
    cargarMas: (n) => `Carregar mais · faltam ${n}`, limpiar: "Limpar filtros", hasta: "ATÉ", cargando: "Carregando eventos…",
    sinResultados: "Não encontramos eventos com esses filtros.", guardar: "Salvar evento", quitarGuardado: "Remover dos salvos",
    nuevo: "NOVO EM 2027", franjaTitulo: "Você organiza eventos ou aluga equipamentos?", franjaTituloCorto: "Você organiza eventos?",
    franjaTexto: "Publicar é grátis. Se quiser que mais gente veja seu evento, destaque-o no banner da página inicial.",
    destaca: "Destaque seu evento", porSemana: "por semana", destacaDetalle: "ou $150.000 COP por mês · preço de lançamento até 31 de março. Aparece como \"Destaque · Pago\".",
    quieroDestacar: "Quero destacar", publicaGratis: "Publique grátis",
    publicaTexto: "Seu evento com página própria, no Google, no mapa e no boletim de sexta. Aluga cadeiras, som ou tendas? Entre no diretório de fornecedores.",
    publicarEvento: "Publicar evento", soyProveedor: "Sou fornecedor",
    msjDestacar: "Olá, quero destacar um evento no banner do Medellín Vibra.",
    pieTexto: "A agenda que vibra sem fronteiras. Nascemos em Medellín e hoje reunimos os programas da Área Metropolitana e do Oriente Próximo em um só lugar, atualizados diariamente.",
    explora: "Explore", participa: "Participe", mapa: "Mapa", paraOrganizadores: "Para organizadores", proveedores: "Fornecedores", nosotros: "Sobre nós",
    faq: "Perguntas frequentes", boletin: "Os programas, toda sexta", boletinTexto: "Receba o boletim semanal com o melhor da agenda.",
    tuCorreo: "Seu e-mail", tuNombre: "Seu nome (opcional)", suscribirme: "Inscrever-me", suscribiendo: "Enviando…",
    gracias: "Pronto! Confira seu e-mail para confirmar.", legal: "Agenda cultural de Medellín, da Área Metropolitana e do Oriente Próximo",
  },
  fr: {
    filtros: "Filtres", todo: "Tout", hoy: "Aujourd'hui", finde: "Ce week-end", findeCorto: "Week-end", semana: "Cette semaine", semanaCorto: "Semaine",
    mes: "Ce mois-ci", gratis: "Gratuit", masFiltros: "Plus de filtres", cerrar: "Fermer les filtres", categorias: "Catégories", planesPara: "Sorties pour…",
    otrosFiltros: "Date et lieu",
    findeTitulo: "Ce week-end", gratisTitulo: "Gratuit cette semaine", gratisSub: (a, b) => `Sans billet, ${a === b ? `le ${a}` : `du ${a} au ${b}`}`,
    teatroTitulo: "Théâtre et humour", teatroSub: "À l'affiche bientôt", familiaTitulo: "En famille", familiaSub: "Sorties avec les enfants",
    verTodos: "Tout voir", anterior: "Précédent", siguiente: "Suivant",
    todos: "Tous les événements", resultados: (q) => `Résultats pour « ${q} »`, conFiltros: "Événements selon vos filtres",
    vigentes: (n) => `${n} ${n === 1 ? "événement" : "événements"} · par date`, cuadricula: "Grille", lista: "Liste",
    cargarMas: (n) => `Voir plus · ${n} restants`, limpiar: "Effacer les filtres", hasta: "JUSQU'AU", cargando: "Chargement…",
    sinResultados: "Aucun événement ne correspond à ces filtres.", guardar: "Enregistrer", quitarGuardado: "Retirer des favoris",
    nuevo: "NOUVEAU EN 2027", franjaTitulo: "Vous organisez des événements ou louez du matériel ?", franjaTituloCorto: "Vous organisez des événements ?",
    franjaTexto: "Publier est gratuit. Pour que plus de monde voie votre événement, mettez-le à la une sur la page d'accueil.",
    destaca: "Mettez votre événement à la une", porSemana: "par semaine", destacaDetalle: "ou 150 000 COP par mois · prix de lancement jusqu'au 31 mars. Signalé « À la une · Payé ».",
    quieroDestacar: "Mettre à la une", publicaGratis: "Publiez gratuitement",
    publicaTexto: "Votre événement avec sa propre page, sur Google, sur la carte et dans la lettre du vendredi. Vous louez chaises, sono ou tentes ? Rejoignez l'annuaire des prestataires.",
    publicarEvento: "Publier un événement", soyProveedor: "Je suis prestataire",
    msjDestacar: "Bonjour, je souhaite mettre un événement à la une sur Medellín Vibra.",
    pieTexto: "L'agenda qui vibre sans frontières. Nés à Medellín, nous réunissons aujourd'hui les sorties de l'Aire métropolitaine et de l'Orient proche, mises à jour chaque jour.",
    explora: "Explorer", participa: "Participer", mapa: "Carte", paraOrganizadores: "Pour les organisateurs", proveedores: "Prestataires", nosotros: "À propos",
    faq: "FAQ", boletin: "Les sorties, chaque vendredi", boletinTexto: "Recevez la lettre hebdomadaire avec le meilleur de l'agenda.",
    tuCorreo: "Votre e-mail", tuNombre: "Votre nom (facultatif)", suscribirme: "M'inscrire", suscribiendo: "Envoi…",
    gracias: "C'est fait ! Vérifiez votre e-mail pour confirmer.", legal: "Agenda culturel de Medellín, de l'Aire métropolitaine et de l'Orient proche",
  },
};

const slugify = (str) =>
  str?.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/\s+/g, "-")
    .slice(0, 80) || "";

// <a> real (rastreo, nueva pestaña, SEO); el clic izquierdo normal abre el modal de detalle.
const clicTarjeta = (e, abrir) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  abrir();
};

// Fechas como texto YYYY-MM-DD, siempre en hora Bogotá (UTC-5 fijo).
const sumarDias = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const diaSemana = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = domingo

// Viernes a domingo: el fin de semana en curso, o el próximo (mismo criterio que /finde).
export function rangoFinde(hoy) {
  const d = diaSemana(hoy);
  if (d === 6) return { desde: hoy, hasta: sumarDias(hoy, 1) };
  if (d === 0) return { desde: hoy, hasta: hoy };
  const viernes = sumarDias(hoy, (5 - d + 7) % 7);
  return { desde: d === 5 ? hoy : viernes, hasta: sumarDias(viernes, 2) };
}
// De hoy al domingo de esta semana.
export function rangoSemana(hoy) {
  const d = diaSemana(hoy);
  return { desde: hoy, hasta: sumarDias(hoy, d === 0 ? 0 : 7 - d) };
}

const fmt = (iso, lang, opts) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALE[lang] || "es-CO", { timeZone: "UTC", ...opts });
const limpio = (s) => s.replace(/\./g, "").toUpperCase();

// Fecha de la tarjeta: la próxima ocurrencia, o "HASTA" + fecha final si ya empezó.
function insignia(ev, hoy, lang, proximaDe, tx) {
  const inicio = ev.recurrencia ? (proximaDe?.(ev) || ev.fechaReal) : ev.fechaReal;
  if (!inicio) return null;
  const fin = ev.fechaFin || ev.fechaReal;
  if (!ev.recurrencia && inicio < hoy && fin > hoy) {
    return { arriba: tx.hasta, dia: Number(fin.slice(8, 10)), mes: limpio(fmt(fin, lang, { month: "short" })) };
  }
  const iso = inicio < hoy ? hoy : inicio;
  return { arriba: limpio(fmt(iso, lang, { weekday: "short" })), dia: Number(iso.slice(8, 10)), mes: limpio(fmt(iso, lang, { month: "short" })) };
}

const traslapa = (ev, desde, hasta, proximaDe) => {
  if (ev.recurrencia) {
    const p = proximaDe?.(ev);
    return !!p && p >= desde && p <= hasta;
  }
  if (!ev.fechaReal) return false;
  return ev.fechaReal <= hasta && (ev.fechaFin || ev.fechaReal) >= desde;
};
const inicioEfectivo = (ev, hoy, proximaDe) => {
  const f = ev.recurrencia ? (proximaDe?.(ev) || ev.fechaReal) : ev.fechaReal;
  return !f ? "9999" : f < hoy ? hoy : f;
};

function lugarCorto(ev) {
  const venue = String(ev.place || "").split(",")[0].trim();
  const muni = municipioDelEvento(ev.place, ev.zona);
  if (!venue) return muni || ev.zona || "";
  return muni && !venue.toLowerCase().includes(muni.toLowerCase()) ? `${venue} · ${muni}` : venue;
}

export function Tarjeta2027({ ev, hoy, lang, langPrefix, tx, imagenDe, proximaDe, onOpen, ancho, guardado, onGuardar, catLabel, extra }) {
  const ins = insignia(ev, hoy, lang, proximaDe, tx);
  const img = imagenDe(ev);
  const gratis = esGratis(ev.price);
  return (
    <div className="r27-card" style={ancho ? { width: ancho } : undefined}>
      <a className="r27-card-link" href={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`} onClick={(e) => clicTarjeta(e, onOpen)}>
        <div className="r27-ph">
          {img && <img src={img} alt="" loading="lazy" />}
          {ins && (
            <div className="r27-fecha" aria-hidden="true">
              <span className="ft">{ins.arriba}</span><span className="fd">{ins.dia}</span><span className="fm">{ins.mes}</span>
            </div>
          )}
          {ev.cat && <span className="r27-cat">{catLabel(ev.cat)}</span>}
        </div>
        <div className="r27-cb">
          <div className="r27-ct">{ev.title}</div>
          <div className="r27-cv"><MapPin size={13} aria-hidden="true" /><span>{lugarCorto(ev)}</span></div>
          <div className={`r27-cp ${gratis ? "gratis" : ""}`}>{formatPriceLabel(ev.price)}</div>
        </div>
      </a>
      {onGuardar && (
        <button type="button" className={`r27-guardar ${guardado ? "on" : ""}`} aria-pressed={guardado}
          aria-label={guardado ? tx.quitarGuardado : tx.guardar} onClick={() => onGuardar(ev.id)}>
          <Heart size={16} fill={guardado ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      )}
      {extra}
    </div>
  );
}

function Carril({ id, titulo, sub, ver, eventos, tx, onVerTodos, renderTarjeta }) {
  const ref = useRef(null);
  const mover = (dir) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.8), behavior: "smooth" });
    trackEvent({ action: "flecha_carril", category: "Portada2027", label: id });
  };
  return (
    <section className="r27-rail" aria-labelledby={`r27-${id}`}>
      <div className="r27-rh">
        <div>
          <h2 id={`r27-${id}`}>{titulo}</h2>
          {sub && <p>{sub}</p>}
        </div>
        <div className="r27-rlink">
          {ver && (ver.to
            ? <Link to={ver.to} onClick={() => trackEvent({ action: "ver_todos_carril", category: "Portada2027", label: id })}>{tx.verTodos} →</Link>
            : <button type="button" className="r27-linkbtn" onClick={onVerTodos}>{tx.verTodos} →</button>)}
          <button type="button" className="r27-flecha" aria-label={`${tx.anterior}: ${titulo}`} onClick={() => mover(-1)}><ChevronLeft size={20} /></button>
          <button type="button" className="r27-flecha" aria-label={`${tx.siguiente}: ${titulo}`} onClick={() => mover(1)}><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="r27-track" ref={ref}>
        {eventos.map((ev, i) => renderTarjeta(ev, i, id))}
      </div>
    </section>
  );
}

const POR_PAGINA = 24;

export function Resto2027(props) {
  const {
    events, displayList, loading, lang, langPrefix, zonaActiva,
    activeDateFilter, setActiveDateFilter, activeFilter, setActiveFilter, activeIntenciones, setActiveIntenciones,
    search, setSearch, cats, catLabel, intenciones, imagenDe, proximaDe, onOpenEvent,
    isSaved, toggleSave, adminExtra, slotFiltrosExtra, slotAviso, slotProveedor, slotDespues, onPublicar, gridRef,
    viewMode, setViewMode, hayOtrosFiltros, limpiarOtrosFiltros,
  } = props;
  const tx = TXT[lang] || TXT.es;
  const hoy = hoyBogota();
  const [panel, setPanel] = useState(false);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const panelRef = useRef(null);

  const vig = useMemo(() => events.filter(e => vigente(e, hoy) && (!zonaActiva || e.zona === zonaActiva)), [events, hoy, zonaActiva]);
  // En los carriles van primero los eventos puntuales o que empiezan pronto, y al final las
  // temporadas largas que ya empezaron y siguen más de una semana (exposiciones, alumbrados): si no, una sola sala con
  // varias exposiciones vigentes llena todo el carril.
  const enCurso = (e) => !e.recurrencia && !!e.fechaReal && e.fechaReal < hoy && (e.fechaFin || e.fechaReal) > sumarDias(hoy, 7);
  const ordenar = (lista) => [...lista].sort((a, b) =>
    (enCurso(a) - enCurso(b)) || inicioEfectivo(a, hoy, proximaDe).localeCompare(inicioEfectivo(b, hoy, proximaDe)));

  const carriles = useMemo(() => {
    const f = rangoFinde(hoy), s = rangoSemana(hoy);
    const largo = (iso) => fmt(iso, lang, { weekday: "long", day: "numeric", month: "long" });
    const corto = (iso) => fmt(iso, lang, { day: "numeric", month: "long" });
    const findeSub = f.desde === f.hasta ? largo(f.desde) : `${largo(f.desde)} – ${largo(f.hasta)}`;
    const lista = [
      { id: "finde", titulo: tx.findeTitulo, sub: findeSub.charAt(0).toUpperCase() + findeSub.slice(1),
        ver: { to: `${langPrefix}/finde` }, eventos: ordenar(vig.filter(e => traslapa(e, f.desde, f.hasta, proximaDe))) },
      { id: "gratis", titulo: tx.gratisTitulo, sub: tx.gratisSub(corto(s.desde), corto(s.hasta)),
        ver: { to: "/gratis" }, eventos: ordenar(vig.filter(e => esGratis(e.price) && traslapa(e, s.desde, s.hasta, proximaDe))) },
      { id: "franja" },
      { id: "teatro", titulo: tx.teatroTitulo, sub: tx.teatroSub, ver: { to: "/categoria/teatro" },
        eventos: ordenar(vig.filter(e => e.cat === "Teatro" || e.cat === "Comedia")) },
      { id: "familia", titulo: tx.familiaTitulo, sub: tx.familiaSub, ver: { intencion: "con_ninos" },
        eventos: ordenar(vig.filter(e => e.intenciones?.includes("con_ninos"))) },
    ];
    // Máximo dos eventos del mismo lugar por carril, para que se vea la variedad de la agenda.
    const variado = (evs) => {
      const n = {};
      return evs.filter(e => { const k = String(e.place || "").split(",")[0].trim().toLowerCase(); n[k] = (n[k] || 0) + 1; return n[k] <= 2; });
    };
    return lista.map(c => c.eventos ? { ...c, eventos: variado(c.eventos).slice(0, 12) } : c);
  }, [vig, hoy, lang, langPrefix]); // eslint-disable-line react-hooks/exhaustive-deps

  const conteoCat = useMemo(() => {
    const n = {};
    vig.forEach(e => { if (e.cat) n[e.cat] = (n[e.cat] || 0) + 1; });
    return n;
  }, [vig]);

  const filtrando = activeDateFilter !== "Todos" || activeFilter !== "Todos" || activeIntenciones.length > 0 || !!search || hayOtrosFiltros;

  // Volver a la primera página cada vez que cambia lo que se está filtrando.
  useEffect(() => { setVisibles(POR_PAGINA); }, [activeDateFilter, activeFilter, activeIntenciones, search, zonaActiva, hayOtrosFiltros]);

  // Panel "Más filtros": se cierra con Escape o al tocar fuera.
  useEffect(() => {
    if (!panel) return;
    const k = (e) => { if (e.key === "Escape") setPanel(false); };
    const fuera = (e) => { if (!e.target.closest?.(".r27-sticky")) setPanel(false); };
    window.addEventListener("keydown", k);
    document.addEventListener("pointerdown", fuera);
    return () => { window.removeEventListener("keydown", k); document.removeEventListener("pointerdown", fuera); };
  }, [panel]);

  const irALista = () => setTimeout(() => gridRef?.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);

  const elegirFecha = (val) => {
    setActiveDateFilter(activeDateFilter === val ? "Todos" : val);
    trackEvent({ action: "filtro_fecha", category: "Portada2027", label: val });
    irALista();
  };
  const elegirTodo = () => {
    setActiveDateFilter("Todos"); setActiveFilter("Todos"); setActiveIntenciones([]); setSearch(""); limpiarOtrosFiltros?.();
    trackEvent({ action: "filtro_fecha", category: "Portada2027", label: "Todo" });
  };
  const elegirCat = (c) => {
    setActiveFilter(activeFilter === c ? "Todos" : c);
    trackEvent({ action: "filtro_categoria", category: "Portada2027", label: c });
    setPanel(false); irALista();
  };
  const elegirIntencion = (v) => {
    setActiveIntenciones(activeIntenciones.includes(v) ? [] : [v]);
    trackEvent({ action: "filtro_intencion", category: "Portada2027", label: v });
    setPanel(false); irALista();
  };

  const abrir = (origen) => (ev, pos) => onOpenEvent(ev, origen, pos);
  const tarjeta = (origen, ancho) => (ev, i) => (
    <Tarjeta2027 key={ev.id} ev={ev} hoy={hoy} lang={lang} langPrefix={langPrefix} tx={tx} imagenDe={imagenDe} proximaDe={proximaDe}
      onOpen={() => abrir(origen)(ev, i + 1)} ancho={ancho} guardado={isSaved(ev.id)} onGuardar={toggleSave} catLabel={catLabel}
      extra={adminExtra?.(ev)} />
  );

  const chipsFecha = [
    ["Hoy", tx.hoy, tx.hoy], ["FinDeSemana", tx.finde, tx.findeCorto], ["EstaSemana", tx.semana, tx.semanaCorto], ["EsteMes", tx.mes, null],
  ];
  const nFiltrosPanel = (activeFilter !== "Todos" ? 1 : 0) + activeIntenciones.length + (hayOtrosFiltros ? 1 : 0);

  // Mismo criterio que los carriles: las temporadas largas ya empezadas van al final del listado.
  const ordenada = useMemo(() => ordenar(displayList), [displayList, hoy]); // eslint-disable-line react-hooks/exhaustive-deps
  const lista = ordenada.slice(0, visibles);
  const quedan = Math.max(0, displayList.length - visibles);
  const tituloLista = search ? tx.resultados(search) : filtrando ? tx.conFiltros : tx.todos;

  return (
    <div className="r27">
      <div className="r27-sticky">
      <div className="r27-fbar" role="toolbar" aria-label={tx.filtros}>
        <div className="r27-fscroll">
          <button type="button" className={`r27-chip solo-pc ${!filtrando ? "on" : ""}`} aria-pressed={!filtrando} onClick={elegirTodo}>{tx.todo}</button>
          {chipsFecha.map(([val, largo, corto]) => (
            <button key={val} type="button" className={`r27-chip ${corto ? "" : "solo-pc"} ${activeDateFilter === val ? "on" : ""}`}
              aria-pressed={activeDateFilter === val} onClick={() => elegirFecha(val)}>
              <span className="solo-pc">{largo}</span>{corto && <span className="solo-movil">{corto}</span>}
            </button>
          ))}
          <span className="r27-sep solo-pc" aria-hidden="true" />
          <button type="button" className={`r27-chip free ${activeDateFilter === "Gratis" ? "on" : ""}`} aria-pressed={activeDateFilter === "Gratis"} onClick={() => elegirFecha("Gratis")}>{tx.gratis}</button>
        </div>
        <button type="button" className={`r27-chip r27-mas ${panel || nFiltrosPanel ? "on-borde" : ""}`} aria-expanded={panel} aria-controls="r27-panel"
          aria-label={tx.masFiltros} onClick={() => setPanel(p => !p)}>
          <SlidersHorizontal size={16} aria-hidden="true" /><span className="solo-pc">{tx.masFiltros}</span>
          {nFiltrosPanel > 0 && <span className="r27-n">{nFiltrosPanel}</span>}
        </button>
      </div>

      {panel && (
        <div className="r27-panel" id="r27-panel" ref={panelRef}>
          <button type="button" className="r27-cerrar" aria-label={tx.cerrar} onClick={() => setPanel(false)}><X size={18} /></button>
          <div>
            <h3>{tx.categorias}</h3>
            <div className="r27-pills">
              {cats.filter(c => conteoCat[c]).map(c => (
                <button key={c} type="button" className={`r27-pill ${activeFilter === c ? "on" : ""}`} aria-pressed={activeFilter === c} onClick={() => elegirCat(c)}>
                  {catLabel(c)} <b>{conteoCat[c]}</b>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3>{tx.planesPara}</h3>
            <div className="r27-pills">
              {intenciones.map(({ value, label }) => (
                <button key={value} type="button" className={`r27-pill ${activeIntenciones.includes(value) ? "on" : ""}`} aria-pressed={activeIntenciones.includes(value)} onClick={() => elegirIntencion(value)}>{label}</button>
              ))}
            </div>
            {slotFiltrosExtra && (
              <>
                <h3 style={{ marginTop: 18 }}>{tx.otrosFiltros}</h3>
                <div className="r27-pills r27-extra">{slotFiltrosExtra}</div>
              </>
            )}
          </div>
        </div>
      )}
      </div>

      {!filtrando && carriles.map(c => c.id === "franja" ? (
        <section key="franja" className="r27-franja" aria-label={tx.franjaTituloCorto}>
          <div className="r27-franja-intro">
            <span className="r27-etq">{tx.nuevo}</span>
            <h2><span className="solo-pc">{tx.franjaTitulo}</span><span className="solo-movil">{tx.franjaTituloCorto}</span></h2>
            <p>{tx.franjaTexto}</p>
          </div>
          <div className="r27-box">
            <h3><Megaphone size={20} aria-hidden="true" /> {tx.destaca}</h3>
            <div className="r27-precio">$50.000 <small>{tx.porSemana}</small></div>
            <div className="r27-box-t">{tx.destacaDetalle}</div>
            <a className="r27-btn" href={whatsappLink(tx.msjDestacar)} target="_blank" rel="noopener noreferrer"
              onClick={() => trackEvent({ action: "click_destacar_evento", category: "Conversión", label: "franja_2027" })}>{tx.quieroDestacar}</a>
          </div>
          <div className="r27-box">
            <h3><Store size={20} aria-hidden="true" /> {tx.publicaGratis}</h3>
            <div className="r27-box-t">{tx.publicaTexto}</div>
            <div className="r27-btns">
              <button type="button" className="r27-btn" onClick={() => { trackEvent({ action: "click_publicar_evento", category: "Conversión", label: "franja_2027" }); onPublicar(); }}>{tx.publicarEvento}</button>
              <Link className="r27-btn alt" to="/proveedores" onClick={() => trackEvent({ action: "click_banner_proveedores", category: "Conversión", label: "franja_2027" })}>{tx.soyProveedor}</Link>
            </div>
          </div>
        </section>
      ) : c.eventos.length >= 3 ? (
        <Carril key={c.id} id={c.id} titulo={c.titulo} sub={c.sub} ver={c.ver} eventos={c.eventos} tx={tx}
          onVerTodos={() => { if (c.ver?.intencion) { setActiveIntenciones([c.ver.intencion]); trackEvent({ action: "ver_todos_carril", category: "Portada2027", label: c.id }); irALista(); } }}
          renderTarjeta={(ev, i) => tarjeta(`carril_${c.id}`, undefined)(ev, i)} />
      ) : null)}

      {!filtrando && slotProveedor}

      <section className="r27-rail r27-todos" ref={gridRef} aria-labelledby="r27-todos">
        <div className="r27-rh">
          <div>
            <h2 id="r27-todos">{tituloLista}</h2>
            <p>{loading ? tx.cargando : tx.vigentes(displayList.length)}</p>
          </div>
          <div className="r27-rlink">
            {filtrando && <button type="button" className="r27-linkbtn" onClick={elegirTodo}>{tx.limpiar}</button>}
            <div className="r27-vista solo-pc" role="group" aria-label={`${tx.cuadricula} / ${tx.lista}`}>
              <button type="button" className={`r27-chip ${viewMode === "grid" ? "on" : ""}`} aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")}><LayoutGrid size={15} aria-hidden="true" /> {tx.cuadricula}</button>
              <button type="button" className={`r27-chip ${viewMode === "list" ? "on" : ""}`} aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}><List size={15} aria-hidden="true" /> {tx.lista}</button>
            </div>
          </div>
        </div>
        {slotAviso}
        {!loading && displayList.length === 0 ? (
          <p className="r27-vacio">{tx.sinResultados} <button type="button" className="r27-linkbtn" onClick={elegirTodo}>{tx.limpiar}</button></p>
        ) : (
          <div className={viewMode === "list" ? "r27-lista" : "r27-grid"}>
            {lista.map((ev, i) => tarjeta("listado")(ev, i))}
          </div>
        )}
        {quedan > 0 && (
          <div className="r27-cargar">
            <button type="button" onClick={() => { setVisibles(v => v + POR_PAGINA); trackEvent({ action: "cargar_mas", category: "Portada2027", label: String(visibles + POR_PAGINA) }); }}>
              {tx.cargarMas(quedan)}
            </button>
          </div>
        )}
      </section>

      {slotDespues}
    </div>
  );
}

export function Pie2027({ lang, langPrefix, navigate, subEmail, setSubEmail, subNombre, setSubNombre, honeypot, setHoneypot, handleSubscribe, subLoading, subDone, iconos }) {
  const tx = TXT[lang] || TXT.es;
  const { InstagramIcon, FacebookIcon, YoutubeIcon } = iconos;
  const ir = (ruta) => (e) => { e.preventDefault(); navigate(ruta); };
  const enlaces = {
    explora: [
      [tx.hoy, `${langPrefix}/hoy`], [tx.finde, `${langPrefix}/finde`], [tx.gratis, "/gratis"], [tx.semana, `${langPrefix}/esta-semana`],
    ],
    participa: [
      [tx.paraOrganizadores, "/para-organizadores"], [tx.proveedores, "/proveedores"], [tx.nosotros, "/nosotros"], [tx.faq, `${langPrefix}/preguntas-frecuentes`],
    ],
  };
  return (
    <footer className="r27-pie">
      <div className="r27-pie-in">
        <div>
          <h3>Medellín Vibra</h3>
          <p>{tx.pieTexto}</p>
          <div className="r27-redes">
            <a href="https://www.instagram.com/medellinvibra.co/" target="_blank" rel="noopener noreferrer" aria-label="Instagram @medellinvibra.co"><InstagramIcon size={18} /><span>@medellinvibra.co</span></a>
            <a href="https://www.facebook.com/profile.php?id=61591129902444" target="_blank" rel="noopener noreferrer" aria-label="Facebook Medellín Vibra"><FacebookIcon size={18} /><span>Facebook</span></a>
            <a href="https://www.youtube.com/@MedellinVibra" target="_blank" rel="noopener noreferrer" aria-label="YouTube @MedellinVibra"><YoutubeIcon size={18} /><span>YouTube</span></a>
            <a href="mailto:hola@medellinvibra.co" aria-label="hola@medellinvibra.co"><Mail size={18} /><span>hola@medellinvibra.co</span></a>
          </div>
        </div>
        <nav aria-label={tx.explora}>
          <h3>{tx.explora}</h3>
          <ul>{enlaces.explora.map(([l, r]) => <li key={r}><a href={r} onClick={ir(r)}>{l}</a></li>)}</ul>
        </nav>
        <nav aria-label={tx.participa}>
          <h3>{tx.participa}</h3>
          <ul>{enlaces.participa.map(([l, r]) => <li key={r}><a href={r} onClick={ir(r)}>{l}</a></li>)}</ul>
        </nav>
        <div>
          <h3>{tx.boletin}</h3>
          {subDone ? (
            <p className="r27-gracias" role="status"><CalendarDays size={16} aria-hidden="true" /> {tx.gracias}</p>
          ) : (
            <>
              <p>{tx.boletinTexto}</p>
              <form className="r27-nl" onSubmit={(e) => { e.preventDefault(); handleSubscribe("footer"); }}>
                <input type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} className="r27-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                <label htmlFor="r27-nl-nombre" className="r27-sr">{tx.tuNombre}</label>
                <input id="r27-nl-nombre" type="text" placeholder={tx.tuNombre} value={subNombre} onChange={e => setSubNombre(e.target.value)} />
                <div className="r27-nl-fila">
                  <label htmlFor="r27-nl-correo" className="r27-sr">{tx.tuCorreo}</label>
                  <input id="r27-nl-correo" type="email" required placeholder={tx.tuCorreo} value={subEmail} onChange={e => setSubEmail(e.target.value)} />
                  <button type="submit" className="r27-btn" disabled={subLoading}>{subLoading ? tx.suscribiendo : tx.suscribirme}</button>
                </div>
              </form>
            </>
          )}
        </div>
        <div className="r27-legal">
          <span>© {new Date().getFullYear()} Medellín Vibra · {tx.legal}</span>
        </div>
      </div>
    </footer>
  );
}

// Estilos: variables de la portada 2027 (.p27) para claro y oscuro. La franja y el pie
// son siempre oscuros (como el banner), así que el contraste no depende del tema.
export const css2027Resto = `
  .r27 { --r27-bg: #F5F3EF; --r27-card: #FFFFFF; --r27-line: rgba(0,0,0,0.10); --r27-text: #1a1a1a; --r27-muted: #5f5648; --r27-chip: #FFFFFF; --r27-panel: #FFFFFF; --r27-gratis: #157A3B; }
  .dark-mode .r27 { --r27-bg: #1C1915; --r27-card: #2A251F; --r27-line: rgba(255,244,224,0.12); --r27-text: #FFF4E0; --r27-muted: #e6d9bf; --r27-chip: #2A251F; --r27-panel: #24201B; --r27-gratis: #7FD49B; }
  .r27 { color: var(--r27-text); font-family: var(--font-body); background: var(--r27-bg); padding-bottom: 8px; text-align: left; }
  .r27 h2, .r27 h3 { font-family: var(--font-display); font-weight: 400; letter-spacing: 1px; margin: 0; }
  .r27 .solo-movil { display: none; }
  .r27-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

  .r27-sticky { position: sticky; top: 60px; z-index: 50; }
  .r27-fbar { display: flex; align-items: center; gap: 10px; padding: 12px 24px; background: color-mix(in srgb, var(--r27-bg) 96%, transparent); backdrop-filter: blur(12px); border-bottom: 1px solid var(--r27-line); }
  .r27-fscroll { display: flex; align-items: center; gap: 10px; overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; }
  .r27-fscroll::-webkit-scrollbar { display: none; }
  .r27-chip { flex-shrink: 0; display: inline-flex; align-items: center; gap: 7px; padding: 9px 16px; border-radius: 999px; border: 1px solid var(--r27-line); background: var(--r27-chip); color: var(--r27-text); font: inherit; font-size: 14px; font-weight: 700; min-height: 42px; cursor: pointer; white-space: nowrap; box-sizing: border-box; }
  .r27-chip.on { background: #E0A21B; border-color: #E0A21B; color: #1a1205; }
  .r27-chip.free { border-color: var(--r27-gratis); color: var(--r27-gratis); }
  .r27-chip.free.on { background: var(--r27-gratis); color: #fff; }
  .dark-mode .r27-chip.free.on { color: #10240f; }
  .r27-chip.on-borde { border-color: #E0A21B; }
  .r27-chip:focus-visible, .r27-pill:focus-visible, .r27-flecha:focus-visible, .r27-btn:focus-visible, .r27-linkbtn:focus-visible, .r27-guardar:focus-visible, .r27-card-link:focus-visible, .r27-cargar button:focus-visible { outline: 3px solid #E0A21B; outline-offset: 2px; }
  .r27-n { background: #E0A21B; color: #1a1205; border-radius: 999px; font-size: 12px; min-width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; }
  .r27-sep { width: 1px; height: 28px; background: var(--r27-line); flex-shrink: 0; }

  .r27-panel { position: absolute; left: 24px; right: 24px; top: 100%; max-height: calc(100vh - 160px); overflow-y: auto; box-shadow: 0 18px 40px rgba(0,0,0,.25); box-sizing: border-box; margin: 0; border: 1px solid rgba(224,162,27,.45); border-top: none; border-radius: 0 0 22px 22px; background: var(--r27-panel); padding: 20px 56px 22px 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
  .r27-panel h3 { font-size: 22px; color: var(--gold-text); margin-bottom: 10px; }
  .r27-cerrar { position: absolute; top: 12px; right: 12px; width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--r27-line); background: none; color: var(--r27-text); cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .r27-pills { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .r27-pill { padding: 8px 14px; border-radius: 999px; background: var(--r27-bg); color: var(--r27-text); border: 1px solid var(--r27-line); font: inherit; font-size: 14px; min-height: 40px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .r27-pill b { color: var(--r27-muted); font-weight: 500; }
  .r27-pill.on { background: #E0A21B; border-color: #E0A21B; color: #1a1205; }
  .r27-pill.on b { color: #1a1205; }
  .r27-extra .filter-chip { margin: 0; }

  .r27-rail { padding: 32px 0 4px; }
  .r27-rh { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding: 0 24px; margin-bottom: 16px; }
  .r27-rh h2 { font-size: 40px; color: var(--r27-text); line-height: 1; }
  .r27-rh p { margin: 6px 0 0; color: var(--r27-muted); font-size: 15px; }
  .r27-rlink { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
  .r27-rlink a, .r27-linkbtn { font-weight: 700; color: var(--gold-text); text-decoration: none; background: none; border: none; font: inherit; font-weight: 700; cursor: pointer; padding: 8px 2px; }
  .r27-rlink a:hover, .r27-linkbtn:hover { text-decoration: underline; }
  .r27-flecha { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--r27-line); background: var(--r27-chip); color: var(--r27-text); display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .r27-track { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none; padding: 2px 24px 6px; scroll-padding: 0 24px; }
  .r27-track::-webkit-scrollbar { display: none; }
  .r27-track .r27-card { width: 250px; flex-shrink: 0; scroll-snap-align: start; }

  .r27-card { position: relative; display: flex; flex-direction: column; background: var(--r27-card); border: 1px solid var(--r27-line); border-radius: 20px; overflow: hidden; }
  .r27-card:hover { border-color: rgba(224,162,27,.6); }
  .r27-card-link { display: flex; flex-direction: column; flex: 1; color: inherit; text-decoration: none; border-radius: 20px; }
  .r27-ph { position: relative; aspect-ratio: 16 / 9; background: #141210; overflow: hidden; }
  .r27-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .r27-fecha { position: absolute; left: 10px; top: 10px; min-width: 52px; padding: 5px 4px 6px; border-radius: 12px; background: #FFF4E0; color: #1a1205; display: flex; flex-direction: column; align-items: center; line-height: 1; box-sizing: border-box; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
  .r27-fecha .ft { font-size: 10px; font-weight: 700; letter-spacing: .5px; }
  .r27-fecha .fd { font-family: var(--font-display); font-size: 28px; margin-top: 2px; }
  .r27-fecha .fm { font-size: 11px; font-weight: 700; }
  .r27-cat { position: absolute; right: 10px; bottom: 10px; background: rgba(20,18,16,.85); color: #FFF4E0; font-size: 12px; font-weight: 700; padding: 5px 10px; border-radius: 999px; }
  .r27-cb { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
  .r27-ct { font-weight: 700; font-size: 15px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 39px; }
  .r27-cv { display: flex; align-items: center; gap: 6px; color: var(--r27-muted); font-size: 13px; min-width: 0; }
  .r27-cv span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .r27-cv svg { flex-shrink: 0; }
  .r27-cp { font-weight: 700; font-size: 14px; margin-top: auto; color: var(--gold-text); }
  .r27-cp.gratis { color: var(--r27-gratis); }
  .r27-guardar { position: absolute; right: 10px; top: 10px; width: 38px; height: 38px; border-radius: 50%; border: none; background: rgba(20,18,16,.78); color: #FFF4E0; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .r27-guardar.on { color: #ff6b6b; }
  .r27-admin-tag { margin: 0 14px 12px; padding: 6px 8px; border-radius: 8px; border: 1px dashed var(--r27-line); background: var(--r27-bg); color: var(--r27-text); font: inherit; font-size: 12px; }

  .r27-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; padding: 0 24px; }
  .r27-lista { display: flex; flex-direction: column; gap: 12px; padding: 0 24px; }
  .r27-lista .r27-card-link { flex-direction: row; }
  .r27-lista .r27-ph { width: 220px; flex-shrink: 0; }
  .r27-lista .r27-guardar { top: auto; bottom: 12px; }
  .r27-vista { display: flex; gap: 6px; }
  .r27-vacio { padding: 30px 24px; color: var(--r27-muted); font-size: 16px; }
  .r27-cargar { display: flex; justify-content: center; padding: 26px 0 8px; }
  .r27-cargar button { padding: 14px 28px; border-radius: 999px; border: 1px solid var(--r27-line); background: var(--r27-chip); color: var(--r27-text); font: inherit; font-weight: 700; min-height: 48px; cursor: pointer; }

  .r27-franja { margin: 40px 24px 8px; border-radius: 28px; padding: 32px; display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 20px; align-items: stretch; color: #FFF4E0;
    background: linear-gradient(rgba(20,18,16,.80), rgba(20,18,16,.80)), radial-gradient(circle at 15% 20%, #8a5a0c 0%, transparent 45%), radial-gradient(circle at 90% 85%, #14361F 0%, transparent 50%), #1a1612; border: 1px solid rgba(224,162,27,.3); }
  .r27-franja-intro { display: flex; flex-direction: column; gap: 12px; justify-content: center; }
  .r27-franja h2 { font-size: 44px; color: #E0A21B; line-height: 1; }
  .r27-franja p { margin: 0; color: #e6d9bf; font-size: 16px; line-height: 1.5; }
  .r27-etq { align-self: flex-start; font-size: 11px; font-weight: 700; letter-spacing: .5px; padding: 4px 9px; border-radius: 999px; background: #FFF4E0; color: #1a1205; }
  .r27-box { background: rgba(255,244,224,.06); border: 1px solid rgba(255,244,224,.14); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
  .r27-box h3 { font-size: 26px; color: #FFF4E0; display: flex; align-items: center; gap: 8px; }
  .r27-box h3 svg { color: #E0A21B; }
  .r27-precio { font-family: var(--font-display); font-size: 34px; color: #FFF4E0; }
  .r27-precio small { font-family: var(--font-body); font-size: 14px; color: #e6d9bf; }
  .r27-box-t { color: #e6d9bf; font-size: 14px; line-height: 1.5; }
  .r27-btns { display: flex; gap: 10px; flex-wrap: wrap; margin-top: auto; }
  .r27-btn { align-self: flex-start; margin-top: auto; padding: 12px 20px; border-radius: 12px; background: #E0A21B; color: #1a1205; font: inherit; font-weight: 700; min-height: 44px; box-sizing: border-box; display: inline-flex; align-items: center; border: 1px solid #E0A21B; cursor: pointer; text-decoration: none; }
  .r27-btns .r27-btn { margin-top: 0; }
  .r27-btn.alt { background: transparent; color: #E0A21B; }
  .r27-btn:disabled { opacity: .7; cursor: default; }

  .r27-pie { text-align: left; margin-top: 0; border-top: 1px solid rgba(224,162,27,.25); background: #141210; color: #FFF4E0; }
  .r27-pie-in { max-width: 1280px; margin: 0 auto; padding: 44px 24px 28px; display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.4fr; gap: 32px; box-sizing: border-box; }
  .r27-pie h3 { font-family: var(--font-display); font-weight: 400; letter-spacing: 1px; font-size: 22px; color: #E0A21B; margin: 0 0 12px; }
  .r27-pie p { color: #e6d9bf; font-size: 14px; line-height: 1.6; margin: 0 0 12px; }
  .r27-pie ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .r27-pie li a, .r27-redes a, .r27-idiomas a { color: #FFF4E0; font-size: 14px; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; min-height: 32px; }
  .r27-pie a:hover { text-decoration: underline; }
  .r27-pie a:focus-visible, .r27-pie input:focus-visible { outline: 3px solid #E0A21B; outline-offset: 2px; }
  .r27-redes { display: flex; flex-direction: column; gap: 2px; }
  .r27-nl { display: flex; flex-direction: column; gap: 8px; }
  .r27-nl-fila { display: flex; gap: 8px; }
  .r27-nl input { flex: 1; min-width: 0; padding: 12px 14px; border-radius: 12px; border: 1px solid rgba(255,244,224,.25); background: #24201B; color: #FFF4E0; font: inherit; min-height: 44px; box-sizing: border-box; }
  .r27-nl input::placeholder { color: #b9ad95; }
  .r27-nl .r27-btn { margin-top: 0; }
  .r27-hp { position: absolute; left: -9999px; opacity: 0; height: 0; width: 0; }
  .r27-gracias { display: flex; align-items: center; gap: 8px; color: #E0A21B !important; font-weight: 700; }
  .r27-legal { grid-column: 1 / -1; border-top: 1px solid rgba(255,244,224,.08); padding-top: 18px; display: flex; justify-content: space-between; color: #b9ad95; font-size: 13px; flex-wrap: wrap; gap: 10px; }
  .r27-idiomas { display: flex; gap: 14px; }
  .r27-idiomas a { font-size: 13px; min-height: 24px; }
  .r27-idiomas a[aria-current] { color: #E0A21B; font-weight: 700; }

  @media (max-width: 1100px) { .r27-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .r27-franja { grid-template-columns: 1fr 1fr; } .r27-franja-intro { grid-column: 1 / -1; } }
  @media (max-width: 900px) { .r27-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .r27-pie-in { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 768px) {
    .r27 .solo-pc { display: none; }
    .r27 .solo-movil { display: inline; }
    .r27-fbar { padding: 10px 12px; gap: 6px; }
    .r27-fscroll { gap: 6px; }
    .r27-chip { padding: 8px 12px; font-size: 13.5px; min-height: 40px; }
    .r27-mas { width: 44px; justify-content: center; padding: 0; position: relative; }
    .r27-mas .r27-n { position: absolute; top: -4px; right: -4px; }
    .r27-panel { left: 10px; right: 10px; grid-template-columns: 1fr; padding: 18px 16px 20px; gap: 18px; }
    .r27-rail { padding: 26px 0 2px; }
    .r27-rh { padding: 0 14px; margin-bottom: 12px; }
    .r27-rh h2 { font-size: 30px; }
    .r27-rh p { font-size: 13px; }
    .r27-flecha { display: none; }
    .r27-track { padding: 2px 14px 6px; gap: 12px; scroll-padding: 0 14px; }
    .r27-track .r27-card { width: 270px; }
    .r27-grid, .r27-lista { grid-template-columns: 1fr; padding: 0 14px; gap: 14px; }
    .r27-lista .r27-card-link { flex-direction: column; }
    .r27-lista .r27-ph { width: auto; }
    .r27-franja { margin: 30px 14px 4px; padding: 20px; grid-template-columns: 1fr; gap: 14px; border-radius: 22px; }
    .r27-franja h2 { font-size: 34px; }
    .r27-pie-in { grid-template-columns: 1fr; padding: 32px 18px 28px; gap: 24px; }
    .r27-nl-fila { flex-direction: column; }
    .r27-nl-fila .r27-btn { align-self: stretch; justify-content: center; }
  }
  @media (prefers-reduced-motion: reduce) { .r27-track { scroll-behavior: auto; } }
`;
