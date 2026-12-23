// api/ciudad-og.js — Meta tags y contenido real por ciudad, para bots
// (GPTBot, ClaudeBot, PerplexityBot, CCBot, googlebot, bingbot, etc., filtrados
// por user-agent en vercel.json). Mismo patrón que api/categoria-og.js, adaptado
// a la página de ciudad (rediseño 2027, src/CiudadPage.jsx): mismos textos que la
// SPA, armados con datos reales (ver contenidoCiudad en src/ciudades.js), y
// eventos representativos.
// Los humanos nunca pasan por aquí.

const SUPABASE_URL = "https://jtbqaqugnqkympwnfsod.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0YnFhcXVnbnFreW1wd25mc29kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0ODUzMzQsImV4cCI6MjA5MzA2MTMzNH0.3tHT9CVRhboFrC3pTNMMQ-i2GeEPv_nUkG4d-hPuSdc";
const DOMINIO = "https://www.medellinvibra.co";
const IMG_FALLBACK = "https://pub-c5ba255ea192436da56e91e3ef3ecfa5.r2.dev/default-fallback-medellin";

export const config = { runtime: "edge" };

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\r?\n/g, " ")
    .trim();

const slugify = (str) =>
  str?.toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/\s+/g, "-")
    .slice(0, 80) || "";

// Umbral y helpers duplicados a propósito desde src/ciudades.js y
// src/rediseno2027.js (runtime edge, sin import de src/). Si cambian allá,
// cambian aquí también. También en api/sitemap.js.
const MIN_EVENTS_FOR_CIUDAD_PAGE = 8;
const ZONAS_CON_CIUDADES = ["Área Metropolitana", "Oriente Cercano"];
const NOMBRE_REGION = {
  "Área Metropolitana": "el Área Metropolitana de Medellín",
  "Oriente Cercano": "el Oriente cercano a Medellín",
};

function municipioDelEvento(place = "", zona = "") {
  const partes = String(place || "").split(",").map((p) => p.trim()).filter(Boolean);
  const iAntioquia = partes.findIndex((p) => /^antioquia$/i.test(p));
  if (iAntioquia > 0) return normalizarMunicipio(partes[iAntioquia - 1]);
  const ultima = (partes[partes.length - 1] || "").split(/\s[—-]\s/).pop().trim();
  if (partes.length > 1 && ultima && !/\d/.test(ultima) && ultima.length <= 30) {
    return normalizarMunicipio(ultima);
  }
  return zona === "Medellín" ? "Medellín" : null;
}
function normalizarMunicipio(nombre) {
  const n = String(nombre || "").trim();
  return /^medell[ií]n$/i.test(n) ? "Medellín" : n;
}
function ciudadDelEvento(ev) {
  if (!ZONAS_CON_CIUDADES.includes(ev?.zona)) return null;
  const m = municipioDelEvento(ev.place, ev.zona);
  return m && m !== "Medellín" ? m : null;
}
const venueDe = (place = "") => String(place || "").split(",")[0].trim();
function masFrecuentes(valores, n) {
  const c = {};
  for (const v of valores) if (v) c[v] = (c[v] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).slice(0, n).map(([k]) => k);
}
const enumerar = (lista) =>
  lista.length <= 1 ? (lista[0] || "") : `${lista.slice(0, -1).join(", ")} y ${lista[lista.length - 1]}`;
function contenidoCiudad(nombre, zona, events) {
  const venues = masFrecuentes(events.map((e) => venueDe(e.place)), 3);
  const cats = masFrecuentes(events.map((e) => e.category), 3);
  const region = NOMBRE_REGION[zona] || zona;
  const n = events.length;
  const enLugares = venues.length ? ` en lugares como ${enumerar(venues)}` : "";
  const deCats = cats.length ? ` de ${enumerar(cats).toLowerCase()}` : "";
  return {
    metaDescription: `Agenda de eventos en ${nombre}, en ${region}: ${n} planes publicados${deCats}${enLugares}.`,
    heading: `Planes en ${nombre}`,
    intro: `La agenda de ${nombre}, en ${region}: ${n} eventos publicados${deCats}${enLugares}. Toca un evento para ver la fecha, el precio y el lugar.`,
  };
}

const MAX_EVENTOS_EN_BODY = 20;

export default async function handler(req) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug") || url.pathname.replace(/^\/(api\/ciudad-og|ciudad)\/?/, "");

  let shell = null;
  try {
    const shellRes = await fetch(`${url.origin}/index.html`);
    if (shellRes.ok) shell = await shellRes.text();
  } catch { /* seguimos con el fallback */ }

  const canonical = `${DOMINIO}/ciudad/${slug}`;

  if (!shell) return Response.redirect(DOMINIO, 302);

  const servirShell = () => new Response(shell, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });

  let events = [];
  try {
    const zonas = ZONAS_CON_CIUDADES.map((z) => `"${z}"`).join(",");
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/events?estado=eq.aprobado&zona=in.(${encodeURIComponent(zonas)})&select=id,title,date,place,zona,category&order=fecha_real.asc`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
    );
    const data = await res.json();
    if (Array.isArray(data)) events = data.filter((e) => slugify(ciudadDelEvento(e)) === slug);
  } catch { /* sin datos: cae al shell de abajo */ }

  // Ciudad inexistente o bajo el umbral: shell tal cual, igual que la SPA
  // (CiudadPage.jsx manda al home).
  if (events.length < MIN_EVENTS_FOR_CIUDAD_PAGE) return servirShell();

  const nombre = ciudadDelEvento(events[0]);
  const zona = masFrecuentes(events.map((e) => e.zona), 1)[0];
  const content = contenidoCiudad(nombre, zona, events);
  const title = esc(`Planes y eventos en ${nombre}, Antioquia — Medellín Vibra`);
  const description = esc(content.metaDescription);

  const bloque = `
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${IMG_FALLBACK}" />
  <meta property="og:image:secure_url" content="${IMG_FALLBACK}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Medellín Vibra" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${IMG_FALLBACK}" />
`;

  const listaEventos = events
    .slice(0, MAX_EVENTOS_EN_BODY)
    .map((e) => `    <li>${esc(e.title)} — ${esc(e.date || "Fecha por confirmar")} — ${esc(e.place || "Lugar por confirmar")}</li>`)
    .join("\n");

  const cuerpo = `
  <div id="root"></div>
  <main>
    <h1>${esc(content.heading)}</h1>
    <p>${esc(content.intro)}</p>
    <ul>
${listaEventos}
    </ul>
  </main>
`;

  const html = shell
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/gi, "")
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<head>/i, `<head>${bloque}`)
    .replace(/<div id="root"><\/div>/i, cuerpo);

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}
