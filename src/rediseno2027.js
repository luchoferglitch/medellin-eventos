// Rediseño 2027: interruptor y utilidades de la portada nueva.
//
// La portada nueva queda "dormida" en producción hasta las 00:00 del 1 de enero
// de 2027, hora Colombia (UTC-5, sin horario de verano), y se activa sola.
//
// Antes de esa hora se ve en:
//   - Los previews de Vercel (hosts *.vercel.app), para revisarla en celular.
//   - Cualquier host de prueba con ?rediseno=2027 en la URL.
// En un preview, ?rediseno=0 muestra la portada actual para comparar.
// En www.medellinvibra.co el parámetro no hace nada: nadie ve la portada antes de tiempo.
//
// Nada de esto toca cómo se registran los clics (registrarClic.js / api/r.js).

export const ACTIVACION_2027 = Date.parse("2027-01-01T05:00:00Z"); // 00:00 del 1-ene-2027 en Bogotá

const HOSTS_PRODUCCION = ["www.medellinvibra.co", "medellinvibra.co"];
const CLAVE_SESION = "mv-rediseno-2027";

export function esRediseno2027(ahora = Date.now()) {
  if (ahora >= ACTIVACION_2027) return true;
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  if (HOSTS_PRODUCCION.includes(host)) return false;
  try {
    const param = new URLSearchParams(window.location.search).get("rediseno");
    if (param === "2027") sessionStorage.setItem(CLAVE_SESION, "1");
    if (param === "0") sessionStorage.setItem(CLAVE_SESION, "0");
    const guardado = sessionStorage.getItem(CLAVE_SESION);
    if (guardado === "1") return true;
    if (guardado === "0") return false;
  } catch { /* sessionStorage bloqueado: sigue con la regla del host */ }
  return host.endsWith(".vercel.app");
}

// Fecha de hoy en Bogotá (YYYY-MM-DD), sin depender de la zona del navegador.
export function hoyBogota(ahora = Date.now()) {
  return new Date(ahora - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Municipio real tomado del campo place (convención "..., Municipio, Antioquia").
// Copia de municipioDelEvento en api/og.js: si cambias algo aquí, cámbialo también allá.
export function municipioDelEvento(place = "", zona = "") {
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
  if (/^medell[ií]n$/i.test(n)) return "Medellín";
  return n;
}

// Un evento sigue vigente si termina hoy o después.
export function vigente(ev, hoy) {
  const fin = ev.fechaFin || ev.fechaReal;
  return !!fin && fin >= hoy;
}

export function ocurreHoy(ev, hoy) {
  const fin = ev.fechaFin || ev.fechaReal;
  return !!ev.fechaReal && ev.fechaReal <= hoy && !!fin && fin >= hoy;
}

export const REGIONES_2027 = [
  { zona: "Medellín", path: "/medellin" },
  { zona: "Área Metropolitana", path: "/area-metropolitana" },
  { zona: "Oriente Cercano", path: "/oriente-cercano" },
];

// Cuenta eventos vigentes por región y por municipio dentro de cada región.
// Solo cuenta municipios que la convención del campo place permite leer;
// los eventos sin municipio legible cuentan en la región pero no en la lista de ciudades.
export function conteosPorRegion(events, hoy) {
  const regiones = {};
  for (const { zona } of REGIONES_2027) regiones[zona] = { total: 0, ciudades: {} };
  for (const ev of events) {
    if (!vigente(ev, hoy)) continue;
    const r = regiones[ev.zona];
    if (!r) continue;
    r.total += 1;
    const m = municipioDelEvento(ev.place, ev.zona);
    if (m && !(ev.zona !== "Medellín" && m === "Medellín")) {
      r.ciudades[m] = (r.ciudades[m] || 0) + 1;
    }
  }
  return regiones;
}
