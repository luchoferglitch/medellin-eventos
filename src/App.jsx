import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Routes, Route, Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "./supabase";
import { registrarClic } from "./registrarClic";
import { registrarCampana } from "./registrarCampana";
import { initGA, logPageView, trackEvent } from "./analytics";
import { esGratis, formatPriceLabel } from "./priceLabel";
import { Calendar, MapPin, MessageCircle, Home, Search, Map as MapIcon, Heart, User, Settings, Sun, Moon, Clock, Mail, CalendarPlus, PartyPopper, Link2, Trash2, Tag, Ticket, Drama, Music, FerrisWheel, Landmark, Music4, Trophy, Telescope, ShoppingBag, Mic, Palette, Megaphone, MoreHorizontal, Store, HelpCircle, Info, Armchair, Speaker, Tent, MonitorPlay, UtensilsCrossed, Camera, Sofa, Truck, ShieldCheck, Wheat, Users, BadgeCheck, Bell, X } from "lucide-react";
import { translations } from "./translations";
import EventoPage from "./EventoPage";
import OrganizadorPage from "./OrganizadorPage";
import CategoriaPage from "./CategoriaPage";
import BarrioPage from "./BarrioPage";
import CiudadPage from "./CiudadPage";
import GratisPage from "./GratisPage";
import OrganizadoresLanding from "./OrganizadoresLanding";
import ProveedoresPage from "./ProveedoresPage";
import NosotrosPage from "./NosotrosPage";
import FaqPage from "./FaqPage";
import AprobacionEventoPage from "./AprobacionEventoPage";
import HoyPage from "./HoyPage";
import EstaSemanaPage from "./EstaSemanaPage";
import FindePage from "./FindePage";
import HeroBanner from "./HeroBanner";
import SeasonalRibbon, { ICONOS_TEMPORADA } from "./SeasonalRibbon";
import { getTemporadaActiva } from "./temporadas";
import NewsletterCTAs from "./NewsletterCTAs";
import PushBell from "./PushBell";
import PushSheet from "./PushSheet";
import { LanguageSelectorCompact } from "./components/LanguageSelector";
import FiltroCalendario, { eventoOcurreEnFecha } from "./FiltroCalendario";
import BackToTop from "./BackToTop";
import HreflangTags from "./components/HreflangTags";
import { getLangFromPath, getLangPrefix } from "./lang";
import { CAT_LABEL_KEY } from "./categoryLabels";

import catMusica from "./assets/cat-musica.jpg";
import catArte from "./assets/cat-arte.jpg";
import catComedia from "./assets/cat-comedia.jpg";
import catTech from "./assets/cat-tech.jpg";
import catBaile from "./assets/cat-baile.jpg";
import catDeportes from "./assets/cat-deportes.jpg";
import catTeatro from "./assets/cat-teatro.jpg";
import catGastronomia from "./assets/cat-gastronomia.jpg";
import catBienestar from "./assets/cat-bienestar.jpg";
import catAcademicos from "./assets/cat-academicos.jpg";
import PanelCrecimiento from "./PanelCrecimiento";
import { esRediseno2027, hoyBogota, vigente } from "./rediseno2027";
import { MenuRegiones2027, BannerDestacados2027, HoyYMapa2027, Estilos2027 } from "./Portada2027";
import { Resto2027, Pie2027, css2027Resto } from "./Resto2027";

// Iconos de marca (retirados de lucide-react; trazos originales MIT)
const InstagramIcon = ({ size = 14, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
);
const FacebookIcon = ({ size = 14, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
);
const YoutubeIcon = ({ size = 14, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg>
);

const CAT_CONFIG = {
  "Música":      { img: catMusica,      color: "#7C3AED" },
  "Arte":        { img: catArte,        color: "#EA580C" },
  "Comedia":     { img: catComedia,     color: "#D97706" },
  "Tech":        { img: catTech,        color: "#2563EB" },
  "Baile":       { img: catBaile,       color: "#DB2777" },
  "Deportes":    { img: catDeportes,    color: "#16A34A" },
  "Teatro":      { img: catTeatro,      color: "#DC2626" },
  "Gastronomía": { img: catGastronomia, color: "#C2410C" },
  "Bienestar":   { img: catBienestar,   color: "#059669" },
  "Académicos":  { img: catAcademicos,  color: "#0369A1" },
};

const getCatConfig = (cat) => CAT_CONFIG[cat] || { img: null, color: "#C8860A" };

// Sistema de tags editoriales
const TAGS_CONFIG = {
  "Destacado":        { emoji: "⭐", color: "#C8860A", bg: "rgba(200,134,10,0.12)", border: "rgba(200,134,10,0.3)" },
  "Últimas entradas": { emoji: "🎟️", color: "#DC2626", bg: "rgba(220,38,38,0.10)", border: "rgba(220,38,38,0.3)" },
  "Agotado":          { emoji: "🔥", color: "#7C3AED", bg: "rgba(124,58,237,0.10)", border: "rgba(124,58,237,0.3)" },
  "Nuevo":            { emoji: "🆕", color: "#059669", bg: "rgba(5,150,105,0.10)",  border: "rgba(5,150,105,0.3)"  },
  "Próximo":          { emoji: "", color: "#C8860A", bg: "rgba(200,134,10,0.12)", border: "rgba(200,134,10,0.3)" },
};

// El valor de `tag` filtra contra events.tag en Supabase y nunca se traduce.
const TAG_LABEL_KEY = {
  "Destacado": "tagLabelDestacado",
  "Últimas entradas": "tagLabelUltimasEntradas",
  "Agotado": "tagLabelAgotado",
  "Nuevo": "tagLabelNuevo",
  "Próximo": "tagLabelProximo",
  // Estos dos son los valores EXACTOS (mayúsculas) que escribe el cron
  // actualizar-tags-semanal — distintos de "Próximo" por el casing, no se tocan.
  "ESTA SEMANA": "tagLabelEstaSemanaCron",
  "PRÓXIMO": "tagLabelProximoCron",
};

// Texto visible del tag en tarjetas y detalle. El cron sigue escribiendo
// "PRÓXIMO" en la base (no se toca); solo cambia lo que se muestra: si el
// evento es de un año posterior al actual, la etiqueta dice el año ("2027")
// en vez de "PRÓXIMO", para que se note de un vistazo que no es de este año.
// Los chips de filtro por tag siguen usando el valor real de la base.
const tagDisplayLabel = (effTag, ev, t) => {
  if (effTag === "PRÓXIMO" && ev?.fechaReal) {
    const year = Number(String(ev.fechaReal).slice(0, 4));
    if (year > new Date().getFullYear()) return String(year);
  }
  return t[TAG_LABEL_KEY[effTag]] || effTag;
};

// El valor filtra contra events.intenciones (array) en Supabase y nunca se traduce.
// Un color por chip para distinguirlos entre sí — ninguno cerca del dorado de
// marca (--gold, #C8860A) para que no se confundan con el filtro de categoría.
const INTENCIONES_CONFIG = [
  { value: "al_aire_libre", labelKey: "intentionAlAireLibre", color: "#4B8B5A" },
  { value: "con_ninos", labelKey: "intentionConNinos", color: "#3D7EA6" },
  { value: "para_cita", labelKey: "intentionParaCita", color: "#B45C7A" },
  { value: "despues_oficina", labelKey: "intentionDespuesOficina", color: "#7B6BA8" },
];

const ADMIN_TAGS = ["Destacado", "Últimas entradas", "Agotado"]; // asignables manualmente

// Copia local de ProveedoresPage.jsx (TIPO_ICON/TIPO_COLORS) — no se exportan
// desde ahí, mismo patrón de duplicación que ese archivo ya usa para sus copias
// de utilidades de App.jsx. Solo para la tarjeta de proveedor destacado del home.
const PROVIDER_TIPO_ICON = {
  "Sillas y Mesas": Armchair, "Sonido e Iluminación": Speaker, "Carpas y Toldos": Tent,
  "Pantallas y Video": MonitorPlay, "Catering": UtensilsCrossed, "Decoración": Palette,
  "Fotografía y Video": Camera, "Mobiliario Lounge": Sofa, "Transporte": Truck, "Seguridad": ShieldCheck,
  "Producción Local, Artesanal y de Origen": Wheat, "Personal: Hostess, Meseros, Bartenders y Recreacionistas": Users,
};
const PROVIDER_TIPO_COLORS = {
  "Sillas y Mesas": "#B45309", "Sonido e Iluminación": "#7C3AED", "Carpas y Toldos": "#0369A1",
  "Pantallas y Video": "#2563EB", "Catering": "#C2410C", "Decoración": "#DB2777",
  "Fotografía y Video": "#059669", "Mobiliario Lounge": "#9333EA", "Transporte": "#16A34A", "Seguridad": "#DC2626",
  "Producción Local, Artesanal y de Origen": "#65A30D", "Personal: Hostess, Meseros, Bartenders y Recreacionistas": "#0891B2",
};

const slugify = (str) =>
  str?.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/\s+/g, "-")
    .slice(0, 80) || "";

// Las tarjetas de evento son <Link> reales (rastreables, clic-derecho, nueva
// pestaña) pero conservan el modal de detalle en el clic izquierdo normal, en
// vez de navegar a /evento/:slug. Deja pasar sin interceptar los casos donde
// el navegador ya maneja la acción por su cuenta: clic con modificador
// (nueva pestaña/ventana) o cualquier botón que no sea el izquierdo.
const handleCardLinkClick = (e, openModal) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openModal();
};

const isNewEvent = (event) => {
  if (!event.fechaReal) return false;
  const created = event.createdAt ? new Date(event.createdAt) : null;
  if (!created) return false;
  const diffDays = (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays <= 7;
};

// Calcula la próxima fecha de un evento recurrente
const getProximaFecha = (ev) => {
  if (!ev.recurrencia) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  if (ev.recurrencia === "semanal" && ev.diaSemana !== null && ev.diaSemana !== undefined) {
    const next = new Date(today);
    const diff = (ev.diaSemana - today.getDay() + 7) % 7;
    next.setDate(today.getDate() + (diff === 0 ? 7 : diff));
    return next;
  }
  if (ev.recurrencia === "mensual" && ev.diaMes) {
    const next = new Date(today.getFullYear(), today.getMonth(), ev.diaMes);
    if (next <= today) next.setMonth(next.getMonth() + 1);
    return next;
  }
  return null;
};

const paraCalendario = (e) => ({
  recurrencia: e.recurrencia,
  fecha_real: e.fechaReal,
  fecha_fin: e.fechaFin,
  dia_semana: e.diaSemana,
  dia_mes: e.diaMes,
  date: e.date,
});

const DIAS_SEMANA = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const MESES_CORTO = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];

const style = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,300&display=swap');
  @import url('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  :root {
    --gold: #C8860A; --gold-text: #8F5F05; --red: #C0392B; --green: #27AE60;
    --dark: #1a1a1a; --surface: #FFFFFF; --surface2: #F5F3EF;
    --border: rgba(0,0,0,0.08); --text: #1a1a1a; --muted: #888;
    --font-display: 'Bebas Neue', sans-serif; --font-body: 'DM Sans', sans-serif;
  }
  .dark-mode {
    --surface: #1e1e1e; --surface2: #2a2a2a; --dark: #0a0a0a;
    --border: rgba(255,255,255,0.08); --text: #f0f0f0; --muted: #888;
    /* En modo oscuro las superficies que siguen el tema ya son oscuras: el dorado normal
       (#C8860A) da ~5.5:1 de contraste ahí, no hace falta oscurecerlo como en modo claro. */
    --gold-text: var(--gold);
  }
  .dark-mode body, body.dark-mode { background: #141414; color: var(--text); }
  .dark-mode .app { background: #141414; }
  .dark-mode .nav { background: rgba(20,20,20,0.95); }
  .dark-mode .bottom-nav { background: rgba(20,20,20,0.97); }
  .dark-mode .event-card { background: var(--surface); }
  .dark-mode .filters-bar, .dark-mode .tags-bar { background: #1e1e1e; }
  .dark-mode .filter-chip { background: #2a2a2a; }
  .dark-mode .detail-panel { background: #1e1e1e; }
  .dark-mode .auth-modal { background: #1e1e1e; }
  .dark-mode .form-input, .dark-mode .form-select, .dark-mode .form-textarea { background: #2a2a2a; color: var(--text); }
  .dark-mode .admin-event-row { background: #1e1e1e; }
  body { background: #F5F3EF; color: var(--text); font-family: var(--font-body); }
  .app { min-height: 100vh; display: flex; flex-direction: column; }
  .nav {
    position: sticky; top: 0; z-index: 100;
    background: rgba(255,255,255,0.95); backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--border); padding: 0 24px;
    display: flex; align-items: center; justify-content: space-between; height: 60px;
    box-shadow: 0 1px 12px rgba(0,0,0,0.06);
  }
  .nav-logo { font-family: var(--font-display); font-size: 26px; letter-spacing: 1px; color: var(--gold-text); }
  .nav-logo span { color: var(--red); }
  /* Temporadas (src/temporadas.js): decoración liviana por fechas especiales. */
  .nav-logo-season { display: inline-block; margin-left: 6px; vertical-align: -2px; color: var(--season-accent, var(--gold)); }
  .seasonal-ribbon {
    display: flex; align-items: center; justify-content: center; gap: 4px;
    height: 40px; padding: 0 8px 0 14px; background: var(--sr-bg); color: var(--sr-text);
    font-size: 13px; border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .seasonal-ribbon-main {
    flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
    background: none; border: none; color: inherit; font: inherit; cursor: pointer; padding: 6px 4px; border-radius: 6px;
  }
  .seasonal-ribbon-main:hover .seasonal-ribbon-cta { text-decoration: underline; }
  .seasonal-ribbon-main:focus-visible, .seasonal-ribbon-close:focus-visible { outline: 2px solid var(--sr-accent); outline-offset: 2px; }
  .seasonal-ribbon-icon { color: var(--sr-accent); flex-shrink: 0; }
  .seasonal-ribbon-msg { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .seasonal-ribbon-cta { color: var(--sr-accent); font-weight: 700; white-space: nowrap; }
  .seasonal-ribbon-close {
    flex-shrink: 0; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;
    background: none; border: none; color: inherit; opacity: 0.7; cursor: pointer; border-radius: 6px;
  }
  .seasonal-ribbon-close:hover { opacity: 1; background: rgba(255,255,255,0.08); }
  .seasonal-hero-decor { position: absolute; inset: 0; z-index: 0; pointer-events: none;
    /* Velo morado muy suave sobre la mitad derecha de la foto, para dar ambiente de temporada. */
    background: linear-gradient(to right, transparent 45%, color-mix(in srgb, var(--sr-bg) 45%, transparent) 100%); }
  .seasonal-hero-fig { position: absolute; color: var(--sr-accent); opacity: 0.6;
    filter: drop-shadow(0 0 10px color-mix(in srgb, var(--sr-accent) 70%, transparent));
    animation: seasonFloat 6s ease-in-out infinite; }
  @keyframes seasonFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  @media (max-width: 640px) {
    .seasonal-ribbon { font-size: 12px; }
    .nav-logo-season { display: none; }
    .seasonal-hero-fig:not(.fig-movil) { display: none; }
    .seasonal-hero-fig { opacity: 0.38; }
    .seasonal-hero-fig.fig-0 { top: 4% !important; right: 4% !important; }
    .seasonal-hero-fig.fig-0 svg { width: 44px; height: 44px; }
    .seasonal-hero-fig.fig-3 { top: auto !important; bottom: 3%; right: 5% !important; }
    .seasonal-hero-fig.fig-3 svg { width: 34px; height: 34px; }
  }
  @media (prefers-reduced-motion: reduce) { .seasonal-hero-fig { animation: none; } }
  .nav-actions { display: flex; gap: 10px; align-items: center; }
  .lang-compact { display: none; }
  .more-menu-theme { display: none !important; }
  @media (max-width: 400px) { .more-menu-theme { display: flex !important; } }
  .lang-switcher { display: flex; gap: 2px; background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; padding: 3px; margin-right: 12px; }
  .lang-btn { padding: 6px 10px; border-radius: 6px; border: none; background: transparent; color: var(--text); font-size: 14px; font-weight: 700; letter-spacing: 0.3px; cursor: pointer; font-family: var(--font-body); transition: all 0.15s ease; }
  .lang-btn:hover:not(.active) { color: var(--gold-text); }
  .lang-btn.active { background: var(--gold); color: white; }
  .nav-links { display: none; }
  @media (max-width: 767px) { .desktop-only { display: none !important; } }
  @media (min-width: 768px) {
    .nav-links { display: flex; gap: 4px; margin-left: 18px; flex: 1; }
    .nav-link { background: none; border: none; cursor: pointer; font-family: var(--font-body); font-size: 13px; font-weight: 600; color: var(--muted); padding: 8px 12px; border-radius: 8px; transition: all 0.2s; }
    .nav-link:hover { color: var(--gold-text); background: var(--surface2); }
    .nav-link.active { color: var(--gold-text); }
    .bottom-nav { display: none; }
  }
  @media (max-width: 640px) {
    .nav { padding: 0 14px; }
    .nav-logo { font-size: 20px; }
    .nav-actions { gap: 6px; }
    .nav-actions .btn-ghost { padding: 8px 10px; }
    .nav-actions .btn-primary { padding: 8px 12px; white-space: nowrap; }
    .lang-btn { padding: 5px 7px; font-size: 12px; }
    /* En celular la fila del menú superior se salía de la pantalla (~600px de
       ancho en un teléfono de 375px): eso desplazaba la página de lado y dejaba
       el menú "Más" fuera de la vista. Idioma pasa a un selector compacto y
       entrar/registrarse quedan en Más → Perfil. */
    .lang-switcher { display: none; }
    .lang-compact { display: inline-flex; }
    .nav-auth-btn { display: none; }
    .nav { padding: 0 12px; }
    .nav-logo { font-size: 18px; }
    .nav-actions { gap: 5px; }
    .nav-actions .btn-primary { padding: 8px 9px; font-size: 12px; }
    .nav-actions .mv-bell, .nav-actions .mv-theme { padding: 7px 8px !important; }
  }
  @media (max-width: 400px) {
    /* En los teléfonos más angostos el modo oscuro pasa al menú Más. */
    .nav-actions .mv-theme { display: none !important; }
  }
  .btn-ghost {
    background: none; border: 1px solid var(--border); color: var(--text);
    padding: 8px 16px; border-radius: 8px; cursor: pointer;
    font-family: var(--font-body); font-size: 13px; transition: all 0.2s;
  }
  .btn-ghost:hover { border-color: var(--gold); color: var(--gold-text); }
  .btn-primary {
    background: var(--gold); color: white; border: none;
    padding: 8px 18px; border-radius: 8px; cursor: pointer;
    font-family: var(--font-body); font-size: 13px; font-weight: 700; transition: all 0.2s;
  }
  .btn-primary:hover { background: #a06d08; transform: translateY(-1px); }
  .auth-overlay {
    position: fixed; inset: 0; z-index: 300;
    background: rgba(0,0,0,0.5); backdrop-filter: blur(12px);
    display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s;
  }
  .auth-panel {
    background: white; border: 1px solid var(--border);
    border-radius: 24px; width: 100%; max-width: 420px; padding: 40px;
    animation: scaleIn 0.3s cubic-bezier(0.34,1.56,0.64,1);
    box-shadow: 0 20px 60px rgba(0,0,0,0.15);
  }
  .auth-logo { font-family: var(--font-display); font-size: 22px; color: #8F5F05; margin-bottom: 8px; }
  .auth-logo span { color: var(--red); }
  .auth-title { font-family: var(--font-display); font-size: 32px; margin-bottom: 4px; color: var(--text); }
  .auth-sub { color: var(--muted); font-size: 14px; margin-bottom: 28px; }
  .auth-tabs { display: flex; background: var(--surface2); border-radius: 10px; padding: 4px; margin-bottom: 24px; }
  .auth-tab {
    flex: 1; padding: 8px; border-radius: 8px; border: none;
    background: none; color: var(--muted); font-family: var(--font-body);
    font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s;
  }
  .auth-tab.active { background: var(--gold); color: white; }
  .auth-form { display: flex; flex-direction: column; gap: 14px; }
  .auth-input {
    background: var(--surface2); border: 1px solid var(--border);
    color: var(--text); padding: 14px 16px; border-radius: 12px;
    font-family: var(--font-body); font-size: 15px; outline: none;
    transition: border-color 0.2s; width: 100%;
  }
  .auth-input:focus { border-color: var(--gold); }
  .auth-input::placeholder { color: var(--muted); }
  .auth-btn {
    background: var(--gold); color: white; border: none;
    padding: 15px; border-radius: 12px; font-weight: 700; font-size: 15px;
    cursor: pointer; font-family: var(--font-body); transition: all 0.2s; margin-top: 4px;
  }
  .auth-btn:hover { background: #a06d08; }
  .auth-btn:disabled { opacity: 0.6; cursor: not-allowed; }
  .auth-error { background: rgba(192,57,43,0.08); border: 1px solid rgba(192,57,43,0.2); color: var(--red); padding: 10px 14px; border-radius: 10px; font-size: 13px; }
  .auth-success { background: rgba(39,174,96,0.08); border: 1px solid rgba(39,174,96,0.2); color: var(--green); padding: 10px 14px; border-radius: 10px; font-size: 13px; }
  .auth-close {
    position: absolute; top: 16px; right: 16px;
    background: var(--surface2); border: none; color: var(--text);
    width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 16px;
  }

  .hero {
    position: relative; overflow: hidden; min-height: 560px;
    display: flex; align-items: center;
  }
  .hero-bg {
    position: absolute; inset: 0;
    background-image: url('https://pub-c5ba255ea192436da56e91e3ef3ecfa5.r2.dev/hero-medellin-vibra-bg.jpg');
    background-color: #1a2a3a;
    background-size: cover; background-position: center;
  }
  .hero-bg::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(to right, rgba(0,0,0,0.75) 40%, rgba(0,0,0,0.3) 100%);
  }
  .hero-content { position: relative; z-index: 1; padding: 80px 24px 60px; max-width: 640px; min-width: 0; box-sizing: border-box; }
  .hero-tag {
    display: inline-flex; align-items: center; gap: 6px;
    background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.3);
    color: white; padding: 4px 12px; border-radius: 100px;
    font-size: 12px; font-weight: 500; letter-spacing: 0.5px; margin-bottom: 20px;
    backdrop-filter: blur(8px);
    max-width: 100%; box-sizing: border-box;
  }
  .hero-tag::before { content: '●'; font-size: 8px; color: #F5A623; animation: pulse 2s infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
  .hero-title { font-family: var(--font-display); font-size: clamp(52px, 8vw, 88px); line-height: 0.95; color: white; margin-bottom: 16px; }
  .hero-title .accent { color: #F5A623; }
  .hero-title .accent-red { color: #ff6b6b; }
  .hero-sub { color: rgba(255,255,255,0.8); font-size: 16px; line-height: 1.6; margin-bottom: 32px; max-width: 480px; }
  .search-bar {
    display: flex; background: white; border: 1px solid rgba(255,255,255,0.3);
    border-radius: 12px; overflow: hidden; max-width: 560px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.2);
  }
  .search-bar input { flex: 1; background: none; border: none; color: var(--text); padding: 14px 18px; font-family: var(--font-body); font-size: 15px; outline: none; }
  .search-bar input::placeholder { color: var(--muted); }
  .search-bar button { background: var(--gold); color: white; border: none; padding: 14px 24px; cursor: pointer; font-weight: 700; font-family: var(--font-body); font-size: 14px; }
  .cat-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
  @media (max-width: 480px) { .cat-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .cat-grid .filter-chip { font-size: 11px !important; padding: 10px 2px !important; } }
  .stats { display: flex; gap: 32px; margin-top: 40px; }
  @media (max-width: 480px) { .stats { gap: 10px; justify-content: space-between; } .stat-num { font-size: 26px; } .stat-label { font-size: 11px; } }
  .stat-num { font-family: var(--font-display); font-size: 32px; color: #F5A623; }
  .stat-label { font-size: 12px; color: rgba(255,255,255,0.6); }

  .about-section {
    background: white; padding: 48px 24px;
    border-bottom: 1px solid var(--border);
  }
  .about-inner { max-width: 800px; margin: 0 auto; text-align: center; }
  .about-tag {
    display: inline-block; background: rgba(200,134,10,0.1); color: #8F5F05;
    border: 1px solid rgba(200,134,10,0.2); padding: 4px 14px; border-radius: 100px;
    font-size: 12px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 16px;
  }
  .about-title { font-family: var(--font-display); font-size: 36px; color: var(--text); margin-bottom: 16px; letter-spacing: 0.5px; }
  .about-text { font-size: 17px; line-height: 1.8; color: #555; max-width: 640px; margin: 0 auto; text-align: left; }

  .filters-bar { padding: 20px 24px; display: flex; gap: 8px; overflow-x: auto; border-bottom: 1px solid var(--border); background: white; }
  .filters-bar::-webkit-scrollbar { display: none; }
  .filter-chip { flex-shrink: 0; padding: 8px 16px; border-radius: 100px; background: var(--surface2); border: 1px solid var(--border); color: var(--muted); font-size: 13px; font-weight: 700; cursor: pointer; transition: all 0.2s; white-space: nowrap; }
  .filter-chip.active { background: var(--gold); color: white; border-color: var(--gold); font-weight: 700; }
  .filter-chip:hover:not(.active) { border-color: var(--gold); color: var(--gold-text); }
  .filter-chip-hoy { background: var(--gold); color: white !important; border-color: var(--gold) !important; font-weight: 700; padding: 10px 22px; font-size: 14px; box-shadow: 0 2px 8px rgba(200, 134, 10, 0.3); position: relative; }
  .filter-chip-hoy::before { content: "●"; display: inline-block; margin-right: 6px; color: white; animation: pulse-hoy 2s ease-in-out infinite; }
  .filter-chip-hoy.active { background: #a06f08; box-shadow: 0 4px 12px rgba(200, 134, 10, 0.5); }
  .filter-chip-hoy:hover:not(.active) { background: #b47709; color: white !important; }
  @keyframes pulse-hoy { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
  .filter-chip-semana { background: #4F46E5; color: white !important; border-color: #4F46E5 !important; font-weight: 700; padding: 10px 22px; font-size: 14px; box-shadow: 0 2px 8px rgba(79,70,229,0.3); }
  .filter-chip-semana::before { content: "◈"; display: inline-block; margin-right: 6px; color: white; }
  .filter-chip-semana:hover:not(.active) { background: #4338CA; color: white !important; }
  .filter-chip-finde { background: #059669; color: white !important; border-color: #059669 !important; font-weight: 700; padding: 10px 22px; font-size: 14px; box-shadow: 0 2px 8px rgba(5,150,105,0.3); }
  .filter-chip-finde::before { content: "✦"; display: inline-block; margin-right: 6px; color: white; }
  .filter-chip-finde:hover:not(.active) { background: #047857; color: white !important; }
  /* Chips de intención: deliberadamente más chicos y menos saturados que
     .filter-chip (categoría) — fondo con tinte de color en vez de relleno
     sólido, para que se lean como un filtro secundario, no del mismo peso. */
  .intention-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; padding: 0 24px 12px; background: white; }
  .dark-mode .intention-grid { background: #1e1e1e; }
  .intention-chip { border-style: solid; border-width: 1px; padding: 5px 10px; border-radius: 100px; font-size: 11px; font-weight: 700; cursor: pointer; transition: filter 0.15s; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: var(--font-body); }
  .intention-chip:hover { filter: brightness(0.93); }
  .zona-group-wrap { padding: 12px 24px 0; background: white; }
  .zona-group-title { margin-bottom: 8px; }
  .zona-filter-group { display: flex; gap: 8px; flex-shrink: 0; padding: 6px; border: 1px solid var(--gold); border-radius: 100px; background: rgba(200,134,10,0.1); }
  .dark-mode .zona-group-wrap { background: #1e1e1e; }
  .dark-mode .zona-filter-group { background: rgba(200,134,10,0.15); }
  .main { flex: 1; padding: 32px 24px; max-width: 1200px; margin: 0 auto; width: 100%; }
  .section-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; scroll-margin-top: 76px; }
  .section-title { font-family: var(--font-display); font-size: 28px; letter-spacing: 0.5px; color: var(--text); }
  .section-title span { color: var(--gold-text); }
  .section-link { color: var(--gold-text); font-size: 13px; cursor: pointer; text-decoration: underline; }
  .featured-card { position: relative; border-radius: 20px; overflow: hidden; height: 340px; cursor: pointer; margin-bottom: 40px; transition: transform 0.3s; box-shadow: 0 8px 32px rgba(0,0,0,0.12); }
  .featured-card:hover { transform: scale(1.005); }
  .featured-bg { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 160px; opacity: 0.2; }
  .featured-overlay { position: absolute; inset: 0; background: linear-gradient(to right, rgba(0,0,0,0.85) 50%, transparent 100%); }
  .featured-content { position: absolute; inset: 0; padding: 40px; display: flex; flex-direction: column; justify-content: flex-end; }
  .featured-badge { display: inline-block; background: var(--red); color: white; padding: 4px 12px; border-radius: 100px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 12px; align-self: flex-start; }
  .featured-title { font-family: var(--font-display); font-size: 42px; line-height: 1; margin-bottom: 8px; color: white; }
  .featured-meta { color: rgba(255,255,255,0.6); font-size: 14px; margin-bottom: 20px; }
  .featured-actions { display: flex; gap: 12px; align-items: center; }
  .featured-price { background: var(--gold); color: white; padding: 10px 22px; border-radius: 10px; font-weight: 700; font-size: 15px; cursor: pointer; border: none; font-family: var(--font-body); transition: all 0.2s; }
  .featured-price:hover { background: #a06d08; transform: translateY(-1px); }
  .featured-save { background: rgba(255,255,255,0.15); color: white; border: 1px solid rgba(255,255,255,0.3); padding: 10px 18px; border-radius: 10px; cursor: pointer; font-family: var(--font-body); font-size: 14px; backdrop-filter: blur(8px); transition: all 0.2s; }
  .featured-save:hover { background: rgba(255,255,255,0.25); }
  .events-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; margin-bottom: 48px; }
  .event-card { background: white; border: 1px solid var(--border); border-radius: 16px; overflow: hidden; cursor: pointer; transition: all 0.25s; position: relative; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
  .event-card:hover { transform: translateY(-4px); border-color: rgba(200,134,10,0.3); box-shadow: 0 12px 40px rgba(0,0,0,0.12); }
  .event-card-img { aspect-ratio: 16/9; width: 100%; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; font-size: 72px; }
  .event-card-cat { position: absolute; top: 12px; left: 12px; background: rgba(0,0,0,0.6); backdrop-filter: blur(8px); padding: 4px 10px; border-radius: 100px; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase; color: white; }
  .event-card-body { padding: 16px; }
  .event-card-title { font-weight: 600; font-size: 15px; margin-bottom: 8px; line-height: 1.3; color: var(--text); }
  .event-card-info { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; }
  .event-card-info-row { display: flex; align-items: flex-start; gap: 6px; font-size: 13px; color: var(--muted); text-align: left; }
  .event-card-organizer { display: block; font-size: 12px; color: var(--muted); text-decoration: none; margin-bottom: 10px; }
  .event-card-organizer:hover { color: var(--gold-text); text-decoration: underline; }
  .event-card-footer { display: flex; justify-content: space-between; align-items: center; }
  .event-card-price { font-weight: 700; font-size: 15px; color: var(--gold-text); }
  .event-card-price.free { color: var(--green); }
  .btn-reserve { background: var(--surface2); border: 1px solid var(--border); color: var(--text); padding: 7px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; font-family: var(--font-body); transition: all 0.2s; }
  .btn-reserve:hover { background: var(--gold); color: white; border-color: var(--gold); }
  .detail-overlay { position: fixed; inset: 0; z-index: 2000; background: rgba(0,0,0,0.5); backdrop-filter: blur(8px); display: flex; align-items: flex-end; justify-content: center; animation: fadeIn 0.2s; }
  @keyframes fadeIn { from{opacity:0} to{opacity:1} }
  .detail-panel { background: white; border-radius: 24px 24px 0 0; width: 100%; max-width: 700px; max-height: 92vh; overflow-y: auto; animation: slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1); }
  @keyframes slideUp { from{transform:translateY(100%)} to{transform:translateY(0)} }
  .detail-header { height: 220px; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; font-size: 100px; }
  .detail-header-overlay { position: absolute; inset: 0; background: linear-gradient(to bottom, transparent 30%, white 100%); }
  .detail-close { position: absolute; top: 16px; right: 16px; background: rgba(255,255,255,0.9); border: none; color: var(--text); width: 36px; height: 36px; border-radius: 50%; cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
  .detail-body { padding: 0 24px 40px; }
  .detail-badge { display: inline-block; padding: 4px 12px; border-radius: 100px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
  .detail-title { font-family: var(--font-display); font-size: 36px; line-height: 1; margin-bottom: 16px; color: var(--text); }
  .detail-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
  .detail-info-item { background: var(--surface2); border-radius: 12px; padding: 14px; border: 1px solid var(--border); }
  .detail-info-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
  .detail-info-value { font-weight: 600; font-size: 14px; color: var(--text); }
  .detail-desc { color: #555; font-size: 15px; line-height: 1.7; margin-bottom: 28px; text-align: left; }
  .detail-map { height: 140px; border-radius: 14px; overflow: hidden; margin-bottom: 16px; background: var(--surface2); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 13px; gap: 8px; transition: all 0.2s; }
  .detail-map:hover { border-color: var(--gold); color: var(--gold-text); background: rgba(200,134,10,0.05); }
  .detail-actions { display: flex; gap: 12px; }
  .btn-buy { flex: 1; background: var(--gold); color: white; border: none; padding: 16px; border-radius: 12px; font-weight: 700; font-size: 16px; cursor: pointer; font-family: var(--font-body); transition: all 0.2s; }
  .btn-buy:hover { background: #a06d08; transform: translateY(-1px); }
  .btn-share { background: var(--surface2); color: var(--text); border: 1px solid var(--border); padding: 16px 20px; border-radius: 12px; cursor: pointer; font-size: 18px; transition: all 0.2s; }
  .btn-share:hover { border-color: var(--gold); }
  .create-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.5); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s; }
  .create-panel { background: white; border-radius: 20px; width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; padding: 32px; animation: scaleIn 0.3s cubic-bezier(0.34,1.56,0.64,1); box-shadow: 0 20px 60px rgba(0,0,0,0.15); }
  @keyframes scaleIn { from{transform:scale(0.9);opacity:0} to{transform:scale(1);opacity:1} }
  .create-title { font-family: var(--font-display); font-size: 30px; margin-bottom: 24px; color: var(--text); }
  .create-title span { color: #8F5F05; }
  .form-group { margin-bottom: 18px; }
  .form-label { font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; display: block; }
  .form-input, .form-select, .form-textarea { width: 100%; background: var(--surface2); border: 1px solid var(--border); color: var(--text); padding: 12px 14px; border-radius: 10px; font-family: var(--font-body); font-size: 14px; outline: none; transition: border-color 0.2s; }
  .form-input:focus, .form-select:focus, .form-textarea:focus { border-color: var(--gold); }
  .form-input::placeholder, .form-textarea::placeholder { color: var(--muted); }
  .form-select option { background: white; }
  .form-textarea { resize: vertical; min-height: 100px; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .form-actions { display: flex; gap: 12px; margin-top: 8px; }
  .btn-cancel { flex: 0; padding: 14px 20px; border-radius: 10px; background: none; border: 1px solid var(--border); color: var(--muted); cursor: pointer; font-family: var(--font-body); font-size: 14px; transition: all 0.2s; }
  .btn-cancel:hover { color: var(--text); border-color: var(--text); }
  .btn-submit { flex: 1; padding: 14px; border-radius: 10px; background: var(--gold); color: white; border: none; font-weight: 700; font-size: 15px; cursor: pointer; font-family: var(--font-body); transition: all 0.2s; }
  .btn-submit:hover { background: #a06d08; }
  .bottom-nav { position: sticky; bottom: 0; z-index: 200; background: rgba(255,255,255,0.97); backdrop-filter: blur(16px); border-top: 1px solid var(--border); display: flex; justify-content: space-around; padding: 10px 0 16px; box-shadow: 0 -4px 20px rgba(0,0,0,0.06); overflow-x: auto; }
  .bottom-nav-item { display: flex; flex-direction: column; align-items: center; gap: 4px; color: var(--muted); font-size: 11px; cursor: pointer; padding: 4px 10px; transition: color 0.2s; background: none; border: none; font-family: var(--font-body); flex-shrink: 0; white-space: nowrap; }
  .bottom-nav-item.active { color: var(--gold-text); }
  .bottom-nav-item span:first-child { font-size: 20px; display: flex; align-items: center; justify-content: center; position: relative; }
  .more-menu-overlay { position: fixed; inset: 0; z-index: 10000; background: rgba(0,0,0,0.5); backdrop-filter: blur(8px); display: flex; align-items: flex-end; justify-content: center; animation: fadeIn 0.2s; }
  .more-menu-panel { background: var(--surface); border-radius: 20px 20px 0 0; width: 100%; max-width: 480px; padding: 20px 16px calc(20px + env(safe-area-inset-bottom, 0px)); animation: slideUp 0.25s cubic-bezier(0.34,1.56,0.64,1); box-shadow: 0 -8px 40px rgba(0,0,0,0.2); }
  .more-menu-handle { width: 36px; height: 4px; border-radius: 100px; background: var(--border); margin: 0 auto 16px; }
  .more-menu-item { display: flex; align-items: center; gap: 14px; width: 100%; background: none; border: none; padding: 14px 10px; border-radius: 12px; cursor: pointer; font-family: var(--font-body); font-size: 15px; font-weight: 600; color: var(--text); transition: background 0.15s; text-align: left; }
  .more-menu-item:hover { background: var(--surface2); }
  .more-menu-item svg { color: var(--gold-text); flex-shrink: 0; }
  @media (min-width: 768px) { .bottom-nav { display: none; } }
  .map-container { position: relative; flex: 1; min-height: 0; }
  .map-wrap { height: 100%; width: 100%; }
  .map-popup { font-family: var(--font-body); min-width: 200px; }
  .map-popup-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; color: var(--text); }
  .map-popup-meta { font-size: 12px; color: var(--muted); margin-bottom: 8px; }
  .map-popup-price { font-weight: 700; font-size: 13px; color: #8F5F05; margin-bottom: 8px; }
  .map-popup-btn { background: var(--gold); color: white; border: none; padding: 7px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: var(--font-body); width: 100%; }
  .map-loading { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); background: white; border: 1px solid var(--border); border-radius: 100px; padding: 6px 16px; font-size: 12px; font-weight: 600; color: var(--muted); z-index: 1000; box-shadow: 0 2px 12px rgba(0,0,0,0.1); display: flex; align-items: center; gap: 6px; }
  .map-filters { position: absolute; top: 12px; right: 12px; z-index: 1000; display: flex; flex-direction: column; gap: 6px; }
  .map-filter-btn { background: white; border: 1px solid var(--border); border-radius: 8px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; font-family: var(--font-body); box-shadow: 0 2px 8px rgba(0,0,0,0.08); transition: all 0.2s; color: var(--text); }
  .map-filter-btn:hover { border-color: var(--gold); color: #8F5F05; }
  .leaflet-popup-content-wrapper { border-radius: 14px !important; box-shadow: 0 8px 32px rgba(0,0,0,0.15) !important; border: 1px solid var(--border) !important; }
  .leaflet-popup-tip { display: none !important; }
  .toast { position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); background: var(--green); color: white; padding: 12px 24px; border-radius: 100px; font-weight: 700; font-size: 14px; z-index: 300; animation: toastIn 0.3s cubic-bezier(0.34,1.56,0.64,1); box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
  @keyframes toastIn { from{transform:translateX(-50%) translateY(20px);opacity:0} to{transform:translateX(-50%) translateY(0);opacity:1} }
  .user-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--gold); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; cursor: pointer; border: 2px solid rgba(200,134,10,0.3); }
  .tags-bar { padding: 10px 24px; display: flex; gap: 8px; overflow-x: auto; background: white; border-bottom: 1px solid var(--border); }
  .tags-bar::-webkit-scrollbar { display: none; }
  .tag-chip { flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px; padding: 6px 14px; border-radius: 100px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; border: 1px solid transparent; white-space: nowrap; }
  .tag-chip:hover { transform: translateY(-1px); }
  .admin-tag-picker { position: absolute; bottom: calc(100% + 8px); right: 0; background: white; border: 1px solid var(--border); border-radius: 14px; padding: 10px; box-shadow: 0 8px 32px rgba(0,0,0,0.12); z-index: 50; min-width: 180px; }
  .admin-tag-option { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; transition: background 0.15s; }
  .admin-tag-option:hover { background: var(--surface2); }
  .admin-panel { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  .admin-section-title { font-family: var(--font-display); font-size: 22px; color: var(--text); padding: 8px 0 4px; }
  .admin-event-row { background: white; border: 1px solid var(--border); border-radius: 14px; padding: 14px 16px; display: flex; gap: 12px; align-items: flex-start; }
  .admin-event-row-img { width: 56px; height: 56px; border-radius: 10px; background: var(--surface2); background-size: cover; background-position: center; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 24px; }
  .admin-event-row-info { flex: 1; min-width: 0; }
  .admin-event-row-title { font-weight: 700; font-size: 14px; color: var(--text); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .admin-event-row-meta { font-size: 12px; color: var(--muted); margin-bottom: 8px; }
  .admin-event-row-actions { display: flex; gap: 6px; flex-wrap: wrap; }
  .admin-btn-approve { background: #059669; color: white; border: none; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: var(--font-body); }
  .admin-btn-reject { background: var(--red); color: white; border: none; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: var(--font-body); }
  .admin-btn-delete { background: var(--surface2); color: var(--muted); border: 1px solid var(--border); padding: 6px 10px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: var(--font-body); }
  .admin-badge { background: var(--red); color: white; border-radius: 100px; font-size: 10px; font-weight: 700; padding: 1px 6px; margin-left: 4px; }
`;

const ADMINS = ["luchofer2001@gmail.com"];

const clicksLabel = (n) => `${n} ${n === 1 ? "clic" : "clics"}`;

const rateLimiter = {};
const checkRateLimit = (key, maxAttempts = 3, windowMs = 60000) => {
  const now = Date.now();
  if (!rateLimiter[key]) rateLimiter[key] = [];
  rateLimiter[key] = rateLimiter[key].filter(t => now - t < windowMs);
  if (rateLimiter[key].length >= maxAttempts) return false;
  rateLimiter[key].push(now);
  return true;
};
const sanitize = (str) => {
  if (!str) return "";
  return str.replace(/[<>]/g, "").replace(/javascript:/gi, "").replace(/on\w+=/gi, "").trim();
};
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidUrl = (url) => !url || url.startsWith("http://") || url.startsWith("https://");

const addToCalendar = (ev) => {
  const fechaReal = ev.fechaReal || ev.fecha_real;
  const fechaFin = ev.fechaFin || ev.fecha_fin;
  if (!fechaReal) return;
  const start = fechaReal.replace(/-/g, "");
  const end = fechaFin ? fechaFin.replace(/-/g, "") : start;
  const title = encodeURIComponent(ev.title || "");
  const place = encodeURIComponent(ev.place || "");
  const desc = encodeURIComponent(
    `${ev.desc || ev.description || ""}\n\n🎫 ${ev.price || ""}\n📍 ${ev.place || ""}\n\n👉 Ver en Medellín Vibra: https://www.medellinvibra.co/evento/${slugify(ev.title)}-${ev.id}`
  );
  const url = `https://calendar.google.com/calendar/event?action=TEMPLATE&text=${title}&dates=${start}/${end}&location=${place}&details=${desc}`;
  window.open(url, "_blank");
};

const CATS = ["Todos","Música","Arte","Comedia","Tech","Gastronomía","Baile","Deportes","Teatro","Bienestar","Académicos"];

// Rutas que tienen su propia página (con su propio title/canonical/meta-description),
// distinta del home/zona que maneja este componente. Sin este chequeo, el efecto de
// App de más abajo corre en cada navegación —sin importar qué ruta esté activa— y
// pisa el title/canonical que esas páginas ya fijaron, dejando siempre el del home.
const STANDALONE_BASE_PATHS = ["/evento/", "/organizador/", "/categoria/", "/barrio/", "/ciudad/", "/gratis", "/para-organizadores", "/proveedores", "/nosotros", "/preguntas-frecuentes", "/hoy", "/esta-semana", "/finde", "/admin/aprobacion-evento"];
const isStandaloneBasePath = (basePath) =>
  STANDALONE_BASE_PATHS.some((p) => (p.endsWith("/") ? basePath.startsWith(p) : basePath === p));

// "antes|después" → línea normal + línea con acento rojo (heroTitle de zona)
const splitAccentLine = (str) => {
  const [before, after] = (str || "").split("|");
  return (<>{before}<br /><span className="accent-red">{after}</span></>);
};

// "antes|después" → texto normal + texto en negrita dorada (heroSubtitle de zona)
const splitBoldTagline = (str) => {
  const [before, after] = (str || "").split("|");
  return (<>{before} <strong style={{ color: "#F5A623" }}>{after}</strong></>);
};

// Páginas de zona indexables: pre-filtran el listado por zona sin bloquear el chip de zona.
// `zona` es el valor real de la columna en Supabase (join contra events.zona) — nunca se traduce.
const getZonaPages = (t) => ({
  "/medellin": {
    zona: "Medellín",
    title: t.zonaMedellinTitle,
    description: t.zonaMedellinDescription,
    heroTitle: splitAccentLine(t.zonaMedellinHeroTitle),
    heroSubtitle: splitBoldTagline(t.zonaMedellinHeroSubtitle),
    heading: t.zonaMedellinHeading,
    intro: t.zonaMedellinIntro,
  },
  "/area-metropolitana": {
    zona: "Área Metropolitana",
    title: t.zonaAreaMetropolitanaTitle,
    description: t.zonaAreaMetropolitanaDescription,
    heroTitle: splitAccentLine(t.zonaAreaMetropolitanaHeroTitle),
    heroSubtitle: splitBoldTagline(t.zonaAreaMetropolitanaHeroSubtitle),
    heading: t.zonaAreaMetropolitanaHeading,
    intro: t.zonaAreaMetropolitanaIntro,
  },
  "/oriente-cercano": {
    zona: "Oriente Cercano",
    title: t.zonaOrienteCercanoTitle,
    description: t.zonaOrienteCercanoDescription,
    heroTitle: splitAccentLine(t.zonaOrienteCercanoHeroTitle),
    heroSubtitle: splitBoldTagline(t.zonaOrienteCercanoHeroSubtitle),
    heading: t.zonaOrienteCercanoHeading,
    intro: t.zonaOrienteCercanoIntro,
  },
});

const GEO_BOUNDS = { latMin: 5.90, latMax: 6.50, lngMin: -75.80, lngMax: -75.10 };
const inRegion = (lat, lng) =>
  lat >= GEO_BOUNDS.latMin && lat <= GEO_BOUNDS.latMax &&
  lng >= GEO_BOUNDS.lngMin && lng <= GEO_BOUNDS.lngMax;

const normPlace = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const VENUES_CONOCIDOS = [
  { match: "teatro metropolitano", lat: 6.2430, lng: -75.5775 },
  { match: "plaza mayor", lat: 6.2410, lng: -75.5759 },
  { match: "pablo tobon", lat: 6.2476, lng: -75.5594 },
  { match: "mamm", lat: 6.2238, lng: -75.5738 },
  { match: "museo de arte moderno", lat: 6.2238, lng: -75.5738 },
  { match: "el tesoro", lat: 6.1973, lng: -75.5582 },
  { match: "claustro comfama", lat: 6.2459, lng: -75.5640 },
  { match: "teatro comfama", lat: 6.2459, lng: -75.5640 },
  { match: "patio teatro", lat: 6.2459, lng: -75.5640 },
  { match: "teatro ateneo", lat: 6.2445, lng: -75.5634 },
  { match: "teatro panamericana", lat: 6.1980, lng: -75.5737 },
  { match: "teatro lido", lat: 6.2524, lng: -75.5645 },
  { match: "coliseo de combate", lat: 6.2550, lng: -75.5887 },
  { match: "alfonso galvis", lat: 6.2577, lng: -75.5876 },
  { match: "atanasio girardot", lat: 6.2568, lng: -75.5902 },
  { match: "jardin botanico", lat: 6.2694, lng: -75.5648 },
  { match: "parque explora", lat: 6.2706, lng: -75.5650 },
  { match: "biblioteca espana", lat: 6.2947, lng: -75.5441 },
  { match: "jose luis arroyave", lat: 6.2545, lng: -75.6134 },
  { match: "chamorro city hall", lat: 6.2047, lng: -75.5971 },
  { match: "city hall el rodeo", lat: 6.2047, lng: -75.5971 },
  { match: "eafit", lat: 6.1996, lng: -75.5792 },
  { match: "universidad ces", lat: 6.2080, lng: -75.5524 },
  { match: "upb", lat: 6.2421, lng: -75.5895 },
  { match: "pontificia bolivariana", lat: 6.2421, lng: -75.5895 },
  { match: "universidad de medellin", lat: 6.2312, lng: -75.6109 },
  { match: "coltejer", lat: 6.2501, lng: -75.5661 },
  { match: "trilogia bar", lat: 6.2256, lng: -75.5724 },
  { match: "polideportivo sur", lat: 6.1630, lng: -75.6003 },
  { match: "polideportivo de envigado", lat: 6.1630, lng: -75.6003 },
  { match: "media luna", lat: 6.0729, lng: -75.4971 },
  { match: "llanogrande", lat: 6.1153, lng: -75.4170 },
  { match: "el retiro", lat: 6.0573, lng: -75.5027 },
  { match: "carmen de viboral", lat: 6.0832, lng: -75.3354 },
  { match: "marinilla", lat: 6.1737, lng: -75.3346 },
  { match: "rionegro", lat: 6.1536, lng: -75.3736 },
  { match: "guarne", lat: 6.2772, lng: -75.4428 },
  { match: "la ceja", lat: 6.0303, lng: -75.4314 },
  { match: "sabaneta", lat: 6.1515, lng: -75.6154 },
  { match: "envigado", lat: 6.1700, lng: -75.5874 },
  { match: "itagui", lat: 6.1723, lng: -75.6094 },
  { match: "la estrella", lat: 6.1578, lng: -75.6431 },
  { match: "caldas", lat: 6.0911, lng: -75.6353 },
  { match: "bello", lat: 6.3367, lng: -75.5558 },
  { match: "copacabana", lat: 6.3467, lng: -75.5092 },
  { match: "girardota", lat: 6.3786, lng: -75.4453 },
  { match: "barbosa", lat: 6.4389, lng: -75.3314 },
];

const matchVenueConocido = (place) => {
  const placeNorm = normPlace(place);
  return VENUES_CONOCIDOS.find(v => new RegExp(`\\b${v.match}\\b`).test(placeNorm)) || null;
};

export default function App() {
  const location = useLocation();
  const lang = getLangFromPath(location.pathname);
  // Temporada activa (Halloween, Navidad...) según la fecha de Colombia. Ver src/temporadas.js.
  const temporada = useMemo(() => getTemporadaActiva(), []);
  const IconoTemporada = temporada ? ICONOS_TEMPORADA[temporada.iconos[0]] : null;
  // Rediseño 2027: dormido en producción hasta las 00:00 del 1-ene-2027 (Bogotá). Ver src/rediseno2027.js.
  const rediseno2027 = useMemo(() => esRediseno2027(), []);
  const langPrefix = getLangPrefix(lang);
  const basePath = lang === "es" ? location.pathname : (location.pathname.slice(langPrefix.length) || "/");
  const t = translations[lang];
  const zonaPageConfig = getZonaPages(t)[basePath];
  const activeZona = zonaPageConfig?.zona || "Todas";
  const [activeFilter, setActiveFilter] = useState("Todos");
  const [activeDateFilter, setActiveDateFilter] = useState("Todos");
  const [fechaElegida, setFechaElegida] = useState(null);
  const [activeTagFilter, setActiveTagFilter] = useState(null);
  const [activeIntenciones, setActiveIntenciones] = useState([]);
  const [adminTagPicker, setAdminTagPicker] = useState(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("mv-dark") === "1");
  const [pendingEvents, setPendingEvents] = useState([]);
  const [adminSection, setAdminSection] = useState("pending");
  const [adminStats, setAdminStats] = useState(null);
  const [topEventsShown, setTopEventsShown] = useState(20);
  const [topEventsLoadingMore, setTopEventsLoadingMore] = useState(false);
  const [eventClickSearch, setEventClickSearch] = useState("");
  const [eventClickSearchResults, setEventClickSearchResults] = useState(null);
  const [eventClickSearchLoading, setEventClickSearchLoading] = useState(false);
  const eventClickSearchTimeout = useRef(null);
  const [featuredProveedor, setFeaturedProveedor] = useState(null);
  const [favoritesCounts, setFavoritesCounts] = useState({});
  const [orgClicksRange, setOrgClicksRange] = useState("30d");
  const [orgClicksData, setOrgClicksData] = useState(null);
  const [orgClicksLoading, setOrgClicksLoading] = useState(false);
  const [subEmail, setSubEmail] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [showStickyFooter, setShowStickyFooter] = useState(false);
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [showPushSheet, setShowPushSheet] = useState(false);
  const [subNombre, setSubNombre] = useState("");
  const [subLoading, setSubLoading] = useState(false);
  const [subDone, setSubDone] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [geoCache, setGeoCache] = useState({});
  const [hourTick, setHourTick] = useState(0);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoProgress, setGeoProgress] = useState({ done: 0, total: 0 });
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [markerCount, setMarkerCount] = useState(0);
  const [cercaDeMi, setCercaDeMi] = useState(false);
  const [miUbicacion, setMiUbicacion] = useState(null);
  const [radioKm, setRadioKm] = useState(20);
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  const leafletRef = useRef(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [saved, setSaved] = useState([]);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  // El selector de idioma navega a la URL con prefijo correspondiente (Fase 1: home + 3 zonas).
  // Fuera de esas rutas (páginas todavía sin versión por idioma) cae al home del idioma elegido.
  // yaRegistrado: el selector compacto del menú en celular ya envía el evento.
  const changeLang = (newLang, yaRegistrado = false) => {
    if (!yaRegistrado) trackEvent({ action: "cambiar_idioma", category: "Navegacion", label: newLang });
    const knownPaths = ["/", "/medellin", "/area-metropolitana", "/oriente-cercano"];
    const targetBase = knownPaths.includes(basePath) ? basePath : "/";
    const newPrefix = newLang === "es" ? "" : `/${newLang}`;
    navigate(targetBase === "/" ? (newPrefix || "/") : `${newPrefix}${targetBase}`);
  };
  const [events, setEvents] = useState([]);
  // Destacados pagados vigentes: deciden si el carrusel de la portada va arriba (Destacados) o después de "Qué hacer hoy" (Próximamente).
  const hayDestacadosPagados = useMemo(() => { const h = hoyBogota(); return events.some(e => e.tag === "Destacado" && vigente(e, h)); }, [events]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authTab, setAuthTab] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  const [stats, setStats] = useState({ eventos: 0, promocionados: 0, usuarios: 0, organizadores: 0 });
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const resultsRef = useRef(null);
  // Punto de referencia real para BackToTop: primer clic desde más abajo de acá
  // vuelve aquí, no hasta arriba del todo. Solo existe en home/zona (activeTab
  // "home"); en otras pestañas/páginas queda null y BackToTop cae al tope absoluto.
  const filtersRef = useRef(null);
  const isFirstFilterRender = useRef(true);
  const isFirstSearchRender = useRef(true);

  // ── INTEGRACIÓN GOOGLE ANALYTICS 4 ──
  useEffect(() => {
    initGA();
    registrarCampana();
  }, []);

  useEffect(() => {
    logPageView(location.pathname + location.search);
  }, [location]);

  useEffect(() => {
    document.documentElement.lang = lang;

    // Las rutas con página propia (evento, organizador, hoy, esta-semana, finde, FAQ,
    // para-organizadores) fijan su propio title/canonical/meta-description — no pisarlo.
    if (isStandaloneBasePath(basePath)) return;

    document.title = zonaPageConfig ? zonaPageConfig.title : t.homeTitle;

    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) { canonicalEl = document.createElement("link"); canonicalEl.setAttribute("rel", "canonical"); document.head.appendChild(canonicalEl); }
    const canonicalPath = zonaPageConfig ? `${langPrefix}${basePath}` : (langPrefix || "/");
    canonicalEl.setAttribute("href", `https://www.medellinvibra.co${canonicalPath}`);

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) { metaDesc = document.createElement("meta"); metaDesc.setAttribute("name", "description"); document.head.appendChild(metaDesc); }
    metaDesc.setAttribute("content", zonaPageConfig ? zonaPageConfig.description : t.homeDescription);
  }, [location.pathname]);

  useEffect(() => {
    const updateTick = () => setHourTick(Math.floor(Date.now() / 3600000));
    updateTick();
    const interval = setInterval(updateTick, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchFavorites = async (currentUser) => {
    if (!currentUser) { setSaved([]); return; }
    const { data, error } = await supabase.from("favorites").select("event_id").eq("user_id", currentUser.id);
    if (error) { console.log("Error fetching favorites:", error); return; }
    if (data) setSaved(data.map(f => Number(f.event_id)));
  };

  const fetchStats = async () => {
    try {
      const { data: contadorData } = await supabase.from("contador_historico").select("total").eq("id", 1).single();
      const promocionados = contadorData?.total || 104;
      const { count: aprobados } = await supabase.from("events").select("*", { count: "exact", head: true }).eq("estado", "aprobado");
      const { data: orgs } = await supabase.from("events").select("organizer_name");
      const organizadores = new Set(orgs?.filter(e => e.organizer_name).map(e => e.organizer_name)).size;
      const { count: visitas } = await supabase.from("page_views").select("*", { count: "exact", head: true });
      setStats({ eventos: aprobados || 0, promocionados: promocionados, usuarios: visitas || 0, organizadores: organizadores || 0 });
    } catch(e) { console.log("Stats error:", e); }
  };
  
  const fetchEvents = async () => {
    const { data, error } = await supabase.from("events").select("*, recurrencia, dia_semana, dia_mes").eq("estado", "aprobado").order("fecha_real", { ascending: true, nullsFirst: false });
    if (!error && data) {
      setEvents(data.map(e => ({
        id: e.id, emoji: e.emoji, title: e.title, cat: e.category,
        date: e.date, time: e.time, place: e.place, price: e.price,
        color: e.color, tag: e.tag, desc: e.description,
        attendees: String(e.attendees), capacity: String(e.capacity),
        ticketPlatform: e.ticket_platform, link: e.ticket_link,
        organizerName: e.organizer_name, organizerContact: e.organizer_contact,
        imageUrl: e.image_url, fechaReal: e.fecha_real, fechaFin: e.fecha_fin, zona: e.zona,
        createdAt: e.created_at, lat: e.lat, lng: e.lng,
        recurrencia: e.recurrencia, diaSemana: e.dia_semana, diaMes: e.dia_mes,
        intenciones: e.intenciones || [],
      })));
    }
    setLoading(false);
  };

  // "Me interesa" — conteo público, una sola consulta agregada (RPC
  // get_favorites_counts, ver migración add_favorites_public_counts) fusionada en
  // memoria contra los eventos. Mismo patrón que clicksByEvent en fetchAdminStats:
  // cero N+1, nunca una consulta por tarjeta renderizada.
  const fetchFavoritesCounts = async () => {
    const { data, error } = await supabase.rpc("get_favorites_counts");
    if (!error && data) {
      const map = {};
      data.forEach(r => { map[r.event_id] = r.count; });
      setFavoritesCounts(map);
    }
  };

  // Proveedor destacado del home: entre los marcados a mano en Table Editor con
  // destacado=true Y vigentes (destacado_hasta >= hoy — puede haber varios a la
  // vez, uno por categoría), se elige cualquiera al azar en el cliente. Si no hay
  // ninguno vigente, la sección simplemente no se renderiza (ver plan acordado).
  const fetchFeaturedProveedor = async () => {
    const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;
    const hoyBogota = new Date(Date.now() - BOGOTA_OFFSET_MS).toISOString().slice(0, 10);
    const { data } = await supabase.from("proveedores")
      .select("id, nombre, tipo_servicio, zona, descripcion, image_url, verificado, destacado_hasta")
      .eq("estado", "aprobado").eq("destacado", true).gte("destacado_hasta", hoyBogota);
    const vigentes = data || [];
    setFeaturedProveedor(vigentes.length ? vigentes[Math.floor(Math.random() * vigentes.length)] : null);
  };

  // "Inicia sesión" desde las reseñas de un evento llega a /?login=true&volver=/evento/...
  // Se revisa en cada cambio de dirección (la navegación desde EventoPage es interna,
  // así que no basta con mirarlo al cargar el sitio).
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("login") !== "true") return;
    const volver = params.get("volver") || "";
    const volverSeguro = volver.startsWith("/") && !volver.startsWith("//") ? volver : "";
    navigate(location.pathname, { replace: true });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) { if (volverSeguro) navigate(volverSeguro); return; }
      if (volverSeguro) localStorage.setItem("pendingReturn", JSON.stringify({ ruta: volverSeguro, t: Date.now() }));
      setAuthTab("login"); setShowAuth(true);
    });
  }, [location.search]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      const params = new URLSearchParams(window.location.search);
      if (params.get("crear") === "true") {
        window.history.replaceState({}, "", window.location.pathname);
        if (session?.user) { setShowCreate(true); }
        else { localStorage.setItem("pendingCreate", "1"); setAuthTab("register"); setShowAuth(true); }
      }
      if (session?.user) fetchFavorites(session.user);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (_event === "PASSWORD_RECOVERY") setShowResetPassword(true);
      if (session?.user) {
        fetchFavorites(session.user);
        // Vuelve a la página del evento solo si el login se pidió hace menos de 30 minutos
        // (si la persona cerró el login sin entrar, no la mandamos ahí días después).
        let pendingReturn = null;
        try { pendingReturn = JSON.parse(localStorage.getItem("pendingReturn") || "null"); } catch { pendingReturn = null; }
        localStorage.removeItem("pendingReturn");
        if (pendingReturn && Date.now() - pendingReturn.t < 30 * 60 * 1000) {
          const ruta = String(pendingReturn.ruta || "");
          if (ruta.startsWith("/") && !ruta.startsWith("//")) { setShowAuth(false); navigate(ruta); }
        }
        if (localStorage.getItem("pendingCreate") === "1") {
          localStorage.removeItem("pendingCreate");
          setShowAuth(false);
          setShowCreate(true);
        }
      }
      else setSaved([]);
    });
    fetchEvents();
    fetchStats();
    fetchFeaturedProveedor();
    fetchFavoritesCounts();
    supabase.from("page_views").insert({}).then(() => {});
    return () => subscription.unsubscribe();
  }, []);

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) { showToast("⚠️ La contraseña debe tener al menos 6 caracteres"); return; }
    setResetLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setResetLoading(false);
    if (error) showToast("⚠️ Error: " + error.message);
    else { setShowResetPassword(false); setNewPassword(""); showToast("✓ ¡Contraseña actualizada exitosamente!"); }
  };

  const SYNONYMS = {
    "Música":      ["concierto","conciertos","show","banda","artista","música","musica","rock","jazz","salsa","reggaeton","reggaetón","pop","electrónica","electronica","sinfónico","sinfonico","orquesta","ópera","opera","zarzuela","tributo","bolero","vallenato","cumbia","rap","hip hop","metal","punk","ska","trova"],
    "Arte":        ["exposición","exposicion","galería","galeria","museo","pintura","cultura","arte","mural","fotografía","fotografia","escultura","instalación","instalacion","dibujo","ilustración","ilustracion"],
    "Comedia":     ["humor","chistes","risa","stand up","standup","comedia","monólogo","monologo","comediante","improvisación","improvisacion"],
    "Tech":        ["tecnología","tecnologia","innovación","innovacion","startup","digital","tech","programación","programacion","software","python","inteligencia artificial","ia","datos","data","ciberseguridad","hackathon","developer","desarrollador"],
    "Baile":       ["danza","salsa","tango","rumba","baile","ballet","contemporáneo","contemporaneo","urbano","breakdance","folclor","folclore","coreografía","coreografia"],
    "Teatro":      ["obra","espectáculo","espectaculo","actuación","actuacion","escena","teatro","dramaturgia","monólogo","monologo","musical","mimo","circo","performance","ópera","opera"],
    "Gastronomía": ["comida","restaurante","chef","cocina","food","gastronomía","gastronomia","festival","feria","sabores","plato","receta","vino","cerveza","maridaje","foodie","brunch","degustación","degustacion"],
    "Bienestar":   ["yoga","meditación","meditacion","salud","bienestar","taller","mindfulness","pilates","fitness","retiro","respiración","respiracion","sanación","sanacion","terapia","wellness"],
    "Deportes":    ["carrera","fútbol","futbol","running","maratón","maraton","deporte","deportes","ciclismo","natación","natacion","atletismo","baloncesto","voleibol","tenis","escalada","trail","triatlón","triatlon","crossfit"],
    "Académicos":  ["congreso","seminario","simposio","conferencia","académico","academico","feria","bienal","poesía","poesia","libro","lectura","literatura","escritura","educación","educacion","ciencia","investigación","investigacion","foro"],
  };

  const PRICE_SYNONYMS = ["gratis","gratuito","gratuita","sin costo","sin cobro","libre","entrada libre","entrada gratuita","free"];
  const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

  const getCatFromSynonym = (term) => {
    const t = term.toLowerCase();
    for (const [cat, syns] of Object.entries(SYNONYMS)) {
      if (syns.some(s => s.includes(t) || t.includes(s))) return cat;
    }
    return null;
  };

  const getDateRange = () => {
    const today = new Date(); today.setHours(0,0,0,0);
    const todayStr = today.toISOString().split('T')[0];
    const day = today.getDay();
    const diffToFri = (5 - day + 7) % 7;
    const fri = new Date(today); fri.setDate(today.getDate() + diffToFri);
    const sun = new Date(fri); sun.setDate(fri.getDate() + 2);
    const endWeek = new Date(today); endWeek.setDate(today.getDate() + (7 - day));
    const endMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return {
      today: todayStr,
      weekendStart: fri.toISOString().split('T')[0],
      weekendEnd: sun.toISOString().split('T')[0],
      weekEnd: endWeek.toISOString().split('T')[0],
      monthEnd: endMonth.toISOString().split('T')[0],
    };
  };

  const distanciaKm = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  const activarCercaDeMi = () => {
    if (cercaDeMi) { setCercaDeMi(false); setMiUbicacion(null); return; }
    if (!navigator.geolocation) { showToast("Tu navegador no permite compartir ubicación"); return; }
    setBuscandoUbicacion(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMiUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setCercaDeMi(true);
        setBuscandoUbicacion(false);
        trackEvent({ action: "usar_cerca_de_mi", category: "Navegacion", label: `${radioKm} km` });
      },
      () => {
        showToast("No pudimos acceder a tu ubicación. Revisa los permisos del navegador.");
        setBuscandoUbicacion(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFechaElegida = (ymd) => {
    setFechaElegida(ymd);
    if (ymd) {
      trackEvent({ action: "usar_filtro_calendario", category: "Filtros", label: ymd });
    }
  };

  // Cada filtro vive aquí como una dimensión independiente (matcher + detector de "está
  // activo" + descripción legible) para poder aflojar la más restrictiva de forma genérica
  // cuando el cruce de filtros da 0 resultados, sin hardcodear casos puntuales (ver más abajo).
  const FILTER_DIMENSIONS = ["cat", "search", "date", "zona", "tag", "distancia", "fechaElegida", "intenciones"];

  const matchDimension = (e, dim) => {
    switch (dim) {
      case "cat":
        return activeFilter === "Todos" || e.cat === activeFilter;
      case "search": {
        const s = search.toLowerCase().trim();
        if (!s) return true;
        const synCat = getCatFromSynonym(s);
        const effectiveTagForSearch = e.tag || (isNewEvent(e) ? "Nuevo" : null);
        const isSearchingFree = PRICE_SYNONYMS.some(p => p.includes(s) || s.includes(p));
        const mesIdx = MESES.findIndex(m => s.includes(m));
        // Mes buscado en cualquier año (antes estaba fijo en 2026 y en 2027 no encontraba nada).
        const mesBuscado = `-${String(mesIdx + 1).padStart(2, '0')}-`;
        const matchMes = mesIdx >= 0 && e.fechaReal
          ? e.fechaReal.slice(4, 8) === mesBuscado ||
            (e.fechaFin && e.fechaFin.slice(4, 8) === mesBuscado)
          : false;
        return e.title?.toLowerCase().includes(s) ||
          e.place?.toLowerCase().includes(s) ||
          e.desc?.toLowerCase().includes(s) ||
          e.organizerName?.toLowerCase().includes(s) ||
          e.zona?.toLowerCase().includes(s) ||
          e.ticketPlatform?.toLowerCase().includes(s) ||
          e.date?.toLowerCase().includes(s) ||
          effectiveTagForSearch?.toLowerCase().includes(s) ||
          (synCat && e.cat === synCat) ||
          (isSearchingFree && esGratis(e.price)) ||
          matchMes;
      }
      case "date": {
        if (activeDateFilter === "Todos") return true;
        if (e.recurrencia) {
          if (activeDateFilter === "Gratis") return esGratis(e.price);
          if (activeDateFilter === "ConCobro") return !esGratis(e.price);
          const proxima = getProximaFecha(e);
          if (!proxima) return false;
          const { today, weekendStart, weekendEnd, weekEnd, monthEnd } = getDateRange();
          const proximaStr = proxima.toISOString().split('T')[0];
          if (activeDateFilter === "Hoy") return proximaStr === today;
          if (activeDateFilter === "FinDeSemana") return proximaStr >= weekendStart && proximaStr <= weekendEnd;
          if (activeDateFilter === "EstaSemana") return proximaStr >= today && proximaStr <= weekEnd;
          if (activeDateFilter === "EsteMes") return proximaStr >= today && proximaStr <= monthEnd;
          return false;
        }
        if (activeDateFilter === "Gratis") return esGratis(e.price);
        if (activeDateFilter === "ConCobro") return !esGratis(e.price);
        if (!e.fechaReal) {
          // Sin fechaReal no podemos saber si el evento cae en el rango pedido:
          // se excluye (comportamiento seguro) en vez de pasar por defecto.
          return false;
        }
        const { today, weekendStart, weekendEnd, weekEnd, monthEnd } = getDateRange();
        const fin = e.fechaFin || e.fechaReal;
        if (activeDateFilter === "Hoy") return e.fechaReal <= today && fin >= today;
        if (activeDateFilter === "FinDeSemana") return e.fechaReal <= weekendEnd && fin >= weekendStart;
        if (activeDateFilter === "EstaSemana") return e.fechaReal <= weekEnd && fin >= today;
        if (activeDateFilter === "EsteMes") return e.fechaReal <= monthEnd && fin >= today;
        return true;
      }
      case "zona":
        return activeZona === "Todas" || e.zona === activeZona;
      case "tag": {
        if (!activeTagFilter) return true;
        const effectiveTag = e.tag || (isNewEvent(e) ? "Nuevo" : null);
        return effectiveTag === activeTagFilter;
      }
      case "distancia":
        return !cercaDeMi || !miUbicacion || (e.lat != null && e.lng != null && distanciaKm(miUbicacion.lat, miUbicacion.lng, e.lat, e.lng) <= radioKm);
      case "fechaElegida":
        return !fechaElegida || eventoOcurreEnFecha(paraCalendario(e), fechaElegida);
      case "intenciones":
        return activeIntenciones.length === 0 || activeIntenciones.some(i => e.intenciones?.includes(i));
      default:
        return true;
    }
  };

  const isDimensionActive = (dim) => {
    switch (dim) {
      case "cat": return activeFilter !== "Todos";
      case "search": return !!search.trim();
      case "date": return activeDateFilter !== "Todos";
      case "zona": return activeZona !== "Todas";
      case "tag": return !!activeTagFilter;
      case "distancia": return cercaDeMi && !!miUbicacion;
      case "fechaElegida": return !!fechaElegida;
      case "intenciones": return activeIntenciones.length > 0;
      default: return false;
    }
  };

  const DATE_FILTER_PHRASES = {
    Hoy: "hoy", FinDeSemana: "este fin de semana", EstaSemana: "esta semana",
    EsteMes: "este mes", Gratis: "gratis", ConCobro: "de pago",
  };
  const describeDimension = (dim) => {
    switch (dim) {
      case "cat": return `de ${activeFilter}`;
      case "search": return `para "${search.trim()}"`;
      case "date": return DATE_FILTER_PHRASES[activeDateFilter] || "";
      case "zona": return `en ${activeZona}`;
      case "tag": return `con la etiqueta "${activeTagFilter}"`;
      case "distancia": return "cerca de ti";
      case "fechaElegida": {
        const [y, m, d] = fechaElegida.split("-").map(Number);
        return `el ${new Date(y, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}`;
      }
      case "intenciones": return activeIntenciones.join(" + ");
      default: return "";
    }
  };

  const matchesEvent = (e, skipDims = []) =>
    FILTER_DIMENSIONS.every(dim => skipDims.includes(dim) || matchDimension(e, dim));

  const filtered = events.filter(e => matchesEvent(e)).sort((a, b) => {
    if (!cercaDeMi || !miUbicacion) return 0;
    const da = (a.lat != null && a.lng != null) ? distanciaKm(miUbicacion.lat, miUbicacion.lng, a.lat, a.lng) : Infinity;
    const db = (b.lat != null && b.lng != null) ? distanciaKm(miUbicacion.lat, miUbicacion.lng, b.lat, b.lng) : Infinity;
    return da - db;
  });

  // Cuando el cruce de filtros da 0 resultados: probamos aflojar, de a una, cada dimensión
  // activa (leave-one-out) y nos quedamos con la que más eventos recupera; si aun así sigue
  // en 0, repetimos con las dimensiones que quedan hasta encontrar algo o quedarnos sin más
  // que aflojar. Así no hay que adivinar a mano cuál filtro es "el más restrictivo".
  const relajado = (() => {
    if (filtered.length > 0) return null;
    const activeDims = FILTER_DIMENSIONS.filter(isDimensionActive);
    if (activeDims.length === 0) return null;
    const dropped = [];
    let remaining = [...activeDims];
    let bestEvents = [];
    while (remaining.length > 0) {
      let bestDim = null, bestCount = -1, bestList = [];
      for (const dim of remaining) {
        const list = events.filter(e => matchesEvent(e, [...dropped, dim]));
        if (list.length > bestCount) { bestCount = list.length; bestDim = dim; bestList = list; }
      }
      dropped.push(bestDim);
      remaining = remaining.filter(d => d !== bestDim);
      if (bestCount > 0) { bestEvents = bestList; break; }
    }
    if (bestEvents.length === 0) return null;
    return { dropped, kept: activeDims.filter(d => !dropped.includes(d)), events: bestEvents };
  })();
  const displayList = relajado ? relajado.events : filtered;

  useEffect(() => {
    if (isFirstFilterRender.current) { isFirstFilterRender.current = false; return; }
    if (activeTab !== "home" && activeTab !== "explore") return;
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeFilter, activeDateFilter, activeZona, fechaElegida, cercaDeMi, activeIntenciones]);

  useEffect(() => {
    if (isFirstSearchRender.current) { isFirstSearchRender.current = false; return; }
    if ((activeTab !== "home" && activeTab !== "explore") || !search) return;
    const timer = setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // "explore" comparte el mismo contenido que "home" (hero + filtros + listado) pero
  // salta directo a los filtros, ya que su propósito (ícono de lupa "Buscar") es buscar,
  // no ver el hero de nuevo.
  useEffect(() => {
    if (activeTab === "explore") {
      filtersRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeTab]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const toggleSave = async (id) => {
    if (!user) { setShowAuth(true); return; }
    const numId = Number(id);
    if (saved.includes(numId)) {
      const { error } = await supabase.from("favorites").delete().eq("event_id", numId);
      if (!error) {
        setSaved(s => s.filter(x => x !== numId));
        setFavoritesCounts(c => ({ ...c, [numId]: Math.max(0, (c[numId] || 1) - 1) }));
        showToast("Eliminado de guardados");
      }
      else showToast("⚠️ Error: " + error.message);
    } else {
      const { data, error } = await supabase.from("favorites").insert({ event_id: numId }).select();
      if (!error) {
        setSaved(s => [...s, numId]);
        setFavoritesCounts(c => ({ ...c, [numId]: (c[numId] || 0) + 1 }));
        showToast("✓ Marcado — le avisamos al organizador que te interesa");
        trackEvent({ action: "guardar_evento", category: "Interaccion", label: String(numId) });
      }
      else showToast("⚠️ Error: " + error.message);
    }
  };

  const handleReserve = () => {
    if (!user) { setShowAuth(true); setSelectedEvent(null); return; }
    setSelectedEvent(null);
    showToast("✓ ¡Reserva confirmada! Revisa tu correo");
  };

  const [form, setForm] = useState({ title:"", category:"Música", date:"", time:"", place:"", como_llegar:"", price:"", capacity:"", description:"", emoji:"🎵", tag:"", ticket_platform:"", ticket_link:"", organizer_name:"", organizer_contact:"", performer:"", image_url:"", recurrencia:"", dia_semana:"", dia_mes:"" });
  const [formLoading, setFormLoading] = useState(false);

  const handleFormChange = (field, value) => setForm(f => ({...f, [field]: value}));

  const [subiendoImagen, setSubiendoImagen] = useState(false);

  const comprimirImagen = (file, maxWidth = 1000, quality = 0.78) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("No se pudo comprimir")), "image/jpeg", quality);
      };
      img.onerror = () => reject(new Error("No se pudo cargar la imagen"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });

  const handleImagenUpload = async (fileInputEvent) => {
    const file = fileInputEvent.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { showToast("⚠️ El archivo debe ser una imagen"); return; }
    if (file.size > 10 * 1024 * 1024) { showToast("⚠️ La imagen supera 10 MB (elige una más pequeña)"); return; }

    setSubiendoImagen(true);
    try {
      let blob = await comprimirImagen(file, 1000, 0.78);
      if (blob.size > 480 * 1024) blob = await comprimirImagen(file, 900, 0.65);
      if (blob.size > 480 * 1024) blob = await comprimirImagen(file, 800, 0.55);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { showToast("⚠️ Necesitas iniciar sesión"); setSubiendoImagen(false); return; }

      const formData = new FormData();
      formData.append("file", blob, "evento.jpg");
      formData.append("hint", form.title || "evento");

      const resp = await fetch("https://jtbqaqugnqkympwnfsod.supabase.co/functions/v1/upload-imagen", {
        method: "POST",
        headers: { "Authorization": `Bearer ${session.access_token}` },
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) { showToast("⚠️ " + (data.error || "Error al subir")); setSubiendoImagen(false); return; }

      setForm(f => ({ ...f, image_url: data.url }));
      showToast(`✓ Imagen subida (${Math.round(blob.size/1024)} KB)`);
    } catch (err) {
      showToast("⚠️ " + err.message);
    } finally {
      setSubiendoImagen(false);
    }
  };

  const handleCreateSubmit = async () => {
    if (!user) { setShowAuth(true); setShowCreate(false); return; }
    if (!form.title || !form.place || !form.date || !form.organizer_name?.trim()) { showToast("⚠️ Completa los campos obligatorios (incluyendo organizador)"); return; }
    if (!checkRateLimit("createEvent_" + user.id, 5, 3600000)) { showToast("⚠️ Has publicado demasiados eventos, intenta más tarde"); return; }
    if (form.ticket_link && !isValidUrl(form.ticket_link)) { showToast("⚠️ El link de compra no es válido"); return; }
    if (form.image_url && !isValidUrl(form.image_url)) { showToast("⚠️ El link de la imagen no es válido"); return; }
    setFormLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    let nuevoEvento, error;
    try {
      const res = await fetch("https://jtbqaqugnqkympwnfsod.supabase.co/functions/v1/crear-evento", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          title: sanitize(form.title).slice(0, 200),
          category: form.category,
          date: sanitize(form.date).slice(0, 100),
          time: sanitize(form.time).slice(0, 50),
          place: sanitize(form.place).slice(0, 300),
          como_llegar: sanitize(form.como_llegar).slice(0, 300) || null,
          price: sanitize(form.price).slice(0, 50) || "Gratis",
          capacity: parseInt(form.capacity) || 0,
          description: sanitize(form.description).slice(0, 2000),
          emoji: form.emoji,
          tag: form.tag || null,
          ticket_platform: sanitize(form.ticket_platform).slice(0, 100),
          ticket_link: form.ticket_link,
          organizer_name: sanitize(form.organizer_name).slice(0, 150),
          organizer_contact: sanitize(form.organizer_contact).slice(0, 150),
          performer: sanitize(form.performer).slice(0, 150) || null,
          recurrencia: form.recurrencia || null,
          dia_semana: form.dia_semana !== "" ? parseInt(form.dia_semana) : null,
          dia_mes: form.dia_mes !== "" ? parseInt(form.dia_mes) : null,
          image_url: form.image_url || null,
        }),
      });
      ({ data: nuevoEvento, error } = await res.json());
      if (!res.ok && !error) error = { message: `Error del servidor (${res.status})` };
    } catch (e) {
      error = { message: e.message };
    }
    setFormLoading(false);
    if (error) { showToast("⚠️ Error al publicar: " + error.message); return; }

    trackEvent({ action: "publicar_evento", category: "Organizador", label: form.category });
    setShowCreate(false);
    setForm({ title:"", category:"Música", date:"", time:"", place:"", como_llegar:"", price:"", capacity:"", description:"", emoji:"🎵", tag:"", ticket_platform:"", ticket_link:"", organizer_name:"", organizer_contact:"", performer:"", image_url:"" });
    if (nuevoEvento?.estado === "aprobado") {
      showToast("✓ ¡Evento publicado exitosamente!");
      fetchEvents();
    } else {
      showToast("✓ ¡Evento enviado! Lo revisaremos pronto.");
    }
  };

  const handleLogin = async () => {
    if (!checkRateLimit("login", 5, 300000)) { setAuthError("Demasiados intentos. Espera 5 minutos."); return; }
    setAuthLoading(true); setAuthError(""); setAuthSuccess("");
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
    if (error) setAuthError(error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos" : error.message);
    else { setShowAuth(false); showToast("✓ ¡Bienvenido de vuelta!"); }
    setAuthLoading(false);
  };

  const handleRegister = async () => {
    if (!authName) { setAuthError("Por favor escribe tu nombre"); return; }
    if (!checkRateLimit("register", 3, 600000)) { setAuthError("Demasiados intentos. Espera 10 minutos."); return; }
    setAuthLoading(true); setAuthError(""); setAuthSuccess("");
    const { error } = await supabase.auth.signUp({
      email: authEmail, password: authPassword,
      options: { data: { full_name: authName } }
    });
    if (error) setAuthError(error.message);
    else setAuthSuccess("✓ ¡Cuenta creada! Revisa tu correo para confirmar.");
    setAuthLoading(false);
  };

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleForgotPassword = async () => {
    if (!forgotEmail) { setAuthError("Escribe tu correo"); return; }
    setForgotLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: window.location.origin,
    });
    setForgotLoading(false);
    if (error) setAuthError(error.message);
    else { setAuthSuccess("✓ Te enviamos un correo para restablecer tu contraseña"); setShowForgot(false); }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSaved([]);
    showToast("Sesión cerrada");
  };

  const isAdmin = user && ADMINS.includes(user.email);

  const handleDeleteEvent = async (id, e) => {
    e.stopPropagation();
    e.preventDefault();
    if (!window.confirm("¿Seguro que quieres eliminar este evento?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) showToast("⚠️ Error al eliminar");
    else { showToast("✓ Evento eliminado"); fetchEvents(); }
  };

  const handleAdminSetTag = async (eventId, newTag) => {
    const { error } = await supabase.from("events").update({ tag: newTag }).eq("id", eventId);
    if (error) { showToast("⚠️ Error al actualizar tag"); return; }
    setEvents(evs => evs.map(e => e.id === eventId ? { ...e, tag: newTag } : e));
    setAdminTagPicker(null);
    showToast(newTag ? `✓ Tag "${newTag}" asignado` : "✓ Tag eliminado");
  };

  const fetchPendingEvents = async () => {
    const { data } = await supabase.from("events").select("*").eq("estado", "pendiente").order("created_at", { ascending: false });
    setPendingEvents(data || []);
  };

  const fetchAdminStats = async () => {
    const { data: allEvents } = await supabase.from("events").select("category, zona, estado, fecha_real, organizer_name");
    const { count: totalSubs } = await supabase.from("subscribers").select("*", { count: "exact", head: true }).eq("activo", true);
    if (!allEvents) return;
    const byEstado = { aprobado: 0, pendiente: 0, archivado: 0 };
    allEvents.forEach(e => { if (byEstado[e.estado] !== undefined) byEstado[e.estado]++; });
    const byCat = {};
    allEvents.filter(e => e.estado === "aprobado").forEach(e => { byCat[e.category] = (byCat[e.category] || 0) + 1; });
    const byZona = {};
    allEvents.filter(e => e.estado === "aprobado").forEach(e => { const z = e.zona || "Sin zona"; byZona[z] = (byZona[z] || 0) + 1; });
    const byMes = {};
    allEvents.filter(e => e.estado === "aprobado" && e.fecha_real).forEach(e => { const mes = e.fecha_real.slice(0, 7); byMes[mes] = (byMes[mes] || 0) + 1; });
    const byOrg = {};
    allEvents.filter(e => e.estado === "aprobado" && e.organizer_name).forEach(e => { byOrg[e.organizer_name] = (byOrg[e.organizer_name] || 0) + 1; });
    const topOrgs = Object.entries(byOrg).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const { data: clicksData } = await supabase.from("clicks").select("event_id, ticket_url, page, clicked_at");
    const totalClicks = clicksData?.length || 0;
    const clicksByPage = {};
    const clicksByBoleteria = {};
    const clicksByEvent = {};
    (clicksData || []).forEach(c => {
      clicksByPage[c.page] = (clicksByPage[c.page] || 0) + 1;
      try { const domain = new URL(c.ticket_url).hostname.replace("www.", ""); clicksByBoleteria[domain] = (clicksByBoleteria[domain] || 0) + 1; } catch {}
      if (c.event_id) clicksByEvent[c.event_id] = (clicksByEvent[c.event_id] || 0) + 1;
    });
    const allClickedEventIds = Object.entries(clicksByEvent).sort((a,b)=>b[1]-a[1]).map(([id,count])=>({id:parseInt(id), clicks:count}));
    const firstBatchIds = allClickedEventIds.slice(0, 20).map(e=>e.id);
    const { data: topEvData } = firstBatchIds.length ? await supabase.from("events").select("id, title").in("id", firstBatchIds) : { data: [] };
    const topClickedEvents = allClickedEventIds.slice(0, 20).map(({id, clicks}) => ({ id, title: topEvData?.find(e=>e.id===id)?.title || `Evento #${id}`, clicks }));
    setTopEventsShown(20);
    setEventClickSearch("");
    setEventClickSearchResults(null);
    setAdminStats({ byEstado, byCat, byZona, byMes, topOrgs, totalSubs: totalSubs || 0, total: allEvents.length, totalClicks, clicksByPage, clicksByBoleteria, topClickedEvents, allClickedEventIds });
  };

  // Reporte de desempeño por organizador (clics agrupados por events.organizer_name, mismo join
  // que ya usa topOrgs). Rango de fecha filtra clicked_at; "all" trae el histórico completo.
  const fetchOrgClicks = async (range) => {
    setOrgClicksLoading(true);
    let query = supabase.from("clicks").select("event_id, clicked_at");
    if (range === "mes-anterior") {
      // Colombia no tiene horario de verano: el offset UTC-5 es fijo todo el año,
      // así que basta un ajuste constante (no hace falta Intl/timeZone) para hallar
      // los límites del mes calendario anterior en hora Colombia, sin depender de
      // la zona horaria del navegador de quien mire el panel admin.
      const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;
      const nowBogota = new Date(Date.now() - BOGOTA_OFFSET_MS);
      const y = nowBogota.getUTCFullYear();
      const m = nowBogota.getUTCMonth();
      const since = new Date(Date.UTC(y, m - 1, 1) + BOGOTA_OFFSET_MS).toISOString();
      const until = new Date(Date.UTC(y, m, 1) + BOGOTA_OFFSET_MS).toISOString();
      query = query.gte("clicked_at", since).lt("clicked_at", until);
    } else if (range !== "all") {
      const days = range === "7d" ? 7 : 30;
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      query = query.gte("clicked_at", since);
    }
    const [{ data: clicksData }, { data: eventsData }] = await Promise.all([
      query,
      supabase.from("events").select("id, organizer_name"),
    ]);
    const orgById = {};
    (eventsData || []).forEach(e => { orgById[e.id] = e.organizer_name || null; });
    const byOrg = {};
    let sinOrganizerClicks = 0;
    const sinOrganizerEventIds = new Set();
    (clicksData || []).forEach(c => {
      const org = c.event_id ? orgById[c.event_id] : null;
      if (!org) {
        sinOrganizerClicks++;
        if (c.event_id) sinOrganizerEventIds.add(c.event_id);
        return;
      }
      if (!byOrg[org]) byOrg[org] = { clicks: 0, eventIds: new Set() };
      byOrg[org].clicks++;
      byOrg[org].eventIds.add(c.event_id);
    });
    const rows = Object.entries(byOrg)
      .map(([organizer, v]) => ({ organizer, clicks: v.clicks, eventCount: v.eventIds.size }))
      .sort((a, b) => b.clicks - a.clicks);
    setOrgClicksData({ rows, sinOrganizerClicks, sinOrganizerEventCount: sinOrganizerEventIds.size });
    setOrgClicksLoading(false);
  };

  const handleOrgClicksRangeChange = (range) => {
    setOrgClicksRange(range);
    fetchOrgClicks(range);
  };

  const handleLoadMoreTopEvents = async () => {
    if (!adminStats) return;
    const nextIds = adminStats.allClickedEventIds.slice(topEventsShown, topEventsShown + 20);
    if (nextIds.length === 0) return;
    setTopEventsLoadingMore(true);
    const { data: evData } = await supabase.from("events").select("id, title").in("id", nextIds.map(e=>e.id));
    const nextEvents = nextIds.map(({id, clicks}) => ({ id, title: evData?.find(e=>e.id===id)?.title || `Evento #${id}`, clicks }));
    setAdminStats(s => ({ ...s, topClickedEvents: [...s.topClickedEvents, ...nextEvents] }));
    setTopEventsShown(n => n + 20);
    setTopEventsLoadingMore(false);
  };

  const runEventClickSearch = async (query) => {
    if (query.trim().length < 2) { setEventClickSearchResults(null); return; }
    setEventClickSearchLoading(true);
    const { data: matches } = await supabase.from("events").select("id, title").ilike("title", `%${query.trim()}%`).limit(5);
    if (!matches || matches.length === 0) { setEventClickSearchResults([]); setEventClickSearchLoading(false); return; }
    const ids = matches.map(e => e.id);
    const { data: clicksData } = await supabase.from("clicks").select("event_id").in("event_id", ids);
    const counts = {};
    (clicksData || []).forEach(c => { counts[c.event_id] = (counts[c.event_id] || 0) + 1; });
    const results = matches
      .map(e => ({ id: e.id, title: e.title, clicks: counts[e.id] || 0 }))
      .sort((a, b) => b.clicks - a.clicks);
    setEventClickSearchResults(results);
    setEventClickSearchLoading(false);
  };

  useEffect(() => {
    clearTimeout(eventClickSearchTimeout.current);
    if (eventClickSearch.trim().length < 2) { setEventClickSearchResults(null); return; }
    eventClickSearchTimeout.current = setTimeout(() => runEventClickSearch(eventClickSearch), 400);
    return () => clearTimeout(eventClickSearchTimeout.current);
  }, [eventClickSearch]);

  const handleApprove = async (id) => {
    const { error } = await supabase.from("events").update({ estado: "aprobado" }).eq("id", id);
    if (error) { showToast("⚠️ Error al aprobar"); return; }
    setPendingEvents(evs => evs.filter(e => e.id !== id));
    fetchEvents();
    showToast("✅ Evento aprobado");
  };

  const handleReject = async (id) => {
    if (!window.confirm("¿Rechazar y eliminar este evento?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) { showToast("⚠️ Error al rechazar"); return; }
    setPendingEvents(evs => evs.filter(e => e.id !== id));
    showToast("✗ Evento rechazado");
  };

  const geocode = useCallback(async (ev) => {
    if (ev.lat && ev.lng) return { lat: ev.lat, lng: ev.lng };
    if (geoCache[ev.place]) return geoCache[ev.place];

    const saveCoords = async (coords) => {
      await supabase.from("events").update({ lat: coords.lat, lng: coords.lng }).eq("id", ev.id);
      setEvents(evs => evs.map(e => e.id === ev.id ? { ...e, lat: coords.lat, lng: coords.lng } : e));
      setGeoCache(c => ({ ...c, [ev.place]: coords }));
    };

    const known = matchVenueConocido(ev.place);
    if (known) {
      const coords = { lat: known.lat, lng: known.lng };
      await saveCoords(coords);
      return coords;
    }

    try {
      const placeNorm = normPlace(ev.place);
      const sufijo = (placeNorm.includes("medellin") || placeNorm.includes("antioquia"))
        ? ", Colombia"
        : ", Medellín, Colombia";
      const query = encodeURIComponent(`${ev.place}${sufijo}`);
      const viewbox = `${GEO_BOUNDS.lngMin},${GEO_BOUNDS.latMax},${GEO_BOUNDS.lngMax},${GEO_BOUNDS.latMin}`;
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=co&viewbox=${viewbox}&bounded=1`, {
        headers: { 'Accept-Language': 'es', 'User-Agent': 'MedellinVibra/1.0' }
      });
      const data = await res.json();
      if (data && data[0]) {
        const coords = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        if (!inRegion(coords.lat, coords.lng)) return null;
        await saveCoords(coords);
        return coords;
      }
    } catch(e) { console.log("Geocode error:", e); }
    return null;
  }, [geoCache]);

  const initMap = useCallback(() => {
    if (mapInstanceRef.current || !mapRef.current) return;
    const L = leafletRef.current;
    if (!L) return;
    mapRef.current.style.height = '100%';
    mapRef.current.style.width = '100%';
    const map = L.map(mapRef.current, {
      center: [6.2442, -75.5812],
      zoom: 12,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    mapInstanceRef.current = map;
    setTimeout(() => { map.invalidateSize(); }, 100);
  }, []);

  useEffect(() => {
    if (activeTab !== "map") return;
    if (leafletRef.current) {
      initMap();
      setTimeout(() => { mapInstanceRef.current?.invalidateSize(); }, 150);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => {
      leafletRef.current = window.L;
      delete window.L.Icon.Default.prototype._getIconUrl;
      window.L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });
      initMap();
    };
    document.head.appendChild(script);
  }, [activeTab, initMap]);

  useEffect(() => {
    if (activeTab !== "map") return;
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];
    setMarkerCount(0);

    const eventsToShow = filtered.filter(e => e.place);
    if (eventsToShow.length === 0) return;

    const addMarker = (ev, coords) => {
      const cfg = getCatConfig(ev.cat);
      const color = cfg.color || '#C8860A';
      const markerHtml = `<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;"><span style="transform:rotate(45deg);font-size:13px;">${ev.emoji||'📍'}</span></div>`;
      const icon = L.divIcon({ html: markerHtml, className: '', iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -36] });
      const marker = L.marker([coords.lat, coords.lng], { icon });
      const priceColor = ev.price === "Gratis" ? "var(--green)" : "#8F5F05";
      marker.bindPopup(`
        <div class="map-popup">
          <div class="map-popup-title">${ev.title}</div>
          <div class="map-popup-meta">📅 ${ev.date}${ev.time ? ' · ⏰ ' + ev.time : ''}</div>
          <div class="map-popup-meta">📍 ${ev.place}</div>
          <div class="map-popup-price" style="color:${priceColor}">${ev.price}</div>
          <button class="map-popup-btn" onclick="window.__mvOpenEvent(${ev.id})">Ver detalle →</button>
        </div>
      `, { maxWidth: 240 });
      marker.addTo(map);
      markersRef.current.push(marker);
      setMarkerCount(markersRef.current.length);
    };

    const fitToMarkers = () => {
      if (markersRef.current.length === 0) return;
      const bounds = L.featureGroup(markersRef.current).getBounds();
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    };

    const withCoords = eventsToShow.filter(e => e.lat && e.lng);
    const withoutCoords = eventsToShow.filter(e => !e.lat || !e.lng);

    withCoords.forEach(ev => addMarker(ev, { lat: ev.lat, lng: ev.lng }));
    fitToMarkers();

    if (withoutCoords.length === 0) {
      setGeoLoading(false);
      return;
    }

    setGeoLoading(true);
    setGeoProgress({ done: withCoords.length, total: eventsToShow.length });

    let done = withCoords.length;
    const delay = (ms) => new Promise(r => setTimeout(r, ms));

    (async () => {
      for (const ev of withoutCoords) {
        const coords = await geocode(ev);
        if (coords) addMarker(ev, coords);
        done++;
        setGeoProgress({ done, total: eventsToShow.length });
        if (done < eventsToShow.length) await delay(1100);
      }
      fitToMarkers();
      setGeoLoading(false);
    })();
  }, [activeTab, filtered]);

  useEffect(() => {
    if (activeTab === "admin" && isAdmin) { fetchPendingEvents(); fetchAdminStats(); fetchOrgClicks(orgClicksRange); }
  }, [activeTab]);

  useEffect(() => {
    window.__mvOpenEvent = (id) => {
      const ev = events.find(e => e.id === id);
      if (ev) setSelectedEvent(ev);
    };
    return () => { delete window.__mvOpenEvent; };
  }, [events]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) { root.classList.add("dark-mode"); localStorage.setItem("mv-dark", "1"); }
    else { root.classList.remove("dark-mode"); localStorage.setItem("mv-dark", "0"); }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(d => !d);

  useEffect(() => {
    document.documentElement.classList.toggle("rediseno-2027", rediseno2027);
  }, [rediseno2027]);

  // Tarjeta del proveedor destacado (espacio pagado): la usan el home actual y el rediseño 2027.
  const renderProveedorDestacado = () => {
    if (!featuredProveedor) return null;
              const p = featuredProveedor;
              const Icon = PROVIDER_TIPO_ICON[p.tipo_servicio] || Store;
              const color = PROVIDER_TIPO_COLORS[p.tipo_servicio] || "var(--gold)";
              return (
                <div
                  onClick={() => {
                    trackEvent({ action: "click_proveedor_destacado", category: "Conversión", label: p.nombre });
                    navigate("/proveedores");
                  }}
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    margin: "16px auto",
                    maxWidth: 1080,
                    overflow: "hidden",
                    cursor: "pointer",
                    display: "flex",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{
                    width: 160, height: 160, flexShrink: 0, position: "relative",
                    background: `linear-gradient(135deg, ${color}22, ${color}44)`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {p.image_url
                      ? <img src={p.image_url} alt={p.nombre} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                      : <Icon size={44} color={color} strokeWidth={1.5} />
                    }
                    {p.verificado && (
                      <div style={{ position: "absolute", top: 10, right: 10, background: "var(--gold)", color: "white", padding: "3px 9px", borderRadius: 100, fontSize: 10, fontWeight: 700, zIndex: 1, display: "flex", alignItems: "center", gap: 3 }}>
                        <BadgeCheck size={11} />Verificado
                      </div>
                    )}
                  </div>
                  <div style={{ flex: "1 1 260px", minWidth: 0, padding: "16px 20px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
                    <span style={{ display: "inline-flex", alignSelf: "flex-start", alignItems: "center", gap: 5, background: "rgba(200,134,10,0.12)", color: "var(--gold-text)", padding: "3px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700 }}>
                      <Store size={11} />{t.featuredProviderBadge}
                    </span>
                    <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)" }}>{p.nombre}</div>
                    <span style={{ display: "inline-block", alignSelf: "flex-start", background: `${color}1a`, color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700 }}>{p.tipo_servicio}</span>
                    {p.descripcion && (
                      <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
                        {p.descripcion.length > 120 ? p.descripcion.slice(0, 120).trimEnd() + "…" : p.descripcion}
                      </div>
                    )}
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--gold-text)", marginTop: 4 }}>{t.featuredProviderBtn}</div>
                  </div>
                </div>
              );
  };

  // Portada 2027: abrir el mismo modal de detalle que el resto del home.
  // origen: "destacado" (banner), "hoy", "mapa", "carril_<id>" o "listado"; pos = posición (1, 2, 3…).
  const abrirEvento2027 = (ev, origen, pos) => {
    setSelectedEvent(ev);
    trackEvent({ action: "ver_detalle_evento", category: "Interaccion", label: ev.title });
    if (origen) {
      const accion = origen.startsWith("carril_") ? "clic_carril" : `clic_${origen}`;
      trackEvent({ action: accion, category: "Portada2027", label: origen.startsWith("carril_") ? `${origen.slice(7)}: ${ev.title}` : ev.title, value: pos });
    }
  };

  // Portada 2027: una ciudad del menú filtra el listado por su nombre dentro de su región.
  const elegirCiudad2027 = (ciudad, zona) => {
    const path = { "Medellín": "/medellin", "Área Metropolitana": "/area-metropolitana", "Oriente Cercano": "/oriente-cercano" }[zona];
    if (path && basePath !== path) navigate(`${langPrefix}${path}`);
    setSearch(ciudad);
    trackEvent({ action: "filtro_ciudad", category: "Filtros", label: ciudad });
    setTimeout(() => filtersRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };

  useEffect(() => {
    const subscribedStorage = localStorage.getItem("mv_subscribed") === "1";
    const popupDismissed = localStorage.getItem("mv_popup_dismissed") === "1";
    const stickyDismissed = localStorage.getItem("mv_sticky_dismissed") === "1";
    setAlreadySubscribed(subscribedStorage);

    if (!subscribedStorage && !stickyDismissed) {
      const timerShow = setTimeout(() => setShowStickyFooter(true), 3000);
      const timerHide = setTimeout(() => {
        setShowStickyFooter(false);
        localStorage.setItem("mv_sticky_dismissed", "1");
      }, 15000);
      return () => { clearTimeout(timerShow); clearTimeout(timerHide); };
    }
  }, []);

  useEffect(() => {
    if (alreadySubscribed || localStorage.getItem("mv_popup_dismissed") === "1") return;
    const onScroll = () => {
      const pct = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
      if (pct > 0.3) {
        setShowPopup(true);
        setShowStickyFooter(false);
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [alreadySubscribed]);

  const dismissPopup = () => {
    setShowPopup(false);
    localStorage.setItem("mv_popup_dismissed", "1");
  };
  const dismissSticky = () => {
    setShowStickyFooter(false);
    localStorage.setItem("mv_sticky_dismissed", "1");
  };
  const markSubscribed = () => {
    localStorage.setItem("mv_subscribed", "1");
    setAlreadySubscribed(true);
    setShowPopup(false);
    setShowStickyFooter(false);
  };
  const handleSubscribe = async (origen = "footer") => {
    if (honeypot) return;
    if (!subEmail || !isValidEmail(subEmail)) { showToast("⚠️ Ingresa un correo válido"); return; }
    if (!checkRateLimit("subscribe", 3, 60000)) { showToast("⚠️ Demasiados intentos, espera un momento"); return; }
    setSubLoading(true);
    const cleanEmail = sanitize(subEmail).trim().toLowerCase();
    const cleanNombre = sanitize(subNombre).trim().slice(0, 100) || null;
    // suscribir() inserta, o reactiva a quien se había dado de baja.
    const { data: resultado, error } = await supabase.rpc("suscribir", { p_email: cleanEmail, p_idioma: lang, p_origen: origen, p_nombre: cleanNombre });
    setSubLoading(false);
    if (error || resultado === "invalido") {
      showToast(resultado === "invalido" ? "⚠️ Ingresa un correo válido" : "⚠️ Error al suscribirse");
    } else if (resultado === "ya") {
      showToast("📧 Ya estás suscrito");
      markSubscribed();
    } else {
      setSubDone(true);
      setSubEmail("");
      setSubNombre("");
      markSubscribed();
      trackEvent({ action: "suscripcion_newsletter", category: "Conversión", label: origen });
    }
  };

  const getUserInitial = () => (user?.user_metadata?.full_name || user?.email || "U")[0].toUpperCase();
  const getUserName = () => user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Usuario";
  const getEffectiveTag = (ev) => ev.tag || (isNewEvent(ev) ? "Nuevo" : null);

  const getDisplayDate = (ev) => {
    const MESES_CORTO_D = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
    const fmtDate = (iso) => { if (!iso) return null; const [,m,d] = iso.split("-").map(Number); const dt = new Date(Number(iso.split("-")[0]), m-1, d); return `${DIAS_SEMANA[dt.getDay()]} ${d} ${MESES_CORTO_D[m-1]}`; };
    if (ev.recurrencia) {
      const proxima = getProximaFecha(ev);
      if (!proxima) return ev.date || "";
      return `${DIAS_SEMANA[proxima.getDay()]} ${proxima.getDate()} ${MESES_CORTO_D[proxima.getMonth()]}`;
    }
    const desde = ev.fechaReal || ev.fecha_real || ev.date;
    const hasta = ev.fechaFin  || ev.fecha_fin;
    if (!desde) return ev.date || "";
    const desdeStr = fmtDate(desde);
    if (hasta && hasta !== desde) return `${desdeStr} - ${fmtDate(hasta)}`;
    return desdeStr || ev.date || "";
  };
  const featuredEvent = (() => {
    const today = new Date().toISOString().split('T')[0];
    const upcoming = events.filter(e => e.fechaReal >= today).slice(0, 5);
    if (upcoming.length === 0) return events[0];
    return upcoming[hourTick % upcoming.length];
  })();

  // Home + páginas de zona (Fase 1 i18n): un solo árbol JSX montado bajo /, /en, /pt y /fr
  // para no duplicar este bloque por idioma — el contenido ya varía solo porque `lang`,
  // `t` y `zonaPageConfig` se derivan de la URL más arriba en este mismo render.
  const homeAndZonaElement = (
    <>
      <HreflangTags basePath={zonaPageConfig ? basePath : "/"} />
      <style>{style}</style>
      <div className="app">
        <nav className="nav">
          <div className="nav-logo" style={{cursor:'pointer'}} onClick={()=>{setActiveTab("home"); trackEvent({ action: "cambiar_tab", category: "Navegacion", label: "home" });}}>MEDELLÍN VIBRA{IconoTemporada && <IconoTemporada size={18} aria-hidden="true" className="nav-logo-season" style={{"--season-accent": temporada.colores.acento}} />}</div>
          <div className="nav-links">
            {[[t.tabExplore,"explore"],[t.navMap,"map"],[t.tabSaved,"saved"]].map(([label,tab]) => (
              <button key={tab} className={`nav-link ${activeTab===tab?"active":""}`} onClick={()=>{setActiveTab(tab); trackEvent({ action: "cambiar_tab", category: "Navegacion", label: tab });}}>{label}</button>
            ))}
            <button className="nav-link" onClick={() => { navigate("/gratis"); trackEvent({ action: "click_nav_gratis", category: "Navegacion", label: "gratis" }); }}>{t.navGratis}</button>
            <button className="nav-link" onClick={() => { navigate("/proveedores"); trackEvent({ action: "click_nav_proveedores", category: "Navegacion", label: "proveedores" }); }}>{t.navProveedores}</button>
            {isAdmin && (
              <button className={`nav-link ${activeTab==="admin"?"active":""}`} onClick={()=>{setActiveTab("admin"); trackEvent({ action: "cambiar_tab", category: "Navegacion", label: "admin" });}} style={{display:'inline-flex', alignItems:'center', gap:5}}>
                <Settings size={13} />Admin
                {pendingEvents.length > 0 && <span className="admin-badge" style={{position:'static', marginLeft:2}}>{pendingEvents.length}</span>}
              </button>
            )}
          </div>
          <div className="nav-actions">
            <span className="lang-compact"><LanguageSelectorCompact lang={lang} onChange={(l) => changeLang(l, true)} /></span>
            <div className="lang-switcher" role="group" aria-label="Idioma">
              {["es","en","pt","fr"].map(l => (
                <button key={l} type="button" className={`lang-btn ${lang===l?"active":""}`} onClick={()=>changeLang(l)} aria-pressed={lang===l}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="mv-theme" onClick={toggleDarkMode} title={darkMode ? "Modo claro" : "Modo oscuro"} aria-label={darkMode ? "Modo claro" : "Modo oscuro"}
              style={{background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:8, padding:'7px 10px', cursor:'pointer', display:'flex', alignItems:'center', color:'var(--text)'}}>
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <PushBell t={t} />
            {user ? (
              <>
                <button className="btn-ghost nav-auth-btn" onClick={handleLogout}>{t.logout}</button>
                <div className="user-avatar" onClick={() => setActiveTab("profile")}>{getUserInitial()}</div>
                <button className="btn-primary" onClick={() => setShowCreate(true)}>{t.createEvent}</button>
              </>
            ) : (
              <>
                <button className="btn-primary" onClick={() => { localStorage.setItem("pendingCreate", "1"); setAuthTab("register"); setShowAuth(true); }}>{t.createEvent}</button>
                <button className="btn-ghost nav-auth-btn" onClick={() => { setAuthTab("login"); setShowAuth(true); }}>{t.login}</button>
                <button className="btn-ghost nav-auth-btn" onClick={() => { setAuthTab("register"); setShowAuth(true); }}>{t.register}</button>
              </>
            )}
          </div>
        </nav>
        <SeasonalRibbon
          temporada={temporada}
          lang={lang}
          onVerPlanes={() => {
            setActiveTab("home");
            // Solo filtra si hay eventos con esa palabra: una búsqueda vacía sería peor que la agenda completa.
            const q = (temporada.busqueda || "").toLowerCase();
            const hayEventos = q && events.some(e => `${e.title || ""} ${e.desc || ""}`.toLowerCase().includes(q));
            setSearch(hayEventos ? temporada.busqueda : "");
            trackEvent({ action: "click_temporada", category: "Temporada", label: temporada.id });
            setTimeout(() => filtersRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
          }}
        />

        {(activeTab === "home" || activeTab === "explore") && (
          <>
            {rediseno2027 && (
              <>
                <Estilos2027 />
                <style>{css2027Resto}</style>
              </>
            )}
            {/* Orden 2027 (23-dic): banner con buscador → regiones y ciudades → Qué hacer hoy → Próximamente.
                Con destacados pagados vigentes, el carrusel sube justo debajo del menú, por encima de "Qué hacer hoy". */}
            <HeroBanner temporada={temporada} search={search} setSearch={(val) => { setSearch(val); if(val.length > 2) trackEvent({ action: "busqueda", category: "Interaccion", label: val }); }} stats={stats} t={t} lang={lang} heroTitle={zonaPageConfig?.heroTitle} heroSubtitle={zonaPageConfig?.heroSubtitle} />

            {rediseno2027 && (
              <>
                <MenuRegiones2027 events={events} lang={lang} langPrefix={langPrefix} zonaActiva={zonaPageConfig?.zona || null} onCiudad={elegirCiudad2027} />
                {hayDestacadosPagados && <BannerDestacados2027 events={events} lang={lang} langPrefix={langPrefix} onOpenEvent={abrirEvento2027} />}
                <HoyYMapa2027 events={events} lang={lang} langPrefix={langPrefix} zonaActiva={zonaPageConfig?.zona || null} onOpenEvent={abrirEvento2027} />
                {!hayDestacadosPagados && <BannerDestacados2027 events={events} lang={lang} langPrefix={langPrefix} onOpenEvent={abrirEvento2027} />}
              </>
            )}

            <NewsletterCTAs t={t} alreadySubscribed={alreadySubscribed} showPopup={showPopup} showStickyFooter={showStickyFooter} subEmail={subEmail} setSubEmail={setSubEmail} handleSubscribe={handleSubscribe} dismissPopup={dismissPopup} dismissSticky={dismissSticky} />
            {rediseno2027 && (
              <Resto2027
                events={events} displayList={displayList} loading={loading} lang={lang} langPrefix={langPrefix}
                zonaActiva={zonaPageConfig?.zona || null}
                activeDateFilter={activeDateFilter} setActiveDateFilter={setActiveDateFilter}
                activeFilter={activeFilter} setActiveFilter={setActiveFilter}
                activeIntenciones={activeIntenciones} setActiveIntenciones={setActiveIntenciones}
                search={search} setSearch={setSearch}
                cats={CATS.filter(c => c !== "Todos")} catLabel={(c) => t[CAT_LABEL_KEY[c]] || c}
                intenciones={INTENCIONES_CONFIG.map(({ value, labelKey }) => ({ value, label: t[labelKey] || value }))}
                imagenDe={(ev) => (ev.imageUrl && !ev.imageUrl.includes("default-fallback")) ? ev.imageUrl : (getCatConfig(ev.cat).img || ev.imageUrl)}
                proximaDe={(ev) => { const p = getProximaFecha(ev); return p ? `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, "0")}-${String(p.getDate()).padStart(2, "0")}` : null; }}
                onOpenEvent={abrirEvento2027}
                isSaved={(id) => saved.includes(id)} toggleSave={toggleSave}
                adminExtra={isAdmin ? (ev) => (
                  <select className="r27-admin-tag" aria-label="Tag (admin)" value={ev.tag || ""} onChange={(e) => handleAdminSetTag(ev.id, e.target.value || null)}>
                    <option value="">Sin tag</option>
                    {ADMIN_TAGS.map(tg => <option key={tg} value={tg}>{tg}</option>)}
                  </select>
                ) : null}
                hayOtrosFiltros={!!fechaElegida || cercaDeMi || !!activeTagFilter}
                limpiarOtrosFiltros={() => { if (fechaElegida) handleFechaElegida(null); setActiveTagFilter(null); if (cercaDeMi) activarCercaDeMi(); }}
                slotFiltrosExtra={(
                  <>
                    <FiltroCalendario
                      eventos={events.map(paraCalendario)}
                      fechaSeleccionada={fechaElegida}
                      onSeleccionar={handleFechaElegida}
                      pickDateLabel={t.pickDate}
                      meses={t.mesesLargos.split(",")}
                      diasAbrev={t.diasSemanaAbrev.split(",")}
                      mesesAbrev={t.mesesAbrev.split(",")}
                    />
                    <button className={`filter-chip ${cercaDeMi?"active":""}`} onClick={activarCercaDeMi} disabled={buscandoUbicacion} style={{whiteSpace:'nowrap'}}>
                      {cercaDeMi ? <X size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}{" "}
                      {buscandoUbicacion ? t.cercaDeMiLoading : (cercaDeMi ? t.cercaDeMiActive : t.cercaDeMiDefault).replace(/^(📍|✕)\s*/u, "")}
                    </button>
                    {cercaDeMi && (
                      <select value={radioKm} onChange={(e) => setRadioKm(Number(e.target.value))} className="filter-chip" style={{cursor:'pointer'}} aria-label="Radio">
                        <option value={10}>10 km</option>
                        <option value={20}>20 km</option>
                        <option value={50}>50 km</option>
                      </select>
                    )}
                  </>
                )}
                slotAviso={relajado && !loading ? (
                  <div style={{background:'var(--surface2)', border:'1px solid var(--border)', borderLeft:'4px solid var(--gold)', borderRadius:12, padding:'14px 18px', margin:'0 24px 16px'}}>
                    <div style={{fontSize:14, color:'var(--muted)'}}>
                      No hay eventos {FILTER_DIMENSIONS.filter(d => relajado.dropped.includes(d) || relajado.kept.includes(d)).map(describeDimension).filter(Boolean).join(" ")}.
                    </div>
                    <div style={{fontSize:15, fontWeight:600, color:'var(--text)', marginTop:2}}>
                      Aflojamos {relajado.dropped.map(describeDimension).filter(Boolean).join(" y ")}
                      {relajado.kept.length > 0 ? ` — estos son los ${relajado.events.length} ${relajado.kept.map(describeDimension).filter(Boolean).join(" ")} que sí encontramos.` : ` — estos son los ${relajado.events.length} eventos que sí encontramos.`}
                    </div>
                  </div>
                ) : null}
                slotProveedor={renderProveedorDestacado()}
                onPublicar={() => { if (user) setShowCreate(true); else { localStorage.setItem("pendingCreate", "1"); setAuthTab("register"); setShowAuth(true); } }}
                gridRef={filtersRef}
                viewMode={viewMode} setViewMode={setViewMode}
              />
            )}
            {!rediseno2027 && (<>
            <div className="zona-group-wrap" ref={filtersRef}>
              <div className="section-title zona-group-title">{t.zonaFilterSectionTitle}</div>
              <div className="filters-bar" style={{borderBottom:'none',paddingBottom:4,paddingTop:0}}>
                <div className="zona-filter-group">
                  {[["Todas","/",t.zonaChipAll],["Medellín","/medellin",t.zonaChipMedellin],["Área Metropolitana","/area-metropolitana",t.zonaChipAreaMetropolitana],["Oriente Cercano","/oriente-cercano",t.zonaChipOrienteCercano]].map(([val,path,label]) => (
                    <Link key={val} to={path === "/" ? (langPrefix || "/") : `${langPrefix}${path}`} className={`filter-chip ${basePath===path?"active":""}`} onClick={() => trackEvent({ action: "filtro_zona", category: "Filtros", label: val })}>{label}</Link>
                  ))}
                </div>
                <button className={`filter-chip ${cercaDeMi?"active":""}`} onClick={activarCercaDeMi} disabled={buscandoUbicacion} style={{whiteSpace:'nowrap'}}>
                  {buscandoUbicacion ? t.cercaDeMiLoading : cercaDeMi ? t.cercaDeMiActive : t.cercaDeMiDefault}
                </button>
                {cercaDeMi && (
                  <select value={radioKm} onChange={(e) => setRadioKm(Number(e.target.value))} className="filter-chip" style={{cursor:'pointer'}}>
                    <option value={10}>10 km</option>
                    <option value={20}>20 km</option>
                    <option value={50}>50 km</option>
                  </select>
                )}
              </div>
            </div>
            <div className="filters-bar" style={{borderBottom:'none',paddingBottom:8}}>
              <FiltroCalendario
                eventos={events.map(paraCalendario)}
                fechaSeleccionada={fechaElegida}
                onSeleccionar={handleFechaElegida}
                pickDateLabel={t.pickDate}
                meses={t.mesesLargos.split(",")}
                diasAbrev={t.diasSemanaAbrev.split(",")}
                mesesAbrev={t.mesesAbrev.split(",")}
              />
              {[["Todos",t.filterAll],["Hoy",t.filterToday],["FinDeSemana",t.filterWeekend],["EstaSemana",t.filterWeek],["EsteMes",t.filterMonth],["Gratis",t.filterFree],["ConCobro",t.filterPaid]].map(([val,label]) => (
                <button key={val} className={`filter-chip ${val==="Hoy"?"filter-chip-hoy":""} ${val==="EstaSemana"?"filter-chip-semana":""} ${val==="FinDeSemana"?"filter-chip-finde":""} ${activeDateFilter===val?"active":""}`} onClick={() => {
                  trackEvent({ action: "filtro_fecha", category: "Filtros", label: val });
                  val==="Hoy" ? navigate(`${langPrefix}/hoy`) : val==="FinDeSemana" ? navigate(`${langPrefix}/finde`) : val==="EstaSemana" ? navigate(`${langPrefix}/esta-semana`) : setActiveDateFilter(val);
                }}>
                  {label}
                </button>
              ))}
            </div>

            {/* Chips de intención: siempre visibles (antes detrás de "Más filtros"),
                más chicos y con menos peso visual que categoría a propósito — son
                un filtro secundario, no deben competir con categoría por atención. */}
            <div className="intention-grid">
              {INTENCIONES_CONFIG.map(({value,labelKey,color}) => {
                const isActive = activeIntenciones.includes(value);
                return (
                  <button
                    key={value}
                    className="intention-chip"
                    aria-pressed={isActive}
                    style={{
                      color: isActive ? "white" : color,
                      background: isActive ? color : `${color}40`,
                      borderColor: isActive ? color : `${color}66`,
                    }}
                    onClick={() => {
                      // Excluyentes entre sí (como radio, no checkbox) — clic en uno
                      // desactiva cualquier otro. Clic en el ya activo lo apaga. Sigue
                      // siendo array por compatibilidad con el matching existente
                      // (activeIntenciones.some(...)), pero nunca más de un elemento.
                      setActiveIntenciones(isActive ? [] : [value]);
                      trackEvent({ action: "filtro_intencion", category: "Filtros", label: value });
                    }}
                  >
                    {t[labelKey] || value}
                  </button>
                );
              })}
            </div>

            <div style={{padding:"0 24px 8px"}}>
              <button
                className={`filter-chip ${activeFilter==="Todos"?"active":""}`}
                onClick={() => { setActiveFilter("Todos"); trackEvent({ action: "filtro_categoria", category: "Filtros", label: "Todos" }); }}
                style={{width:"100%", justifyContent:"center", fontSize:15, padding:"12px 20px", marginBottom:8, display:"flex"}}
              >
                {t.allCategoriesBtn}
                <span style={{fontSize:12, opacity:0.8, marginLeft:6}}>({stats.eventos})</span>
              </button>
              <div className="cat-grid">
                {(() => {
                  const EMO = {"Música":"🎵","Arte":"🎨","Comedia":"😂","Tech":"💻","Gastronomía":"🍽️","Baile":"💃","Deportes":"⚽","Teatro":"🎭","Bienestar":"🧘","Académicos":"📚"};
                  return CATS.filter(c => c !== "Todos").map(c => {
                    const count = events.filter(e => e.cat === c).length;
                    return (
                      <button key={c} className={`filter-chip ${activeFilter===c?"active":""}`}
                        onClick={() => { setActiveFilter(c); trackEvent({ action: "filtro_categoria", category: "Filtros", label: c }); }}
                        style={{justifyContent:"center", flexDirection:"column", padding:"10px 4px", gap:3, fontSize:12, textAlign:"center", lineHeight:1.2, display:"flex", alignItems:"center"}}
                      >
                        <span style={{fontSize:18}}>{ EMO[c] }</span>
                        <span>{t[CAT_LABEL_KEY[c]] || c}</span>
                        {count > 0 && <span style={{fontSize:10,opacity:0.7}}>({count})</span>}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            {(() => {
              const tagCounts = Object.keys(TAGS_CONFIG).reduce((acc, tag) => {
                acc[tag] = events.filter(e => {
                  const eff = e.tag || (isNewEvent(e) ? "Nuevo" : null);
                  return eff === tag;
                }).length;
                return acc;
              }, {});
              const hasAny = Object.values(tagCounts).some(c => c > 0);
              if (!hasAny) return null;
              return (
                <div className="tags-bar">
                  <button
                    className="tag-chip"
                    onClick={() => setActiveTagFilter(null)}
                    style={{
                      background: !activeTagFilter ? "var(--gold)" : "var(--surface2)",
                      color: !activeTagFilter ? "white" : "var(--muted)",
                      border: `1px solid ${!activeTagFilter ? "var(--gold)" : "var(--border)"}`,
                    }}
                  >
                    {t.allTagsBtn}
                  </button>
                  {Object.entries(TAGS_CONFIG).map(([tag, cfg]) => {
                    if (tagCounts[tag] === 0) return null;
                    const isActive = activeTagFilter === tag;
                    return (
                      <button
                        key={tag}
                        className="tag-chip"
                        onClick={() => { setActiveTagFilter(isActive ? null : tag); trackEvent({ action: "filtro_tag", category: "Filtros", label: tag }); }}
                        style={{
                          background: isActive ? cfg.color : cfg.bg,
                          color: isActive ? "white" : cfg.color,
                          border: `1px solid ${isActive ? cfg.color : cfg.border}`,
                        }}
                      >
                        {cfg.emoji} {t[TAG_LABEL_KEY[tag]] || tag}
                        <span style={{opacity:0.7, fontWeight:400, marginLeft:2}}>({tagCounts[tag]})</span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            <div className="about-section">
              <div className="about-inner">
                <div className="about-tag">{t.aboutTag}</div>
                <div className="about-title">{t.aboutTitle}</div>
                <p className="about-text">{t.aboutText}</p>
                <a href="https://www.instagram.com/medellinvibra.co/" target="_blank" rel="noopener noreferrer" style={{display:'inline-flex', alignItems:'center', gap:8, marginTop:20, background:'linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)', color:'white', padding:'10px 20px', borderRadius:100, fontWeight:700, fontSize:14, textDecoration:'none', fontFamily:'var(--font-body)'}}>
                  {t.followUs}
                </a>
              </div>
            </div>

            <div style={{
              background: "linear-gradient(90deg, var(--dark) 0%, #2a2016 100%)",
              borderRadius: 12,
              padding: "16px 20px",
              margin: "16px auto",
              maxWidth: 1080,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 14,
              justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "1 1 300px", minWidth: 0 }}>
                <Megaphone size={22} style={{ color: "var(--gold)", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "white" }}>{t.organizerBannerTitle}</div>
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)", marginTop: 2 }}>{t.organizerBannerText}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  trackEvent({ action: "click_publicar_evento", category: "Conversión", label: "banner_home" });
                  if (user) setShowCreate(true);
                  else { localStorage.setItem("pendingCreate", "1"); setAuthTab("register"); setShowAuth(true); }
                }}
                style={{ background: "var(--gold)", color: "white", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", fontSize: 14, flexShrink: 0 }}
              >
                {t.organizerBannerBtn}
              </button>
            </div>

            {renderProveedorDestacado()}

            <div style={{
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderLeft: "4px solid var(--gold)",
              borderRadius: 12,
              padding: "16px 20px",
              margin: "16px auto",
              maxWidth: 1080,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 14,
              justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "1 1 300px", minWidth: 0 }}>
                <Store size={22} style={{ color: "var(--gold-text)", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>{t.vendorBannerTitle}</div>
                  <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>{t.vendorBannerText}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  trackEvent({ action: "click_banner_proveedores", category: "Conversión", label: "banner_home" });
                  navigate("/proveedores");
                }}
                style={{ background: "var(--gold)", color: "white", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", fontSize: 14, flexShrink: 0 }}
              >
                {t.vendorBannerBtn}
              </button>
            </div>

            {(() => {
              const today = new Date(); today.setHours(0,0,0,0);
              const day = today.getDay();
              const diffToFri = (5 - day + 7) % 7;
              const fri = new Date(today);
              if (day === 6 || day === 0) {
                fri.setDate(today.getDate() - (day === 0 ? 1 : 0));
              } else {
                fri.setDate(today.getDate() + diffToFri);
              }
              const sun = new Date(fri); sun.setDate(fri.getDate() + (day === 0 ? 0 : 2));
              const friStr = fri.toISOString().split('T')[0];
              const sunStr = sun.toISOString().split('T')[0];
              const findeEvents = events.filter(e =>
                e.fechaReal <= sunStr && (e.fechaFin || e.fechaReal) >= friStr
              ).slice(0, 6);
              if (findeEvents.length === 0) return null;
              const label = (day === 6 || day === 0) ? t.weekendThisLabel : t.weekendNextLabel;
              const planLabel = (findeEvents.length !== 1 ? t.weekendPlanPlural : t.weekendPlanSingular).replace("{N}", findeEvents.length);
              return (
                <div className="desktop-only" style={{background:'linear-gradient(135deg, #1a1a1a, #2a2020)', padding:'32px 24px', borderBottom:'1px solid var(--border)'}}>
                  <div style={{maxWidth:1200, margin:'0 auto'}}>
                    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20}}>
                      <div>
                        <div style={{fontFamily:'var(--font-display)', fontSize:28, color:'white', letterSpacing:0.5}}>
                          <PartyPopper size={22} style={{display:'inline', verticalAlign:'-3px', marginRight:8, color:'var(--gold)'}} /><span style={{color:'var(--gold)'}}>{label}</span>
                        </div>
                        <div style={{fontSize:13, color:'rgba(255,255,255,0.5)', marginTop:4}}>
                          {planLabel}
                        </div>
                      </div>
                      <button onClick={() => setActiveDateFilter("FinDeSemana")}
                        style={{background:'rgba(200,134,10,0.2)', border:'1px solid rgba(200,134,10,0.4)', color:'var(--gold)', borderRadius:100, padding:'8px 16px', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'var(--font-body)', whiteSpace:'nowrap'}}>
                        {t.weekendSeeAll}
                      </button>
                    </div>
                    <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))', gap:12}}>
                      {findeEvents.map(ev => {
                        const cfg = getCatConfig(ev.cat);
                        return (
                          <Link key={ev.id} to={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
                            onClick={(e) => handleCardLinkClick(e, () => { setSelectedEvent(ev); trackEvent({ action: "ver_detalle_evento", category: "Interaccion", label: ev.title }); })}
                            style={{display:'block', color:'inherit', textDecoration:'none', borderRadius:16, overflow:'hidden', cursor:'pointer', position:'relative', aspectRatio:'3/4', background:`linear-gradient(135deg, ${cfg.color}33, ${cfg.color}66)`}}
                            onMouseEnter={e=>e.currentTarget.style.transform='scale(1.02)'}
                            onMouseLeave={e=>e.currentTarget.style.transform='scale(1)'}
                          >
                            {ev.imageUrl && <img src={ev.imageUrl} alt={ev.title} style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover'}} />}
                            <div style={{position:'absolute', inset:0, background:'linear-gradient(to top, rgba(0,0,0,0.85) 40%, transparent 70%)'}} />
                            <div style={{position:'absolute', top:10, left:10, background:cfg.color, color:'white', padding:'3px 10px', borderRadius:100, fontSize:10, fontWeight:700}}>{t[CAT_LABEL_KEY[ev.cat]] || ev.cat}</div>
                            {esGratis(ev.price) && <div style={{position:'absolute', top:10, right:10, background:'#059669', color:'white', padding:'3px 10px', borderRadius:100, fontSize:10, fontWeight:700}}>Gratis</div>}
                            <div style={{position:'absolute', bottom:0, left:0, right:0, padding:'14px 12px'}}>
                              <div style={{fontWeight:700, fontSize:13, color:'white', lineHeight:1.3, marginBottom:4, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden'}}>{ev.title}</div>
                              <div style={{fontSize:11, color:'rgba(255,255,255,0.7)'}}>{ev.date}</div>
                              <div style={{fontSize:11, color:'rgba(255,255,255,0.6)', marginTop:2, display:'flex', alignItems:'center', gap:3}}><MapPin size={10} />{ev.place?.split(',')[0]}</div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const today = new Date(); today.setHours(0,0,0,0);
              const todayStr = today.toISOString().split('T')[0];
              const endOfWeek = new Date(today); endOfWeek.setDate(today.getDate() + 7);
              const endOfWeekStr = endOfWeek.toISOString().split('T')[0];
              const weekEvents = events.filter(e => e.fechaReal <= endOfWeekStr && (e.fechaFin || e.fechaReal) >= todayStr).slice(0, 4);
              if (weekEvents.length === 0) return null;
              return (
                <div className="desktop-only" style={{background:'white', padding:'32px 24px', borderBottom:'1px solid var(--border)'}}>
                  <div style={{maxWidth:1200, margin:'0 auto'}}>
                    <div className="section-header">
                      <div className="section-title">{t.estaSemanaTitle}<span>{t.estaSemanaTitleSpan}</span></div>
                      <span className="section-link" onClick={() => setActiveDateFilter("EstaSemana")}>{t.estaSemanaCount.replace("{N}", weekEvents.length)}</span>
                    </div>
                    <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(240px, 1fr))', gap:16}}>
                      {weekEvents.map(ev => (
                        <Link key={ev.id} to={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
                          onClick={(e) => handleCardLinkClick(e, () => { setSelectedEvent(ev); trackEvent({ action: "ver_detalle_evento", category: "Interaccion", label: ev.title }); })}
                          style={{display:'flex', color:'inherit', textDecoration:'none', gap:12, alignItems:'center', background:'var(--surface2)', borderRadius:12, padding:12, cursor:'pointer', border:'1px solid var(--border)', transition:'all 0.2s'}}
                          onMouseEnter={e=>e.currentTarget.style.borderColor='var(--gold)'}
                          onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}
                        >
                          <div style={{width:48, height:48, borderRadius:10, backgroundImage:`url(${ev.imageUrl || getCatConfig(ev.cat).img})`, backgroundSize:'cover', backgroundPosition:'center', flexShrink:0}} />
                          <div style={{overflow:'hidden'}}>
                            <div style={{fontWeight:600, fontSize:13, lineHeight:1.3, marginBottom:2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{ev.title}</div>
                            <div style={{fontSize:12, color:'var(--muted)'}}>{ev.date}</div>
                            <div style={{fontSize:12, color:'var(--gold-text)', fontWeight:700}}>{formatPriceLabel(ev.price)}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="main">
              {!rediseno2027 && activeFilter === "Todos" && !search && featuredEvent && (
                <div className="desktop-only">
                  <div className="section-header"><div className="section-title">{t.featuredTitle} <span>{t.featuredTitleSpan}</span></div></div>
                  <Link className="featured-card" to={`${langPrefix}/evento/${slugify(featuredEvent.title)}-${featuredEvent.id}`}
                    onClick={(e) => handleCardLinkClick(e, () => { setSelectedEvent(featuredEvent); trackEvent({ action: "ver_detalle_destacado", category: "Interaccion", label: featuredEvent.title }); })}
                    style={{display:'block', color:'inherit', textDecoration:'none'}}>
                    <div className="featured-bg" style={{backgroundImage: `url(${getCatConfig(featuredEvent.cat).img})`, backgroundSize:'cover', backgroundPosition:'center'}} />
                    <div className="featured-overlay" />
                    <div className="featured-content">
                      <span className="featured-badge">{t.featuredBadge}</span>
                      <div className="featured-title">{featuredEvent.title}</div>
                      <div className="featured-meta" style={{display:'flex', flexWrap:'wrap', alignItems:'center', gap:'6px 16px'}}>
                        <span style={{display:'inline-flex', alignItems:'center', gap:5}}><Calendar size={13} />{featuredEvent.date}</span>
                        {featuredEvent.time && featuredEvent.time !== "Por confirmar" && <span style={{display:'inline-flex', alignItems:'center', gap:5}}><Clock size={13} />{featuredEvent.time}</span>}
                        <span style={{display:'inline-flex', alignItems:'center', gap:5}}><MapPin size={13} />{featuredEvent.place}</span>
                      </div>
                      <div className="featured-actions">
                        <button className="featured-price" onClick={e=>{e.stopPropagation();e.preventDefault();setSelectedEvent(featuredEvent);}}>{featuredEvent.price === "Gratis" ? "Ver evento · Gratis" : featuredEvent.price === "Con cobro" ? "Reservar entradas" : `Reservar · ${featuredEvent.price}`}</button>
                        <button className="featured-save" onClick={e=>{e.stopPropagation();e.preventDefault();toggleSave(featuredEvent.id);}}><Heart size={14} fill={saved.includes(featuredEvent.id) ? "#E8353A" : "none"} style={{marginRight:6, verticalAlign:'-2px'}} />{(saved.includes(featuredEvent.id) ? t.saved : t.save).replace("❤️ ","").replace("🤍 ","")}<span style={{opacity:0.75, marginLeft:5}}>· {favoritesCounts[featuredEvent.id] || 0}</span></button>
                      </div>
                    </div>
                  </Link>
                </div>
              )}

              {zonaPageConfig && (
                <div style={{marginBottom:24}}>
                  <h2 style={{fontFamily:'var(--font-display)', fontSize:24, letterSpacing:0.5, color:'var(--text)', marginBottom:8}}>{zonaPageConfig.heading}</h2>
                  <p style={{fontSize:15, lineHeight:1.6, color:'var(--muted)', maxWidth:720}}>{zonaPageConfig.intro}</p>
                </div>
              )}

              <div className="section-header" ref={resultsRef}>
                <div className="section-title">{search ? `Resultados para "${search}"` : activeFilter === "Todos" ? <>{t.allEvents} <span>{t.allEventsSpan}</span></> : <span>{activeFilter}</span>}</div>
                <div style={{display:'flex', alignItems:'center', gap:12}}>
                  <span className="section-link">{(displayList.length !== 1 ? t.eventsFoundPlural : t.eventsFoundSingular).replace("{N}", displayList.length)}</span>
                  <div style={{display:'flex', gap:4, background:'var(--surface2)', borderRadius:8, padding:3, border:'1px solid var(--border)'}}>
                    <button onClick={()=>setViewMode("grid")} style={{padding:'4px 8px', borderRadius:6, border:'none', cursor:'pointer', background: viewMode==="grid" ? 'var(--gold)' : 'none', color: viewMode==="grid" ? 'white' : 'var(--muted)', fontSize:14}}>⊞</button>
                    <button onClick={()=>setViewMode("list")} style={{padding:'4px 8px', borderRadius:6, border:'none', cursor:'pointer', background: viewMode==="list" ? 'var(--gold)' : 'none', color: viewMode==="list" ? 'white' : 'var(--muted)', fontSize:14}}>☰</button>
                  </div>
                </div>
              </div>

              {relajado && !loading && (
                <div style={{background:'var(--surface2)', border:'1px solid var(--border)', borderLeft:'4px solid var(--gold)', borderRadius:12, padding:'14px 18px', marginBottom:20}}>
                  <div style={{fontSize:14, color:'var(--muted)'}}>
                    No hay eventos {FILTER_DIMENSIONS.filter(d => relajado.dropped.includes(d) || relajado.kept.includes(d)).map(describeDimension).filter(Boolean).join(" ")}.
                  </div>
                  <div style={{fontSize:15, fontWeight:600, color:'var(--text)', marginTop:2}}>
                    Aflojamos {relajado.dropped.map(describeDimension).filter(Boolean).join(" y ")}
                    {relajado.kept.length > 0 ? ` — estos son los ${relajado.events.length} ${relajado.kept.map(describeDimension).filter(Boolean).join(" ")} que sí encontramos.` : ` — estos son los ${relajado.events.length} eventos que sí encontramos.`}
                  </div>
                </div>
              )}
              {loading ? (
                <div style={{textAlign:'center',padding:'60px 0',color:'var(--muted)'}}>
                  <div style={{fontSize:32,marginBottom:12}}>⏳</div>
                  <div style={{fontSize:16}}>{t.loading}</div>
                </div>
              ) : displayList.length === 0 ? (
                <div style={{textAlign:'center',padding:'60px 0',color:'var(--muted)'}}>
                  <div style={{marginBottom:12}}><Search size={44} strokeWidth={1.5} /></div>
                  <div style={{fontSize:16}}>{search ? t.noEventsSearch.replace("{term}", search) : t.noEvents}</div>
                </div>
              ) : viewMode === "grid" ? (
                <div className="events-grid">
                  {displayList.map(ev => (
                    <Link key={ev.id} className="event-card" to={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
                      onClick={(e) => handleCardLinkClick(e, () => { setSelectedEvent(ev); trackEvent({ action: "ver_detalle_evento", category: "Interaccion", label: ev.title }); })}
                      style={{display:'block', color:'inherit', textDecoration:'none'}}>
                      <div className="event-card-img" style={{backgroundImage: `url(${ev.imageUrl || getCatConfig(ev.cat).img})`, backgroundSize:'cover', backgroundPosition:'center'}}>
                        <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,0.35)'}} />
                        <span className="event-card-cat" style={{zIndex:1}}>{t[CAT_LABEL_KEY[ev.cat]] || ev.cat}</span>
                        {(() => {
                          const effTag = getEffectiveTag(ev);
                          if (!effTag) return null;
                          const cfg = TAGS_CONFIG[effTag];
                          return <span style={{position:'absolute',top:12,right:12,background:cfg?.color||'var(--red)',color:'white',padding:'3px 8px',borderRadius:'100px',fontSize:'10px',fontWeight:700,zIndex:1}}>{tagDisplayLabel(effTag, ev, t)}</span>;
                        })()}
                      </div>
                      <div className="event-card-body">
                        <div className="event-card-title">{ev.title}</div>
                        <div className="event-card-info">
                          <div className="event-card-info-row"><Calendar size={13} color="var(--muted)" /> {getDisplayDate(ev)}{ev.time ? ` · ${ev.time}` : ''}{ev.recurrencia && <span style={{marginLeft:4, fontSize:10, background:'rgba(200,134,10,0.15)', color:'var(--gold-text)', padding:'1px 6px', borderRadius:100, fontWeight:700}}>🔄 {ev.recurrencia}</span>}</div>
                          <div className="event-card-info-row"><MapPin size={13} color="var(--muted)" /> {ev.place}</div>
                          {cercaDeMi && miUbicacion && ev.lat != null && ev.lng != null && (
                            <div className="event-card-info-row" style={{color:'var(--gold-text)', fontWeight:700}}>📍 {distanciaKm(miUbicacion.lat, miUbicacion.lng, ev.lat, ev.lng).toFixed(1)} km de ti</div>
                          )}
                        </div>
                        {ev.organizerName && (
                          // No es <Link> a propósito: esta tarjeta completa ya es un
                          // <a> real (arriba), y HTML no permite anidar <a> — React lo
                          // rechaza con un error de hidratación. Mismo destino y
                          // stopPropagation de siempre, solo que la navegación se
                          // dispara a mano en vez de vía href.
                          <span role="link" tabIndex={0} className="event-card-organizer" style={{cursor:'pointer'}}
                            onClick={e => { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizerName }); navigate(`${langPrefix}/organizador/${slugify(ev.organizerName)}`); }}
                            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizerName }); navigate(`${langPrefix}/organizador/${slugify(ev.organizerName)}`); } }}>
                            Por {ev.organizerName}
                          </span>
                        )}
                        <div className="event-card-footer">
                          <div className={`event-card-price ${esGratis(ev.price)?"free":""}`}>{formatPriceLabel(ev.price)}</div>
                          <div style={{display:'flex',gap:6,position:'relative'}}>
                            {isAdmin && (
                              <>
                                <button className="btn-reserve" style={{color:'var(--gold-text)',borderColor:'rgba(200,134,10,0.3)',fontSize:11}} onClick={e=>{e.stopPropagation();e.preventDefault();setAdminTagPicker(adminTagPicker===ev.id?null:ev.id);}}><Tag size={11} style={{marginRight:3, verticalAlign:'-1px'}} />Tag</button>
                                {adminTagPicker === ev.id && (
                                  <div className="admin-tag-picker" onClick={e=>{e.stopPropagation();e.preventDefault();}}>
                                    <div style={{fontSize:11,color:'var(--muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:'0.5px',marginBottom:6,padding:'0 4px'}}>Asignar tag</div>
                                    {ADMIN_TAGS.map(tag => {
                                      const cfg = TAGS_CONFIG[tag];
                                      return (
                                        <div key={tag} className="admin-tag-option" onClick={()=>handleAdminSetTag(ev.id, ev.tag===tag ? null : tag)}>
                                          <span>{cfg.emoji}</span>
                                          <span style={{color: cfg.color}}>{tag}</span>
                                          {ev.tag === tag && <span style={{marginLeft:'auto',color:'var(--green)'}}>✓</span>}
                                        </div>
                                      );
                                    })}
                                    {ev.tag && <div className="admin-tag-option" style={{color:'var(--muted)'}} onClick={()=>handleAdminSetTag(ev.id,null)}>✕ Quitar tag</div>}
                                  </div>
                                )}
                                <button className="btn-reserve" style={{color:'var(--red)',borderColor:'rgba(232,53,58,0.3)'}} onClick={e=>handleDeleteEvent(ev.id,e)}><Trash2 size={14} /></button>
                              </>
                            )}
                            <button className="btn-reserve" style={{display:'inline-flex', alignItems:'center', gap:5}} onClick={e=>{e.stopPropagation();e.preventDefault();toggleSave(ev.id);}}><Heart size={13} fill={saved.includes(ev.id) ? "#E8353A" : "none"} color={saved.includes(ev.id) ? "#E8353A" : "currentColor"} />{(saved.includes(ev.id) ? t.saved : t.save).replace("❤️ ","").replace("🤍 ","")} <span style={{opacity:0.7}}>· {favoritesCounts[ev.id] || 0}</span></button>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div style={{display:'flex', flexDirection:'column', gap:12, marginBottom:48}}>
                  {displayList.map(ev => (
                    <Link key={ev.id} to={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
                      onClick={(e) => handleCardLinkClick(e, () => { setSelectedEvent(ev); trackEvent({ action: "ver_detalle_evento", category: "Interaccion", label: ev.title }); })}
                      style={{display:'flex', color:'inherit', textDecoration:'none', gap:16, alignItems:'center', background:'white', borderRadius:14, padding:14, cursor:'pointer', border:'1px solid var(--border)', boxShadow:'0 2px 8px rgba(0,0,0,0.06)', transition:'all 0.2s'}}
                      onMouseEnter={e=>e.currentTarget.style.borderColor='var(--gold)'}
                      onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}
                    >
                      <div style={{width:72, height:72, borderRadius:12, backgroundImage:`url(${ev.imageUrl || getCatConfig(ev.cat).img})`, backgroundSize:'cover', backgroundPosition:'center', flexShrink:0, position:'relative'}}>
                        <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,0.2)',borderRadius:12}} />
                      </div>
                      <div style={{flex:1, overflow:'hidden'}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8}}>
                          <div style={{fontWeight:700, fontSize:15, lineHeight:1.3}}>{ev.title}</div>
                          <div className={`event-card-price ${esGratis(ev.price)?"free":""}`} style={{flexShrink:0, fontSize:13}}>{formatPriceLabel(ev.price)}</div>
                        </div>
                        <div style={{fontSize:12, color:'var(--muted)', marginTop:4, display:'flex', gap:12, flexWrap:'wrap'}}>
                          <span><Calendar size={11} style={{display:'inline',marginRight:3}} />{getDisplayDate(ev)}{ev.recurrencia && <span style={{marginLeft:4, fontSize:10, color:'var(--gold-text)', fontWeight:700}}>🔄</span>}</span>
                          <span><MapPin size={11} style={{display:'inline',marginRight:3}} />{ev.place}</span>
                        </div>
                        <div style={{marginTop:6, display:'flex', gap:6, alignItems:'center'}}>
                          <span style={{background:'var(--surface2)', padding:'2px 8px', borderRadius:100, fontSize:11, color:'var(--muted)', fontWeight:600}}>{t[CAT_LABEL_KEY[ev.cat]] || ev.cat}</span>
                          {(() => {
                            const effTag = getEffectiveTag(ev);
                            if (!effTag) return null;
                            const cfg = TAGS_CONFIG[effTag];
                            return <span style={{background:cfg?.color||'var(--red)', padding:'2px 8px', borderRadius:100, fontSize:11, color:'white', fontWeight:700}}>{tagDisplayLabel(effTag, ev, t)}</span>;
                          })()}
                          {ev.organizerName && (
                            // No es <Link> a propósito: esta tarjeta completa ya es un
                            // <a> real (arriba), y HTML no permite anidar <a> — React
                            // lo rechaza con un error de hidratación. Mismo destino y
                            // stopPropagation de siempre, solo que la navegación se
                            // dispara a mano en vez de vía href.
                            <span role="link" tabIndex={0} style={{fontSize:11, color:'var(--muted)', textDecoration:'none', cursor:'pointer'}}
                              onClick={e => { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizerName }); navigate(`${langPrefix}/organizador/${slugify(ev.organizerName)}`); }}
                              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizerName }); navigate(`${langPrefix}/organizador/${slugify(ev.organizerName)}`); } }}>
                              Por {ev.organizerName}
                            </span>
                          )}
                        </div>
                      </div>
                      <button className="btn-reserve" style={{flexShrink:0, display:'inline-flex', alignItems:'center', gap:4}} onClick={e=>{e.stopPropagation();e.preventDefault();toggleSave(ev.id);}}><Heart size={15} fill={saved.includes(ev.id) ? "#E8353A" : "none"} color={saved.includes(ev.id) ? "#E8353A" : "currentColor"} /><span style={{fontSize:12, opacity:0.7}}>{favoritesCounts[ev.id] || 0}</span></button>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            </>)}

            <div style={{background:'linear-gradient(135deg, #1a1a1a, #2a1a00)', padding:'32px 24px', borderTop:'1px solid var(--border)', borderBottom:'1px solid var(--border)'}}>
              <div style={{maxWidth:1200, margin:'0 auto'}}>
                <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20}}>
                  <div>
                    <div style={{fontFamily:'var(--font-display)', fontSize:28, color:'white', letterSpacing:0.5}}>
                      <MapPin size={24} style={{display:'inline', verticalAlign:'-3px', marginRight:8, color:'var(--gold)'}} />{t.lugaresTitle}<span style={{color:'var(--gold)'}}>{t.lugaresTitleSpan}</span>
                    </div>
                    <div style={{fontSize:13, color:'rgba(255,255,255,0.5)', marginTop:4}}>{t.lugaresSubtitle}</div>
                  </div>
                </div>
                <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:12}}>
                  {[
                    {name:"Teatro Pablo Tobón Uribe", Icon:Drama, maps:"https://maps.google.com/?q=Teatro+Pablo+Tobon+Uribe+Medellin"},
                    {name:"La Macarena", Icon:Music, maps:"https://maps.google.com/?q=La+Macarena+Medellin"},
                    {name:"Parque Norte", Icon:FerrisWheel, maps:"https://maps.google.com/?q=Parque+Norte+Medellin"},
                    {name:"Plaza Mayor", Icon:Landmark, maps:"https://maps.google.com/?q=Plaza+Mayor+Medellin"},
                    {name:"Teatro Metropolitano", Icon:Music4, maps:"https://maps.google.com/?q=Teatro+Metropolitano+Medellin"},
                    {name:"Estadio Atanasio Girardot", Icon:Trophy, maps:"https://maps.google.com/?q=Estadio+Atanasio+Girardot+Medellin"},
                    {name:"Parque Explora", Icon:Telescope, maps:"https://maps.google.com/?q=Parque+Explora+Medellin"},
                    {name:"El Tesoro Parque Comercial", Icon:ShoppingBag, maps:"https://maps.google.com/?q=El+Tesoro+Parque+Comercial+Medellin"},
                    {name:"City Hall El Rodeo", Icon:Mic, maps:"https://maps.google.com/?q=City+Hall+El+Rodeo+Medellin"},
                    {name:"MAMM — Museo de Arte Moderno", Icon:Palette, maps:"https://maps.google.com/?q=MAMM+Museo+Arte+Moderno+Medellin"},
                  ].map(lugar => (
                    <a key={lugar.name} href={lugar.maps} target="_blank" rel="noopener noreferrer" style={{display:'flex', flexDirection:'column', alignItems:'center', gap:8, background:'rgba(255,255,255,0.06)', borderRadius:14, padding:'16px 12px', textDecoration:'none', border:'1px solid rgba(255,255,255,0.08)', transition:'all 0.2s', textAlign:'center'}}
                      onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--gold)';e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.background='rgba(255,255,255,0.1)';}}
                      onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(255,255,255,0.08)';e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.background='rgba(255,255,255,0.06)';}}
                    >
                      <lugar.Icon size={26} color="var(--gold)" strokeWidth={1.75} />
                      <span style={{fontSize:12, fontWeight:600, color:'white', lineHeight:1.3}}>{lugar.name}</span>
                      <span style={{fontSize:11, color:'var(--gold)'}}>Ver en mapa ↗</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === "saved" && (
          <div className="main" style={{paddingTop:32}}>
            <div className="section-header">
              <div className="section-title">{t.mySaved} <span>{t.mySavedSpan}</span></div>
              <span className="section-link">{saved.length} {t.allEventsSpan.toLowerCase()}</span>
            </div>
            {!user ? (
              <div style={{textAlign:'center',padding:'80px 0',color:'var(--muted)'}}>
                <div style={{fontSize:48,marginBottom:12}}>🔐</div>
                <div style={{fontSize:16,marginBottom:16}}>{t.loginToSave}</div>
                <button className="btn-primary" onClick={()=>{setAuthTab("login");setShowAuth(true);}}>{t.login}</button>
              </div>
            ) : saved.length === 0 ? (
              <div style={{textAlign:'center',padding:'80px 0',color:'var(--muted)'}}>
                <div style={{fontSize:48,marginBottom:12}}>🤍</div>
                <div style={{fontSize:16}}>{t.noSaved}</div>
              </div>
            ) : (
              <div className="events-grid">
                {events.filter(e=>saved.includes(e.id)).map(ev => (
                  <Link key={ev.id} className="event-card" to={`${langPrefix}/evento/${slugify(ev.title)}-${ev.id}`}
                    onClick={(e) => handleCardLinkClick(e, () => setSelectedEvent(ev))}
                    style={{display:'block', color:'inherit', textDecoration:'none'}}>
                    <div className="event-card-img" style={{backgroundImage: `url(${ev.imageUrl || getCatConfig(ev.cat).img})`, backgroundSize:'cover', backgroundPosition:'center'}}>
                      <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,0.35)'}} />
                      <span className="event-card-cat" style={{zIndex:1}}>{t[CAT_LABEL_KEY[ev.cat]] || ev.cat}</span>
                    </div>
                    <div className="event-card-body">
                      <div className="event-card-title">{ev.title}</div>
                      <div className="event-card-info">
                        <div className="event-card-info-row"><Calendar size={13} color="var(--muted)" /> {getDisplayDate(ev)}</div>
                        <div className="event-card-info-row"><MapPin size={13} color="var(--muted)" /> {ev.place}</div>
                      </div>
                      {ev.organizerName && (
                        // No es <Link> a propósito: esta tarjeta completa ya es un <a>
                        // real (arriba), y HTML no permite anidar <a> — React lo
                        // rechaza con un error de hidratación. Mismo destino y
                        // stopPropagation de siempre, solo que la navegación se
                        // dispara a mano en vez de vía href.
                        <span role="link" tabIndex={0} className="event-card-organizer" style={{cursor:'pointer'}}
                          onClick={e => { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizerName }); navigate(`${langPrefix}/organizador/${slugify(ev.organizerName)}`); }}
                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizerName }); navigate(`${langPrefix}/organizador/${slugify(ev.organizerName)}`); } }}>
                          Por {ev.organizerName}
                        </span>
                      )}
                      <div className="event-card-footer">
                        <div className={`event-card-price ${esGratis(ev.price)?"free":""}`}>{formatPriceLabel(ev.price)}</div>
                        <button className="btn-reserve" onClick={e=>{e.stopPropagation();e.preventDefault();setSelectedEvent(ev);}}>{t.viewDetail}</button>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && (
          <div className="main" style={{paddingTop:48,textAlign:'center'}}>
            {!user ? (
              <div>
                <div style={{marginBottom:16}}><User size={56} strokeWidth={1.25} /></div>
                <div style={{color:'var(--muted)',marginBottom:24}}>{t.loginToSave}</div>
                <button className="btn-primary" onClick={()=>{setAuthTab("login");setShowAuth(true);}}>{t.login}</button>
              </div>
            ) : (
              <>
                <div style={{width:72,height:72,borderRadius:'50%',background:'var(--gold)',color:'var(--dark)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:28,fontWeight:700,margin:'0 auto 16px'}}>{getUserInitial()}</div>
                <div style={{fontFamily:'var(--font-display)',fontSize:28,marginBottom:4}}>{getUserName().toUpperCase()}</div>
                <div style={{color:'var(--muted)',marginBottom:32,fontSize:14}}>{user.email}</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,maxWidth:300,margin:'0 auto 32px'}}>
                  {[[t.eventsAttended,"12"],[t.eventsSaved,String(saved.length)],[t.eventsCreated,"3"],[t.reviews,"8"]].map(([l,v])=>(
                    <div key={l} style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:14,padding:'16px 12px'}}>
                      <div style={{fontFamily:'var(--font-display)',fontSize:28,color:'var(--gold-text)'}}>{v}</div>
                      <div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>{l}</div>
                    </div>
                  ))}
                </div>
                <button className="btn-ghost" onClick={handleLogout}>{t.closeSession}</button>
              </>
            )}
          </div>
        )}

        {activeTab === "map" && (
          <div style={{flex:1, display:'flex', flexDirection:'column', minHeight:0, height:'calc(100vh - 120px)'}}>
            <div style={{background:'white', borderBottom:'1px solid var(--border)', padding:'12px 16px', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0}}>
              <div>
                <div style={{fontFamily:'var(--font-display)', fontSize:22, color:'var(--text)'}}>Mapa de <span style={{color:'#8F5F05'}}>Eventos</span></div>
                <div style={{fontSize:12, color:'var(--muted)', marginTop:1}}>{filtered.length} eventos · {activeFilter !== "Todos" ? activeFilter : "todas las categorías"}{activeZona !== "Todas" ? ` · ${activeZona}` : ""}</div>
              </div>
              {geoLoading && (
                <div style={{display:'flex', alignItems:'center', gap:6, background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:100, padding:'6px 12px'}}>
                  <div style={{width:8,height:8,borderRadius:'50%',background:'var(--gold)',animation:'pulse 1s infinite'}} />
                  <span style={{fontSize:11, fontWeight:600, color:'var(--muted)'}}>Cargando {geoProgress.done}/{geoProgress.total}</span>
                </div>
              )}
            </div>

            <div style={{background:'white', padding:'8px 16px', display:'flex', gap:6, overflowX:'auto', flexShrink:0, borderBottom:'1px solid var(--border)'}}>
              {CATS.map(c => (
                <button key={c} className={`filter-chip ${activeFilter===c?"active":""}`} style={{fontSize:12,padding:'5px 12px'}} onClick={() => setActiveFilter(c)}>{c}</button>
              ))}
            </div>

            <div className="map-container" style={{flex:1, position:'relative', height:'calc(100vh - 200px)'}}>
              <div ref={mapRef} className="map-wrap" style={{height:'100%', width:'100%', minHeight:'400px'}} />
              {!geoLoading && markerCount === 0 && filtered.length > 0 && (
                <div style={{position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:999, pointerEvents:'none'}}>
                  <div style={{background:'white', border:'1px solid var(--border)', borderRadius:16, padding:'20px 28px', textAlign:'center', boxShadow:'0 4px 20px rgba(0,0,0,0.1)'}}>
                    <div style={{marginBottom:8}}><MapIcon size={30} color="#8F5F05" /></div>
                    <div style={{fontWeight:700, marginBottom:4}}>Geocodificando ubicaciones</div>
                    <div style={{fontSize:13, color:'var(--muted)'}}>Los pins aparecerán en unos segundos…</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "admin" && isAdmin && (
          <div className="admin-panel">
            <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', paddingBottom:4}}>
              <div style={{fontFamily:'var(--font-display)', fontSize:28, color:'var(--text)'}}>
                Panel <span style={{color:'var(--gold-text)'}}>Admin</span>
              </div>
              <button onClick={()=>{fetchPendingEvents();fetchEvents();}} style={{background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:8,padding:'6px 12px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'var(--font-body)'}}>
                🔄 Actualizar
              </button>
            </div>

            <div style={{display:'flex', gap:8, background:'var(--surface2)', borderRadius:12, padding:4}}>
              {[["pending","⏳ Pendientes", pendingEvents.length],["approved","✅ Aprobados", events.length],["stats","📊 Stats", null],["crecimiento","📈 Crecimiento", null]].map(([key,label,count])=>(
                <button key={key} onClick={()=>{ setAdminSection(key); if(key==='stats') { fetchAdminStats(); fetchOrgClicks(orgClicksRange); } }}
                  style={{flex:1, padding:'8px', borderRadius:9, border:'none', fontFamily:'var(--font-body)', fontWeight:700, fontSize:13, cursor:'pointer',
                    background: adminSection===key ? 'var(--surface)' : 'transparent',
                    color: adminSection===key ? 'var(--text)' : 'var(--muted)',
                    boxShadow: adminSection===key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                  }}>
                  {label} {count !== null && <span style={{background: key==='pending' && count>0 ? 'var(--red)' : 'var(--surface2)', color: key==='pending' && count>0 ? 'white' : 'var(--muted)', borderRadius:100, padding:'1px 7px', fontSize:11}}>{count}</span>}
                </button>
              ))}
            </div>

            {adminSection === "pending" && (
              pendingEvents.length === 0
                ? <div style={{textAlign:'center', padding:'48px 0', color:'var(--muted)'}}>
                    <div style={{marginBottom:12}}><PartyPopper size={44} strokeWidth={1.5} /></div>
                    <div style={{fontWeight:700, marginBottom:4}}>Sin eventos pendientes</div>
                    <div style={{fontSize:13}}>Todo está al día</div>
                  </div>
                : pendingEvents.map(ev => (
                  <div key={ev.id} className="admin-event-row">
                    <div className="admin-event-row-img" style={{backgroundImage: ev.image_url ? `url(${ev.image_url})` : 'none'}}>
                      {!ev.image_url && (ev.emoji || "📅")}
                    </div>
                    <div className="admin-event-row-info">
                      <div className="admin-event-row-title">{ev.title}</div>
                      <div className="admin-event-row-meta">
                        📅 {ev.date} · 📍 {ev.place}<br/>
                        💰 {ev.price} · 🏷️ {ev.category}<br/>
                        {ev.organizer_name && `👤 ${ev.organizer_name}`}
                        {ev.organizer_contact && ` · ${ev.organizer_contact}`}
                      </div>
                      {ev.description && <div style={{fontSize:12, color:'var(--muted)', marginBottom:8, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden'}}>{ev.description}</div>}
                      <div className="admin-event-row-actions">
                        <button className="admin-btn-approve" onClick={()=>handleApprove(ev.id)}>✅ Aprobar</button>
                        <button className="admin-btn-reject" onClick={()=>handleReject(ev.id)}>✗ Rechazar</button>
                        {ev.ticket_link && <a href={ev.ticket_link} target="_blank" rel="noopener noreferrer" style={{fontSize:12,color:'var(--gold-text)',fontWeight:600,textDecoration:'none',padding:'6px 0'}}>🔗 Ver link</a>}
                      </div>
                    </div>
                  </div>
                ))
            )}

            {adminSection === "approved" && (
              events.map(ev => (
                <div key={ev.id} className="admin-event-row">
                  <div className="admin-event-row-img" style={{backgroundImage: ev.imageUrl ? `url(${ev.imageUrl})` : 'none'}}>
                    {!ev.imageUrl && (ev.emoji || "📅")}
                  </div>
                  <div className="admin-event-row-info">
                    <div className="admin-event-row-title">{ev.title}</div>
                    <div className="admin-event-row-meta">📅 {ev.date} · 📍 {ev.place} · 💰 {ev.price}</div>
                    <div className="admin-event-row-actions">
                      <div style={{position:'relative'}}>
                        <button className="admin-btn-delete" onClick={()=>setAdminTagPicker(adminTagPicker===ev.id?null:ev.id)}>
                          🏷️ {ev.tag || "Sin tag"}
                        </button>
                        {adminTagPicker === ev.id && (
                          <div className="admin-tag-picker" onClick={e=>e.stopPropagation()}>
                            {ADMIN_TAGS.map(tag => {
                              const cfg = TAGS_CONFIG[tag];
                              return (
                                <div key={tag} className="admin-tag-option" onClick={()=>handleAdminSetTag(ev.id, ev.tag===tag ? null : tag)}>
                                  <span>{cfg.emoji}</span>
                                  <span style={{color:cfg.color}}>{tag}</span>
                                  {ev.tag === tag && <span style={{marginLeft:'auto',color:'var(--green)'}}>✓</span>}
                                </div>
                              );
                            })}
                            {ev.tag && <div className="admin-tag-option" style={{color:'var(--muted)'}} onClick={()=>handleAdminSetTag(ev.id,null)}>✕ Quitar tag</div>}
                          </div>
                        )}
                      </div>
                      <button className="admin-btn-delete" onClick={()=>setSelectedEvent(ev)}>👁️ Ver</button>
                      <button className="admin-btn-reject" onClick={e=>handleDeleteEvent(ev.id,e)}>🗑️ Eliminar</button>
                    </div>
                  </div>
                </div>
              ))
            )}

            {adminSection === "crecimiento" && <PanelCrecimiento />}

            {adminSection === "stats" && (
              !adminStats
                ? <div style={{textAlign:'center', padding:'48px 0', color:'var(--muted)'}}>
                    <div style={{fontSize:40, marginBottom:12}}>⏳</div>
                    <div style={{fontWeight:700}}>Cargando estadísticas…</div>
                  </div>
                : <div style={{display:'flex', flexDirection:'column', gap:16}}>

                    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                      {[
                        ["✅ Aprobados", adminStats.byEstado.aprobado, "#059669"],
                        ["⏳ Pendientes", adminStats.byEstado.pendiente, "#D97706"],
                        ["📦 Archivados", adminStats.byEstado.archivado, "#6B7280"],
                        ["📬 Suscriptores", adminStats.totalSubs, "#C8860A"],
                      ].map(([label, value, color]) => (
                        <div key={label} style={{background:'white', border:'1px solid var(--border)', borderRadius:14, padding:'16px', textAlign:'center'}}>
                          <div style={{fontFamily:'var(--font-display)', fontSize:36, color}}>{value}</div>
                          <div style={{fontSize:12, color:'var(--muted)', fontWeight:600, marginTop:2}}>{label}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{background:'white', border:'1px solid var(--border)', borderRadius:14, padding:'16px'}}>
                      <div style={{fontWeight:700, fontSize:13, marginBottom:12, color:'var(--text)'}}>📂 Eventos por categoría</div>
                      {Object.entries(adminStats.byCat).sort((a,b)=>b[1]-a[1]).map(([cat, count]) => {
                        const max = Math.max(...Object.values(adminStats.byCat));
                        const pct = Math.round((count / max) * 100);
                        const color = CAT_CONFIG[cat]?.color || '#C8860A';
                        return (
                          <div key={cat} style={{marginBottom:8}}>
                            <div style={{display:'flex', justifyContent:'space-between', fontSize:12, fontWeight:600, marginBottom:3}}>
                              <span>{cat}</span><span style={{color:'var(--muted)'}}>{count}</span>
                            </div>
                            <div style={{background:'var(--surface2)', borderRadius:100, height:8, overflow:'hidden'}}>
                              <div style={{width:`${pct}%`, height:'100%', background:color, borderRadius:100, transition:'width 0.5s'}} />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{background:'white', border:'1px solid var(--border)', borderRadius:14, padding:'16px'}}>
                      <div style={{fontWeight:700, fontSize:13, marginBottom:12, color:'var(--text)'}}>🗺️ Eventos por zona</div>
                      {Object.entries(adminStats.byZona).sort((a,b)=>b[1]-a[1]).map(([zona, count]) => {
                        const max = Math.max(...Object.values(adminStats.byZona));
                        const pct = Math.round((count / max) * 100);
                        return (
                          <div key={zona} style={{marginBottom:8}}>
                            <div style={{display:'flex', justifyContent:'space-between', fontSize:12, fontWeight:600, marginBottom:3}}>
                              <span>{zona}</span><span style={{color:'var(--muted)'}}>{count}</span>
                            </div>
                            <div style={{background:'var(--surface2)', borderRadius:100, height:8, overflow:'hidden'}}>
                              <div style={{width:`${pct}%`, height:'100%', background:'var(--gold)', borderRadius:100, transition:'width 0.5s'}} />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{background:'white', border:'1px solid var(--border)', borderRadius:14, padding:'16px'}}>
                      <div style={{fontWeight:700, fontSize:13, marginBottom:12, color:'var(--text)'}}>📅 Eventos por mes</div>
                      {Object.entries(adminStats.byMes).sort((a,b)=>a[0].localeCompare(b[0])).map(([mes, count]) => {
                        const max = Math.max(...Object.values(adminStats.byMes));
                        const pct = Math.round((count / max) * 100);
                        const [year, month] = mes.split('-');
                        const label = new Date(parseInt(year), parseInt(month)-1).toLocaleDateString('es-CO', {month:'long', year:'numeric'});
                        return (
                          <div key={mes} style={{marginBottom:8}}>
                            <div style={{display:'flex', justifyContent:'space-between', fontSize:12, fontWeight:600, marginBottom:3}}>
                              <span style={{textTransform:'capitalize'}}>{label}</span><span style={{color:'var(--muted)'}}>{count}</span>
                            </div>
                            <div style={{background:'var(--surface2)', borderRadius:100, height:8, overflow:'hidden'}}>
                              <div style={{width:`${pct}%`, height:'100%', background:'#7C3AED', borderRadius:100, transition:'width 0.5s'}} />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{background:'white', border:'1px solid var(--border)', borderRadius:14, padding:'16px'}}>
                      <div style={{fontWeight:700, fontSize:13, marginBottom:12, color:'var(--text)'}}>👤 Organizadores más activos</div>
                      {adminStats.topOrgs.map(([org, count], i) => (
                        <div key={org} style={{display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom: i < adminStats.topOrgs.length-1 ? '1px solid var(--border)' : 'none'}}>
                          <div style={{width:24, height:24, borderRadius:'50%', background:'var(--surface2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--muted)', flexShrink:0}}>{i+1}</div>
                          <div style={{flex:1, fontSize:13, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{org}</div>
                          <div style={{background:'var(--gold)', color:'white', borderRadius:100, padding:'2px 10px', fontSize:11, fontWeight:700, flexShrink:0}}>{count}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{background:"white", border:"1px solid var(--border)", borderRadius:14, padding:"16px"}}>
                      <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12}}>
                        <div style={{fontWeight:700, fontSize:13, color:"var(--text)"}}>🎟️ Clics en "Comprar boleta"</div>
                        <div style={{background:"#C8860A", color:"white", borderRadius:100, padding:"3px 12px", fontSize:13, fontWeight:700}}>{adminStats.totalClicks} total</div>
                      </div>
                      {adminStats.totalClicks === 0 ? (
                        <div style={{textAlign:"center", color:"var(--muted)", fontSize:13, padding:"16px 0"}}>Aún no hay clics registrados. ¡Pronto aparecerán aquí!</div>
                      ) : (
                        <>
                          {Object.keys(adminStats.clicksByBoleteria).length > 0 && (
                            <div style={{marginBottom:16}}>
                              <div style={{fontSize:11, fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8}}>Por boletería</div>
                              {Object.entries(adminStats.clicksByBoleteria).sort((a,b)=>b[1]-a[1]).map(([domain, count]) => {
                                const max = Math.max(...Object.values(adminStats.clicksByBoleteria));
                                const pct = Math.round((count / max) * 100);
                                return (
                                  <div key={domain} style={{marginBottom:8}}>
                                    <div style={{display:"flex", justifyContent:"space-between", fontSize:12, fontWeight:600, marginBottom:3}}>
                                      <span>{domain}</span><span style={{color:"var(--gold-text)", fontWeight:700}}>{count}</span>
                                    </div>
                                    <div style={{background:"var(--surface2)", borderRadius:100, height:8, overflow:"hidden"}}>
                                      <div style={{width:`${pct}%`, height:"100%", background:"#C8860A", borderRadius:100, transition:"width 0.5s"}} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {Object.keys(adminStats.clicksByPage).length > 0 && (
                            <div style={{marginBottom:16}}>
                              <div style={{fontSize:11, fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8}}>Por página</div>
                              <div style={{display:"flex", flexWrap:"wrap", gap:8}}>
                                {Object.entries(adminStats.clicksByPage).sort((a,b)=>b[1]-a[1]).map(([page, count]) => (
                                  <div key={page} style={{background:"var(--surface2)", borderRadius:100, padding:"4px 12px", fontSize:12, fontWeight:600}}>
                                    {page} <span style={{color:"var(--gold-text)", fontWeight:700}}>{count}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div style={{marginBottom:16}}>
                            <div style={{fontSize:11, fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8}}>Buscar evento específico</div>
                            <input
                              type="text"
                              value={eventClickSearch}
                              onChange={e => setEventClickSearch(e.target.value)}
                              placeholder="ej. Acción Impro"
                              style={{width:"100%", padding:"8px 12px", borderRadius:8, border:"1px solid var(--border)", background:"var(--surface2)", color:"var(--text)", fontSize:13, fontFamily:"var(--font-body)", boxSizing:"border-box"}}
                            />
                            {eventClickSearchLoading && (
                              <div style={{fontSize:12, color:"var(--muted)", marginTop:8}}>Buscando...</div>
                            )}
                            {!eventClickSearchLoading && eventClickSearchResults && eventClickSearchResults.length === 0 && (
                              <div style={{fontSize:12, color:"var(--muted)", marginTop:8}}>No se encontraron eventos con "{eventClickSearch.trim()}"</div>
                            )}
                            {!eventClickSearchLoading && eventClickSearchResults && eventClickSearchResults.length > 0 && (
                              <div style={{marginTop:8}}>
                                {eventClickSearchResults.map((ev, i) => (
                                  <div key={ev.id} style={{display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderBottom: i < eventClickSearchResults.length-1 ? "1px solid var(--border)" : "none"}}>
                                    <div style={{flex:1, fontSize:12, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{ev.title}</div>
                                    <div style={{background:"#059669", color:"white", borderRadius:100, padding:"2px 10px", fontSize:11, fontWeight:700, flexShrink:0}}>{clicksLabel(ev.clicks)}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {adminStats.topClickedEvents.length > 0 && (
                            <div>
                              <div style={{fontSize:11, fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:8}}>Top eventos</div>
                              {adminStats.topClickedEvents.map((ev, i) => (
                                <div key={ev.id} style={{display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderBottom: i < adminStats.topClickedEvents.length-1 ? "1px solid var(--border)" : "none"}}>
                                  <div style={{width:22, height:22, borderRadius:"50%", background:"var(--surface2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700, color:"var(--muted)", flexShrink:0}}>{i+1}</div>
                                  <div style={{flex:1, fontSize:12, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{ev.title}</div>
                                  <div style={{background:"#059669", color:"white", borderRadius:100, padding:"2px 10px", fontSize:11, fontWeight:700, flexShrink:0}}>{clicksLabel(ev.clicks)}</div>
                                </div>
                              ))}
                              {topEventsShown < adminStats.allClickedEventIds.length && (
                                <button
                                  onClick={handleLoadMoreTopEvents}
                                  disabled={topEventsLoadingMore}
                                  style={{display:"block", margin:"12px auto 0", padding:"6px 16px", borderRadius:100, border:"1px solid var(--border)", background:"var(--surface2)", color:"var(--text)", fontSize:12, fontWeight:600, cursor: topEventsLoadingMore ? "default" : "pointer", fontFamily:"var(--font-body)"}}
                                >
                                  {topEventsLoadingMore ? "Cargando..." : "Ver más eventos ↓"}
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <div style={{background:"white", border:"1px solid var(--border)", borderRadius:14, padding:"16px"}}>
                      <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12, flexWrap:"wrap", gap:8}}>
                        <div style={{fontWeight:700, fontSize:13, color:"var(--text)"}}>📊 Clics por organizador</div>
                        <div style={{display:"flex", gap:6}}>
                          {[["7d","7 días"],["30d","30 días"],["mes-anterior","Mes anterior"],["all","Todo"]].map(([val,label]) => (
                            <button
                              key={val}
                              onClick={() => handleOrgClicksRangeChange(val)}
                              style={{padding:"4px 12px", borderRadius:100, border:"1px solid var(--border)", background: orgClicksRange===val ? "var(--gold)" : "var(--surface2)", color: orgClicksRange===val ? "white" : "var(--text)", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"var(--font-body)"}}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {orgClicksLoading || !orgClicksData ? (
                        <div style={{textAlign:"center", color:"var(--muted)", fontSize:13, padding:"16px 0"}}>Cargando...</div>
                      ) : orgClicksData.rows.length === 0 ? (
                        <div style={{textAlign:"center", color:"var(--muted)", fontSize:13, padding:"16px 0"}}>Sin clics en este rango.</div>
                      ) : (
                        <>
                          {orgClicksData.rows.map((r, i) => (
                            <div key={r.organizer} style={{display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom: i < orgClicksData.rows.length-1 ? "1px solid var(--border)" : "none"}}>
                              <div style={{width:24, height:24, borderRadius:"50%", background:"var(--surface2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, color:"var(--muted)", flexShrink:0}}>{i+1}</div>
                              <div style={{flex:1, fontSize:13, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{r.organizer}</div>
                              <div style={{fontSize:11, color:"var(--muted)", flexShrink:0}}>{r.eventCount} {r.eventCount === 1 ? "evento" : "eventos"}</div>
                              <div style={{background:"#059669", color:"white", borderRadius:100, padding:"2px 10px", fontSize:11, fontWeight:700, flexShrink:0}}>{clicksLabel(r.clicks)}</div>
                            </div>
                          ))}
                        </>
                      )}
                      {!orgClicksLoading && orgClicksData && orgClicksData.sinOrganizerClicks > 0 && (
                        <div style={{marginTop:12, paddingTop:12, borderTop:"1px dashed var(--border)", fontSize:11, color:"var(--muted)"}}>
                          ⚠️ {orgClicksData.sinOrganizerClicks} {orgClicksData.sinOrganizerClicks===1?"clic":"clics"} sin organizador asignado
                          {orgClicksData.sinOrganizerEventCount > 0 && ` (${orgClicksData.sinOrganizerEventCount} ${orgClicksData.sinOrganizerEventCount===1?"evento":"eventos"} sin organizer_name)`}
                          {" "}— no incluidos en el ranking de arriba.
                        </div>
                      )}
                    </div>

                  </div>
            )}
          </div>
        )}

        {rediseno2027 ? (
          <div style={{display: activeTab === 'map' || activeTab === 'admin' ? 'none' : 'block'}}>
            <Pie2027 lang={lang} langPrefix={langPrefix} navigate={navigate}
              subEmail={subEmail} setSubEmail={setSubEmail} subNombre={subNombre} setSubNombre={setSubNombre}
              honeypot={honeypot} setHoneypot={setHoneypot} handleSubscribe={handleSubscribe} subLoading={subLoading} subDone={subDone}
              iconos={{ InstagramIcon, FacebookIcon, YoutubeIcon }} />
          </div>
        ) : (
        <footer style={{background:'var(--surface2)', borderTop:'1px solid var(--border)', display: activeTab === 'map' || activeTab === 'admin' ? 'none' : 'block'}}>
          <div style={{background:'var(--dark)', padding:'32px 24px', textAlign:'center'}}>
            {subDone ? (
              <div>
                <div style={{marginBottom:12}}><PartyPopper size={36} color="var(--gold)" /></div>
                <div style={{fontFamily:'var(--font-display)', fontSize:24, color:'var(--gold)', marginBottom:8}}>{t.newsletterConfirmTitle}</div>
                <div style={{color:'rgba(255,255,255,0.7)', fontSize:14}}>{t.newsletterConfirmSubtitle}</div>
              </div>
            ) : (
              <>
                <div style={{fontFamily:'var(--font-display)', fontSize:26, color:'white', marginBottom:4}}><Mail size={22} style={{display:'inline', verticalAlign:'-2px', marginRight:8, color:'var(--gold)'}} />{t.newsletterTitle}</div>
                <div style={{color:'rgba(255,255,255,0.6)', fontSize:14, marginBottom:20}}>{t.newsletterSubtitle}</div>
                <div style={{display:'flex', flexDirection:'column', gap:10, maxWidth:360, margin:'0 auto'}}>
                  <input type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} style={{position:'absolute', left:'-9999px', opacity:0, height:0, width:0}} tabIndex={-1} autoComplete="off" />
                  <input type="text" placeholder={t.newsletterNamePlaceholder} value={subNombre} onChange={e => setSubNombre(e.target.value)}
                    style={{padding:'12px 16px', borderRadius:10, border:'1px solid rgba(255,255,255,0.15)', background:'rgba(255,255,255,0.08)', color:'white', fontSize:14, fontFamily:'var(--font-body)', outline:'none'}} />
                  <input type="email" placeholder={t.newsletterEmailPlaceholder} value={subEmail} onChange={e => setSubEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSubscribe()}
                    style={{padding:'12px 16px', borderRadius:10, border:'1px solid rgba(255,255,255,0.15)', background:'rgba(255,255,255,0.08)', color:'white', fontSize:14, fontFamily:'var(--font-body)', outline:'none'}} />
                  <button onClick={() => handleSubscribe("footer")} disabled={subLoading}
                    style={{padding:'13px', borderRadius:10, background:'var(--gold)', color:'white', border:'none', fontWeight:700, fontSize:15, fontFamily:'var(--font-body)', cursor:'pointer', opacity: subLoading ? 0.7 : 1}}>
                    {subLoading ? t.newsletterSubscribingBtn : t.newsletterSubscribeBtn}
                  </button>
                </div>
                <div style={{color:'rgba(255,255,255,0.3)', fontSize:11, marginTop:12}}>{t.newsletterLegal}</div>
              </>
            )}
          </div>
          <div style={{padding:'20px 24px', textAlign:'center'}}>
            <div style={{display:'flex', alignItems:'center', justifyContent:'center', gap:16, flexWrap:'wrap'}}>
              <span style={{fontFamily:'var(--font-display)', fontSize:18, color:'var(--gold-text)'}}>MEDELLÍN VIBRA</span>
              <a href="https://www.instagram.com/medellinvibra.co/" target="_blank" rel="noopener noreferrer" style={{display:'inline-flex', alignItems:'center', gap:6, color:'#C0392B', fontWeight:600, fontSize:13, textDecoration:'none', fontFamily:'var(--font-body)'}}>
                <InstagramIcon size={14} />@medellinvibra.co
              </a>
              <a href="https://www.facebook.com/profile.php?id=61591129902444" target="_blank" rel="noopener noreferrer" style={{display:'inline-flex', alignItems:'center', gap:6, color:'#1877F2', fontWeight:600, fontSize:13, textDecoration:'none', fontFamily:'var(--font-body)'}}>
                <FacebookIcon size={14} />Medellín Vibra
              </a>
              <a href="https://www.youtube.com/@MedellinVibra" target="_blank" rel="noopener noreferrer" style={{display:'inline-flex', alignItems:'center', gap:6, color:'#E62117', fontWeight:600, fontSize:13, textDecoration:'none', fontFamily:'var(--font-body)'}}>
                <YoutubeIcon size={14} />YouTube
              </a>
              <a href="mailto:hola@medellinvibra.co" style={{display:'inline-flex', alignItems:'center', gap:6, color:'var(--gold-text)', fontWeight:600, fontSize:13, textDecoration:'none', fontFamily:'var(--font-body)'}}>
                <Mail size={14} />hola@medellinvibra.co
              </a>
              <button onClick={() => navigate(`${langPrefix}/preguntas-frecuentes`)} style={{background:'none', border:'none', color:'var(--gold-text)', fontWeight:600, fontSize:13, fontFamily:'var(--font-body)', cursor:'pointer', padding:0}}>
                {t.faqLink}
              </button>
              <button onClick={() => navigate("/proveedores")} style={{background:'none', border:'none', color:'var(--gold-text)', fontWeight:600, fontSize:13, fontFamily:'var(--font-body)', cursor:'pointer', padding:0}}>
                {t.navProveedores}
              </button>
              <button onClick={() => navigate("/nosotros")} style={{background:'none', border:'none', color:'var(--gold-text)', fontWeight:600, fontSize:13, fontFamily:'var(--font-body)', cursor:'pointer', padding:0}}>
                {t.navNosotros}
              </button>
              <span style={{fontSize:12, color:'var(--muted)'}}>{t.copyright}</span>
            </div>
          </div>
        </footer>
        )}

        <nav className="bottom-nav">
          <button className={`bottom-nav-item ${activeTab==="home"?"active":""}`} onClick={()=>{setActiveTab("home"); trackEvent({ action: "cambiar_tab_bottom", category: "Navegacion", label: "home" });}}>
            <span><Home size={20} /></span><span>{t.tabHome}</span>
          </button>
          <button className={`bottom-nav-item ${basePath==="/hoy"?"active":""}`} onClick={()=>{navigate(`${langPrefix}/hoy`); trackEvent({ action: "cambiar_tab_bottom", category: "Navegacion", label: "hoy" });}}>
            <span><Calendar size={20} /></span><span>{t.filterToday}</span>
          </button>
          <button className={`bottom-nav-item ${activeTab==="explore"?"active":""}`} onClick={()=>{setActiveTab("explore"); trackEvent({ action: "cambiar_tab_bottom", category: "Navegacion", label: "explore" });}}>
            <span><Search size={20} /></span><span>{t.searchBtn}</span>
          </button>
          <button className={`bottom-nav-item ${basePath==="/proveedores"?"active":""}`} onClick={()=>{navigate("/proveedores"); trackEvent({ action: "click_nav_proveedores", category: "Navegacion", label: "proveedores_bottom" });}}>
            <span><Store size={20} /></span><span>{t.navProveedores}</span>
          </button>
          {isAdmin && (
            <button className={`bottom-nav-item ${activeTab==="admin"?"active":""}`} onClick={()=>setActiveTab("admin")}>
              <span><Settings size={20} />{pendingEvents.length > 0 && <span className="admin-badge">{pendingEvents.length}</span>}</span>
              <span>Admin</span>
            </button>
          )}
          <button className="bottom-nav-item" onClick={()=>{setShowMoreMenu(true); trackEvent({ action: "abrir_menu_mas", category: "Navegacion", label: "mas" });}}>
            <span><MoreHorizontal size={20} /></span><span>{t.tabMore}</span>
          </button>
        </nav>

        {showMoreMenu && (
          <div className="more-menu-overlay" onClick={()=>setShowMoreMenu(false)}>
            <div className="more-menu-panel" onClick={e=>e.stopPropagation()}>
              <div className="more-menu-handle" />
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); setActiveTab("map"); trackEvent({ action: "cambiar_tab_bottom", category: "Navegacion", label: "map_mas" });}}>
                <MapIcon size={20} />{t.navMap}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); setActiveTab("saved"); trackEvent({ action: "cambiar_tab_bottom", category: "Navegacion", label: "saved_mas" });}}>
                <Heart size={20} fill={saved.length > 0 ? "#E8353A" : "none"} color={saved.length > 0 ? "#E8353A" : "currentColor"} />{t.tabSaved}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); setActiveTab("profile"); trackEvent({ action: "cambiar_tab_bottom", category: "Navegacion", label: "profile_mas" });}}>
                <User size={20} />{t.tabProfile}
              </button>
              <button className="more-menu-item more-menu-theme" onClick={()=>{setShowMoreMenu(false); toggleDarkMode();}}>
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}{darkMode ? "Modo claro" : "Modo oscuro"}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); setShowPushSheet(true); trackEvent({ action: "abrir_avisos", category: "Navegacion", label: "menu_mas" });}}>
                <Bell size={20} />{t.pushMenuItem}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); navigate("/gratis"); trackEvent({ action: "click_nav_gratis", category: "Navegacion", label: "gratis_mas" });}}>
                <Ticket size={20} />{t.navGratis}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); navigate("/para-organizadores"); trackEvent({ action: "click_nav_organizadores", category: "Navegacion", label: "organizadores_mas" });}}>
                <Megaphone size={20} />{t.navParaOrganizadores}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); navigate(`${langPrefix}/preguntas-frecuentes`); trackEvent({ action: "click_nav_faq", category: "Navegacion", label: "faq_mas" });}}>
                <HelpCircle size={20} />{t.faqLink}
              </button>
              <button className="more-menu-item" onClick={()=>{setShowMoreMenu(false); navigate("/nosotros"); trackEvent({ action: "click_nav_nosotros", category: "Navegacion", label: "nosotros_mas" });}}>
                <Info size={20} />{t.navNosotros}
              </button>
            </div>
          </div>
        )}

        {showPushSheet && <PushSheet t={t} onClose={() => setShowPushSheet(false)} />}

        {showAuth && (
          <div className="auth-overlay" onClick={()=>setShowAuth(false)}>
            <div className="auth-panel" style={{position:'relative'}} onClick={e=>e.stopPropagation()}>
              <button className="auth-close" onClick={()=>setShowAuth(false)}>✕</button>
              <div className="auth-logo">MEDELLÍN VIBRA</div>
              <div className="auth-title">{authTab==="login" ? t.welcome : t.createAccount}</div>
              <div className="auth-sub">{authTab==="login" ? t.loginSub : t.registerSub}</div>
              <div className="auth-tabs">
                <button className={`auth-tab ${authTab==="login"?"active":""}`} onClick={()=>{setAuthTab("login");setAuthError("");setAuthSuccess("");}}>{t.login}</button>
                <button className={`auth-tab ${authTab==="register"?"active":""}`} onClick={()=>{setAuthTab("register");setAuthError("");setAuthSuccess("");}}>{t.register}</button>
              </div>
              <div className="auth-form">
                {authTab === "register" && <input className="auth-input" placeholder={t.fullName} value={authName} onChange={e=>setAuthName(e.target.value)} />}
                <input className="auth-input" type="email" placeholder={t.emailPlaceholder} value={authEmail} onChange={e=>setAuthEmail(e.target.value)} />
                <input className="auth-input" type="password" placeholder={t.passwordPlaceholder} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} />
                {authTab === "login" && !showForgot && (
                  <div style={{textAlign:'right',marginTop:-8}}>
                    <span style={{fontSize:13,color:'#8F5F05',cursor:'pointer',textDecoration:'underline'}} onClick={()=>{setShowForgot(true);setAuthError("");setAuthSuccess("");}}>
                      {t.forgotPassword}
                    </span>
                  </div>
                )}
                {showForgot && (
                  <div style={{background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:12,padding:16}}>
                    <div style={{fontSize:14,marginBottom:10,color:'var(--muted)'}}>Escribe tu correo y te enviamos un link para restablecer tu contraseña.</div>
                    <input className="auth-input" type="email" placeholder="correo@ejemplo.com" value={forgotEmail} onChange={e=>setForgotEmail(e.target.value)} style={{marginBottom:10}} />
                    <div style={{display:'flex',gap:8}}>
                      <button className="btn-cancel" style={{flex:0,padding:'10px 14px',borderRadius:8}} onClick={()=>setShowForgot(false)}>{t.cancel}</button>
                      <button className="auth-btn" style={{margin:0}} disabled={forgotLoading} onClick={handleForgotPassword}>
                        {forgotLoading ? "Enviando..." : "Enviar correo →"}
                      </button>
                    </div>
                  </div>
                )}
                {authError && <div className="auth-error">⚠️ {authError}</div>}
                {authSuccess && <div className="auth-success">{authSuccess}</div>}
                {!showForgot && <button className="auth-btn" disabled={authLoading} onClick={authTab==="login"?handleLogin:handleRegister}>
                  {authLoading ? t.loading_auth : authTab==="login" ? t.loginBtn : t.registerBtn}
                </button>}
              </div>
            </div>
          </div>
        )}

        {selectedEvent && (
          <div className="detail-overlay" onClick={()=>setSelectedEvent(null)}>
            <div className="detail-panel" onClick={e=>e.stopPropagation()}>
              <div className="detail-header" style={{backgroundImage: `url(${selectedEvent.imageUrl || getCatConfig(selectedEvent.cat).img})`, backgroundSize:'cover', backgroundPosition:'center'}}>
                <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,0.4)'}} />
                <div className="detail-header-overlay" />
                <button className="detail-close" onClick={()=>setSelectedEvent(null)}>✕</button>
              </div>
              <div className="detail-body">
                {(() => {
                  const effTag = getEffectiveTag(selectedEvent);
                  if (!effTag) return null;
                  const cfg = TAGS_CONFIG[effTag];
                  return <span className="detail-badge" style={{background:cfg?.color||'var(--red)',color:'white'}}>{cfg?.emoji} {tagDisplayLabel(effTag, selectedEvent, t)}</span>;
                })()}
                <div className="detail-title">{selectedEvent.title}</div>
                <div className="detail-info-grid">
                  <div className="detail-info-item"><div className="detail-info-label">{t.date}</div><div className="detail-info-value">{selectedEvent.date}</div></div>
                  <div className="detail-info-item"><div className="detail-info-label">{t.time}</div><div className="detail-info-value">{selectedEvent.time}</div></div>
                  <div className="detail-info-item"><div className="detail-info-label">{t.place}</div><div className="detail-info-value">{selectedEvent.place}</div></div>
                  <div className="detail-info-item"><div className="detail-info-label">{t.price}</div><div className="detail-info-value" style={{color: selectedEvent.price==="Gratis"?'var(--green)':'var(--gold-text)'}}>{selectedEvent.price}</div></div>
                </div>
                <p className="detail-desc">{selectedEvent.desc}</p>
                <div style={{marginBottom:16}}>
                  <iframe
                    title="Ubicación del evento"
                    width="100%"
                    height="160"
                    style={{border:'none', borderRadius:14, display:'block'}}
                    loading="lazy"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent('-75.65,-75.50,6.18,6.35')}&layer=mapnik&marker=${encodeURIComponent(`6.2442,-75.5812`)}`}
                  />
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedEvent.place)}`} target="_blank" rel="noopener noreferrer"
                    style={{display:'flex', alignItems:'center', gap:6, marginTop:8, color:'var(--gold-text)', fontSize:13, fontWeight:600, textDecoration:'none'}}>
                    <MapPin size={14} />Abrir en Google Maps · {selectedEvent.place} ↗
                  </a>
                </div>
                {selectedEvent.ticketPlatform && (
                  <div style={{marginBottom:12,display:'flex',alignItems:'center',gap:8,background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:10,padding:'10px 14px',cursor: selectedEvent.link ? 'pointer' : 'default'}}
                    onClick={() => selectedEvent.link && registrarClic(selectedEvent.id, selectedEvent.link, "home_modal", selectedEvent.title, selectedEvent.cat)}>
                    <Ticket size={18} color="var(--gold-text)" style={{flexShrink:0}} />
                    <div>
                      <div style={{fontSize:11,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'0.5px'}}>{t.officialTickets}</div>
                      <div style={{fontWeight:700,fontSize:14,color:'var(--gold-text)'}}>{selectedEvent.ticketPlatform} {selectedEvent.link && '↗'}</div>
                    </div>
                  </div>
                )}
                {selectedEvent.organizerName && (
                  <div style={{marginBottom:16, display:'flex', alignItems:'center', gap:12, background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:12, padding:'12px 14px', cursor:'pointer'}}
                    onClick={() => { setSelectedEvent(null); navigate(`${langPrefix}/organizador/${slugify(selectedEvent.organizerName)}`); }}>
                    <div style={{width:40, height:40, borderRadius:'50%', background:'var(--gold)', color:'white', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, fontWeight:700, flexShrink:0}}>
                      {selectedEvent.organizerName[0]?.toUpperCase()}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.5px'}}>{t.organizer}</div>
                      <div style={{fontWeight:700, fontSize:14}}>{selectedEvent.organizerName}</div>
                      {selectedEvent.organizerContact && (
                        <div style={{fontSize:12, color:'var(--gold-text)', marginTop:2}}>{selectedEvent.organizerContact}</div>
                      )}
                    </div>
                    <span style={{color:'var(--gold-text)', fontSize:20}}>›</span>
                  </div>
                )}
                <div className="detail-actions">
                  <button className="btn-buy" onClick={() => {
                    trackEvent({ action: "comprar_boleta", category: "Conversion", label: selectedEvent.title });
                    if (selectedEvent.link) {
                      registrarClic(selectedEvent.id, selectedEvent.link, "home_modal", selectedEvent.title, selectedEvent.cat);
                    } else handleReserve();
                  }}>
                    {selectedEvent.price === "Gratis" ? t.registerFree : selectedEvent.price.startsWith("En") ? t.buyTickets : `${t.buy} · ${selectedEvent.price} →`}
                  </button>
                  <button className="btn-share" title="Compartir por WhatsApp" style={{color:'#25D366',borderColor:'rgba(37,211,102,0.3)'}} onClick={()=>{
                    trackEvent({ action: "compartir_whatsapp", category: "Social", label: selectedEvent.title });
                    const texto = `🎉 *${selectedEvent.title}*\n📅 ${selectedEvent.date} · ${selectedEvent.time}\n📍 ${selectedEvent.place}\n💰 ${selectedEvent.price}\n\n👉 Más info en medellinvibra.co`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank');
                  }}><MessageCircle size={20} /></button>
                  <button className="btn-share" style={{display:'inline-flex', alignItems:'center', justifyContent:'center', gap:5}} title={saved.includes(selectedEvent.id) ? t.saved : t.save} onClick={()=>toggleSave(selectedEvent.id)}><Heart size={20} fill={saved.includes(selectedEvent.id) ? "#E8353A" : "none"} color={saved.includes(selectedEvent.id) ? "#E8353A" : "currentColor"} /><span style={{fontSize:13, fontWeight:700}}>{favoritesCounts[selectedEvent.id] || 0}</span></button>
                  {isAdmin && (
                    <button className="btn-share" style={{color:'var(--red)',borderColor:'rgba(232,53,58,0.3)'}} onClick={e=>{handleDeleteEvent(selectedEvent.id,e);setSelectedEvent(null);}}><Trash2 size={18} /></button>
                  )}
                </div>
                <button
                  onClick={() => { setSelectedEvent(null); navigate(`${langPrefix}/evento/${slugify(selectedEvent.title)}-${selectedEvent.id}`); }}
                  style={{width:'100%', marginTop:10, padding:'13px', borderRadius:12, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontFamily:'var(--font-body)', fontSize:14, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6}}
                >
                  <Link2 size={15} />Ver página del evento · Compartir link
                </button>
                <button
                  onClick={() => { addToCalendar(selectedEvent); trackEvent({ action: "agregar_calendario", category: "Interaccion", label: selectedEvent.title }); }}
                  style={{width:'100%', marginTop:8, padding:'13px', borderRadius:12, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontFamily:'var(--font-body)', fontSize:14, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6}}
                >
                  <CalendarPlus size={15} />Agregar al calendario
                </button>
                <button onClick={()=>setSelectedEvent(null)} style={{width:'100%',marginTop:16,padding:'16px',borderRadius:12,border:'1px solid var(--border)',background:'var(--surface2)',color:'var(--muted)',fontFamily:'var(--font-body)',fontSize:15,fontWeight:600,cursor:'pointer'}}>
                  {t.close}
                </button>
              </div>
            </div>
          </div>
        )}

        {showCreate && (
          <div className="create-overlay" onClick={()=>setShowCreate(false)}>
            <div className="create-panel" onClick={e=>e.stopPropagation()}>
              <div className="create-title">Publicar <span>Evento</span></div>

              <div className="form-group">
                <label className="form-label">Emoji del evento</label>
                <input className="form-input" placeholder="ej. 🎵 🎨 🍜 💃" value={form.emoji} onChange={e=>handleFormChange("emoji",e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Nombre del evento *</label>
                <input className="form-input" placeholder="ej. Festival de Jazz Medellín" value={form.title} onChange={e=>handleFormChange("title",e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Categoría</label>
                <select className="form-select" value={form.category} onChange={e=>handleFormChange("category",e.target.value)}>
                  {CATS.filter(c=>c!=="Todos").map(c=><option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Fecha *</label>
                  <input className="form-input" type="date" value={form.date} onChange={e=>handleFormChange("date",e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Hora</label>
                  <input className="form-input" type="time" value={form.time} onChange={e=>handleFormChange("time",e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Lugar / Dirección *</label>
                <input className="form-input" placeholder="ej. Parque Arví, Medellín" value={form.place} onChange={e=>handleFormChange("place",e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Cómo llegar (opcional)</label>
                <input className="form-input" placeholder="ej. Cerca al Éxito de Envigado, entrada por la calle de atrás" maxLength={300} value={form.como_llegar} onChange={e=>handleFormChange("como_llegar",e.target.value)} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Precio</label>
                  <input className="form-input" placeholder="ej. $50.000 o Gratis" value={form.price} onChange={e=>handleFormChange("price",e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacidad</label>
                  <input className="form-input" type="number" placeholder="ej. 500" value={form.capacity} onChange={e=>handleFormChange("capacity",e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea className="form-textarea" placeholder="Cuéntanos de qué trata tu evento..." value={form.description} onChange={e=>handleFormChange("description",e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">🖼️ Imagen del evento</label>
                {form.image_url ? (
                  <div style={{position:'relative', width:'100%', maxWidth:400}}>
                    <img src={form.image_url} alt="Preview" style={{width:'100%', height:'auto', borderRadius:8, border:'1px solid var(--border)'}} />
                    <button type="button" onClick={() => handleFormChange("image_url", "")} style={{position:'absolute', top:8, right:8, background:'rgba(0,0,0,0.7)', color:'white', border:'none', borderRadius:'50%', width:28, height:28, cursor:'pointer', fontWeight:700}}>×</button>
                  </div>
                ) : (
                  <label style={{display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', border:'2px dashed var(--border)', borderRadius:8, cursor: subiendoImagen ? 'wait' : 'pointer', background:'var(--surface2)', textAlign:'center', flexDirection:'column', gap:6, opacity: subiendoImagen ? 0.6 : 1}}>
                    <input type="file" accept="image/*" onChange={handleImagenUpload} disabled={subiendoImagen} style={{display:'none'}} />
                    <div style={{fontSize:24}}>{subiendoImagen ? '⏳' : '📷'}</div>
                    <div style={{fontWeight:600, color:'var(--text)'}}>{subiendoImagen ? 'Subiendo…' : 'Subir imagen del evento'}</div>
                    <div style={{fontSize:11, color:'var(--muted)'}}>{subiendoImagen ? 'Comprimiendo y guardando…' : 'JPG o PNG desde tu dispositivo · máx 10 MB'}</div>
                  </label>
                )}
                <div style={{fontSize:11,color:'var(--muted)',marginTop:6}}>Si no subes imagen, se usará la foto de la categoría automáticamente.</div>
              </div>

              <div style={{borderTop:'1px solid var(--border)',margin:'16px 0',paddingTop:16}}>
                <div style={{fontSize:12,fontWeight:700,color:'#8F5F05',textTransform:'uppercase',letterSpacing:'0.5px',marginBottom:14}}><User size={12} style={{marginRight:4, verticalAlign:'-2px'}} />Información del organizador</div>
                <div className="form-group">
                  <label className="form-label">Nombre del organizador <span style={{color:'#dc2626'}}>*</span></label>
                  <input className="form-input" placeholder="ej. Productora XYZ, nombre del artista o venue" value={form.organizer_name} onChange={e=>handleFormChange("organizer_name",e.target.value)} required />
                  <div style={{fontSize:11, color:'var(--muted)', marginTop:4}}>Este campo es obligatorio: sirve para que el público sepa quién organiza y mejora la visibilidad en Google.</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Contacto (WhatsApp, Instagram, correo)</label>
                  <input className="form-input" placeholder="ej. @productoraxyz o +57 300 123 4567" value={form.organizer_contact} onChange={e=>handleFormChange("organizer_contact",e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Artista o quién se presenta (opcional)</label>
                  <input className="form-input" placeholder="ej. Nombre del artista, banda o comediante" value={form.performer} onChange={e=>handleFormChange("performer",e.target.value)} />
                  <div style={{fontSize:11, color:'var(--muted)', marginTop:4}}>Distinto del organizador: quién se presenta en el escenario, no quién produce el evento.</div>
                </div>
              </div>

              <div style={{borderTop:'1px solid var(--border)',margin:'16px 0',paddingTop:16}}>
                <div style={{fontSize:12,fontWeight:700,color:'#8F5F05',textTransform:'uppercase',letterSpacing:'0.5px',marginBottom:14}}>🎟️ Venta de entradas</div>
                <div className="form-group">
                  <label className="form-label">Plataforma de venta</label>
                  <input className="form-input" placeholder="ej. TuBoleta, La Tiquetera, Gratis" value={form.ticket_platform} onChange={e=>handleFormChange("ticket_platform",e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Link de compra</label>
                  <input className="form-input" placeholder="https://..." value={form.ticket_link} onChange={e=>handleFormChange("ticket_link",e.target.value)} />
                </div>
              </div>

              <div style={{borderTop:'1px solid var(--border)',margin:'16px 0',paddingTop:16}}>
                <div style={{fontSize:12,fontWeight:700,color:'#8F5F05',textTransform:'uppercase',letterSpacing:'0.5px',marginBottom:14}}>🔄 Recurrencia (opcional)</div>
                <div className="form-group">
                  <label className="form-label">¿Este evento se repite?</label>
                  <select className="form-select" value={form.recurrencia} onChange={e=>handleFormChange("recurrencia",e.target.value)}>
                    <option value="">No se repite</option>
                    <option value="semanal">Semanal (mismo día cada semana)</option>
                    <option value="mensual">Mensual (mismo día del mes)</option>
                  </select>
                </div>
                {form.recurrencia === "semanal" && (
                  <div className="form-group">
                    <label className="form-label">¿Qué día de la semana?</label>
                    <select className="form-select" value={form.dia_semana} onChange={e=>handleFormChange("dia_semana",e.target.value)}>
                      <option value="">Selecciona un día</option>
                      {["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"].map((d,i) => <option key={i} value={i}>{d}</option>)}
                    </select>
                  </div>
                )}
                {form.recurrencia === "mensual" && (
                  <div className="form-group">
                    <label className="form-label">¿Qué día del mes? (1-31)</label>
                    <input className="form-input" type="number" min="1" max="31" placeholder="ej. 15" value={form.dia_mes} onChange={e=>handleFormChange("dia_mes",e.target.value)} />
                  </div>
                )}
              </div>

              <div className="form-actions">
                <button className="btn-cancel" onClick={()=>setShowCreate(false)}>{t.cancel}</button>
                <button className="btn-submit" onClick={handleCreateSubmit} disabled={formLoading}>
                  {formLoading ? t.publishing : t.publish}
                </button>
              </div>
            </div>
          </div>
        )}

        {showResetPassword && (
          <div className="auth-overlay">
            <div className="auth-panel" style={{position:'relative'}}>
              <div className="auth-logo">MEDELLÍN VIBRA</div>
              <div className="auth-title">Nueva contraseña</div>
              <div className="auth-sub">Escribe tu nueva contraseña para continuar.</div>
              <div className="auth-form">
                <input className="auth-input" type="password" placeholder="Nueva contraseña (mín. 6 caracteres)" value={newPassword} onChange={e=>setNewPassword(e.target.value)} />
                <button className="auth-btn" disabled={resetLoading} onClick={handleResetPassword}>
                  {resetLoading ? "Guardando..." : "Guardar contraseña →"}
                </button>
              </div>
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>
    </>
  );

  return (
    <>
    <Routes>
      <Route path="/evento/:slug" element={<EventoPage />} />
      <Route path="/en/evento/:slug" element={<EventoPage />} />
      <Route path="/pt/evento/:slug" element={<EventoPage />} />
      <Route path="/fr/evento/:slug" element={<EventoPage />} />
      <Route path="/organizador/:slug" element={<OrganizadorPage />} />
      <Route path="/en/organizador/:slug" element={<OrganizadorPage />} />
      <Route path="/pt/organizador/:slug" element={<OrganizadorPage />} />
      <Route path="/fr/organizador/:slug" element={<OrganizadorPage />} />
      {/* Solo español por ahora — ver CLAUDE.md, sección SEO programático. Sin variantes
          /en//pt//fr/ porque el copy de cada categoría no está traducido todavía; si un
          idioma visita /en/categoria/musica cae en homeAndZonaElement (home normal), no
          en 404, hasta que se traduzca. */}
      <Route path="/categoria/:slug" element={<CategoriaPage />} />
      <Route path="/barrio/:slug" element={<BarrioPage />} />
      <Route path="/ciudad/:slug" element={<CiudadPage />} />
      <Route path="/gratis" element={<GratisPage />} />
      <Route path="/para-organizadores" element={<OrganizadoresLanding />} />
      {/* Directorio de proveedores — página única con filtros, sin páginas individuales
          (ver CLAUDE.md, sección SEO). Sin variantes /en//pt//fr/ por ahora, mismo
          criterio que /categoria/. */}
      <Route path="/proveedores" element={<ProveedoresPage />} />
      {/* Página institucional — solo español, mismo criterio que /proveedores y
          /para-organizadores (ver CLAUDE.md, sección SEO). */}
      <Route path="/nosotros" element={<NosotrosPage />} />
      <Route path="/admin/aprobacion-evento" element={<AprobacionEventoPage />} />
      <Route path="/preguntas-frecuentes" element={<FaqPage />} />
      <Route path="/en/preguntas-frecuentes" element={<FaqPage />} />
      <Route path="/pt/preguntas-frecuentes" element={<FaqPage />} />
      <Route path="/fr/preguntas-frecuentes" element={<FaqPage />} />
      <Route path="/hoy" element={<HoyPage />} />
      <Route path="/en/hoy" element={<HoyPage />} />
      <Route path="/pt/hoy" element={<HoyPage />} />
      <Route path="/fr/hoy" element={<HoyPage />} />
      <Route path="/esta-semana" element={<EstaSemanaPage />} />
      <Route path="/en/esta-semana" element={<EstaSemanaPage />} />
      <Route path="/pt/esta-semana" element={<EstaSemanaPage />} />
      <Route path="/fr/esta-semana" element={<EstaSemanaPage />} />
      <Route path="/finde" element={<FindePage />} />
      <Route path="/en/finde" element={<FindePage />} />
      <Route path="/pt/finde" element={<FindePage />} />
      <Route path="/fr/finde" element={<FindePage />} />
      <Route path="/en/*" element={homeAndZonaElement} />
      <Route path="/pt/*" element={homeAndZonaElement} />
      <Route path="/fr/*" element={homeAndZonaElement} />
      <Route path="*" element={homeAndZonaElement} />
    </Routes>
    <BackToTop filtersRef={filtersRef} hideForOverlay={(showPopup || showStickyFooter) && !alreadySubscribed} />
    </>
  );
}