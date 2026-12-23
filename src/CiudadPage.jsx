import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "./supabase";
import { trackEvent } from "./analytics";
import { MapPin, Calendar } from "lucide-react";
import { esGratis, formatPriceLabel } from "./priceLabel";
import { buildEventSchema } from "./eventSchema.js";
import {
  MIN_EVENTS_FOR_CIUDAD_PAGE, ZONAS_CON_CIUDADES, ciudadDelEvento, slugCiudad,
  masFrecuentes, contenidoCiudad, RUTA_REGION,
} from "./ciudades";

// Página por ciudad (/ciudad/:slug), rediseño 2027. Mismo patrón que
// BarrioPage.jsx: umbral en vivo, canonical propio, ItemList de Event y
// contenido para bots en api/ciudad-og.js. Solo español por ahora, igual que
// categorías y barrios. Ver src/ciudades.js.

const slugify = (str) =>
  str?.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/\s+/g, "-")
    .slice(0, 80) || "";

const truncateDesc = (text, max = 140) => {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
};

export default function CiudadPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [ciudad, setCiudad] = useState(null); // { nombre, zona }
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const fetchCiudadEvents = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("estado", "aprobado")
        .in("zona", ZONAS_CON_CIUDADES)
        .order("fecha_real", { ascending: true });

      const matched = (data || []).filter((e) => slugCiudad(ciudadDelEvento(e)) === slug);
      if (matched.length < MIN_EVENTS_FOR_CIUDAD_PAGE) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const nombre = ciudadDelEvento(matched[0]);
      const zona = masFrecuentes(matched.map((e) => e.zona), 1)[0];
      setEvents(matched);
      setCiudad({ nombre, zona });

      const content = contenidoCiudad(nombre, zona, matched);
      const canonicalUrl = `https://www.medellinvibra.co/ciudad/${slug}`;

      document.documentElement.lang = "es";
      document.title = content.title;

      let canonicalEl = document.querySelector('link[rel="canonical"]');
      if (!canonicalEl) { canonicalEl = document.createElement("link"); canonicalEl.setAttribute("rel", "canonical"); document.head.appendChild(canonicalEl); }
      canonicalEl.setAttribute("href", canonicalUrl);

      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) { metaDesc = document.createElement("meta"); metaDesc.setAttribute("name", "description"); document.head.appendChild(metaDesc); }
      metaDesc.setAttribute("content", content.metaDescription);

      let ogUrl = document.querySelector('meta[property="og:url"]'); if (!ogUrl) { ogUrl = document.createElement("meta"); ogUrl.setAttribute("property", "og:url"); document.head.appendChild(ogUrl); } ogUrl.setAttribute("content", canonicalUrl);
      let ogTitle = document.querySelector('meta[property="og:title"]'); if (!ogTitle) { ogTitle = document.createElement("meta"); ogTitle.setAttribute("property", "og:title"); document.head.appendChild(ogTitle); } ogTitle.setAttribute("content", content.title);
      let ogDesc = document.querySelector('meta[property="og:description"]'); if (!ogDesc) { ogDesc = document.createElement("meta"); ogDesc.setAttribute("property", "og:description"); document.head.appendChild(ogDesc); } ogDesc.setAttribute("content", content.metaDescription);

      setLoading(false);
    };
    fetchCiudadEvents();
  }, [slug]);

  if (loading) return (
    <div style={{minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f5f3ef', fontFamily:'sans-serif'}}>
      <div style={{textAlign:'center'}}>
        <div style={{marginBottom:16, color:'#C8860A'}}><MapPin size={44} aria-hidden="true" /></div>
        <div style={{color:'#888', fontSize:15}}>Cargando eventos…</div>
      </div>
    </div>
  );

  // Ciudades bajo el umbral o slugs inexistentes van al home, igual que barrios y categorías.
  if (notFound) { navigate("/", { replace: true }); return null; }

  const content = contenidoCiudad(ciudad.nombre, ciudad.zona, events);

  const EventCard = ({ ev }) => (
    <Link to={`/evento/${slugify(ev.title)}-${ev.id}`}
      style={{display:'block', color:'inherit', textDecoration:'none', background:'white', border:'1px solid #e5e1d8', borderRadius:16, overflow:'hidden', cursor:'pointer', transition:'transform 0.2s, box-shadow 0.2s'}}
      onMouseOver={e => { e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 8px 24px rgba(0,0,0,0.1)'; }}
      onMouseOut={e => { e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='none'; }}
    >
      <div style={{height:140, background:'linear-gradient(135deg, #C8860A22, #C8860A44)', position:'relative', overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center'}}>
        {ev.image_url
          ? <img src={ev.image_url} alt={ev.title} style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover'}} />
          : <Calendar size={48} color="#C8860A" aria-hidden="true" />
        }
        <div style={{position:'absolute', inset:0, background:'linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.5) 100%)'}} />
      </div>
      <div style={{padding:'14px 16px'}}>
        <div style={{fontWeight:700, fontSize:14, color:'#1a1a1a', marginBottom:6, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden'}}>{ev.title}</div>
        <div style={{fontSize:12, color:'#888', marginBottom:3, display:'flex', alignItems:'center', gap:4}}><Calendar size={12} aria-hidden="true" />{ev.date}{ev.time ? ` · ${ev.time}` : ''}</div>
        <div style={{fontSize:12, color:'#888', marginBottom:8, display:'flex', alignItems:'center', gap:4}}><MapPin size={12} aria-hidden="true" style={{flexShrink:0}} />{ev.place}</div>
        {ev.description && (
          <div style={{fontSize:12, color:'#666', lineHeight:1.5, marginBottom:8}}>{truncateDesc(ev.description)}</div>
        )}
        {ev.organizer_name && (
          // No es <Link> a propósito: esta tarjeta completa ya es un <a> real
          // (arriba), y HTML no permite anidar <a> — React lo rechaza con un
          // error de hidratación. Mismo destino y stopPropagation de siempre,
          // solo que la navegación se dispara a mano en vez de vía href.
          <span role="link" tabIndex={0} style={{display:'block', fontSize:12, color:'#888', textDecoration:'none', marginBottom:8, cursor:'pointer'}}
            onClick={e => { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizer_name }); navigate(`/organizador/${slugify(ev.organizer_name)}`); }}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); trackEvent({ action: "click_organizador", category: "Navegacion", label: ev.organizer_name }); navigate(`/organizador/${slugify(ev.organizer_name)}`); } }}>
            Por {ev.organizer_name}
          </span>
        )}
        <div style={{fontWeight:700, fontSize:13, color: esGratis(ev.price) ? '#059669' : '#C8860A'}}>{formatPriceLabel(ev.price)}</div>
      </div>
    </Link>
  );

  const ciudadJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Eventos en ${ciudad.nombre}, Antioquia`,
    itemListElement: events.map((ev, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: buildEventSchema(ev),
    })),
  };

  return (
    <div style={{minHeight:'100vh', background:'#f5f3ef', fontFamily:"'DM Sans', sans-serif"}}>
      <script type="application/ld+json">{JSON.stringify(ciudadJsonLd)}</script>
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />

      <div style={{background:'white', borderBottom:'1px solid #e5e1d8', padding:'14px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, zIndex:100}}>
        <button onClick={() => navigate('/')} style={{background:'none', border:'none', cursor:'pointer', color:'#C8860A', fontWeight:700, fontSize:14, fontFamily:'inherit'}}>
          ← Volver
        </button>
        <span style={{fontFamily:"'Bebas Neue', sans-serif", fontSize:20, color:'#C8860A', letterSpacing:1}}>MEDELLÍN VIBRA</span>
        <span style={{width:60}} />
      </div>

      <div style={{background:'linear-gradient(135deg, #1C1915, #2a2520)', padding:'40px 24px', textAlign:'center'}}>
        <span style={{display:'inline-flex', alignItems:'center', gap:5, background:'#C8860A', color:'white', padding:'4px 14px', borderRadius:100, fontSize:12, fontWeight:700, marginBottom:16}}>
          <MapPin size={13} aria-hidden="true" />{ciudad.nombre}
        </span>
        <h1 style={{fontFamily:"'Bebas Neue', sans-serif", fontSize:32, color:'white', margin:'0 0 12px', letterSpacing:1}}>{content.heading}</h1>
        <p style={{color:'rgba(255,255,255,0.7)', fontSize:14, lineHeight:1.6, maxWidth:560, margin:'0 auto'}}>{content.intro}</p>
        <div style={{color:'#C8860A', fontSize:13, fontWeight:700, marginTop:16}}>{events.length} eventos</div>
        {RUTA_REGION[ciudad.zona] && (
          <Link to={RUTA_REGION[ciudad.zona]} style={{display:'inline-block', color:'rgba(255,255,255,0.85)', fontSize:13, marginTop:10}}
            onClick={() => trackEvent({ action: "ciudad_ver_region", category: "Navegacion", label: ciudad.nombre })}>
            Ver todo {ciudad.zona === "Oriente Cercano" ? "el Oriente Cercano" : "el Área Metropolitana"} →
          </Link>
        )}
      </div>

      <div style={{maxWidth:680, margin:'0 auto', padding:'24px 20px 60px'}}>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12}}>
          {events.map(ev => <EventCard key={ev.id} ev={ev} />)}
        </div>
      </div>

      <div style={{background:'#1a1a1a', padding:'20px 24px', textAlign:'center'}}>
        <a href="/" style={{fontFamily:"'Bebas Neue', sans-serif", fontSize:20, color:'#C8860A', textDecoration:'none', letterSpacing:1}}>MEDELLÍN VIBRA</a>
        <div style={{color:'#666', fontSize:12, marginTop:6}}>© {new Date().getFullYear()} medellinvibra.co</div>
      </div>
    </div>
  );
}
