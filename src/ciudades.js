// Páginas por ciudad (/ciudad/:slug) — rediseño 2027.
//
// Una ciudad es un municipio del Área Metropolitana o del Oriente Cercano, leído
// del campo place con municipioDelEvento (convención "..., Municipio, Antioquia").
// Medellín no tiene página de ciudad: ya tiene la suya como región (/medellin).
//
// Mismo patrón de umbral dinámico que categorías y barrios: la página existe
// solo si la ciudad tiene al menos MIN_EVENTS_FOR_CIUDAD_PAGE eventos aprobados
// (en la tabla, "aprobado" ya son solo los vigentes: los pasados quedan
// "archivado"). Si una ciudad cruza el umbral aparece sola, en la ruta y en el
// sitemap; si cae por debajo, la página manda al home y sale del sitemap.
//
// El umbral es más bajo que el de categorías (15) porque fuera de Medellín el
// volumen es menor. El 23-dic-2026, con 5, calificaban Sabaneta (13), Bello (9),
// Rionegro (9), Envigado (7) e Itagüí (6). Lo eligió Luis para que más municipios
// tengan página.
// Duplicado a propósito en api/sitemap.js y api/ciudad-og.js (runtime edge, sin
// import de src/): si lo cambias aquí, cámbialo allá.
import { municipioDelEvento } from "./rediseno2027";

export const MIN_EVENTS_FOR_CIUDAD_PAGE = 5;

export const ZONAS_CON_CIUDADES = ["Área Metropolitana", "Oriente Cercano"];

export const slugCiudad = (str) =>
  str?.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/\s+/g, "-")
    .slice(0, 80) || "";

// Ciudad de un evento crudo o mapeado (usa place y zona), o null.
export function ciudadDelEvento(ev) {
  if (!ZONAS_CON_CIUDADES.includes(ev?.zona)) return null;
  const m = municipioDelEvento(ev.place, ev.zona);
  return m && m !== "Medellín" ? m : null;
}

// { "Sabaneta": 13, ... } con todos los eventos que se pasen.
export function contarCiudades(events) {
  const conteo = {};
  for (const ev of events || []) {
    const c = ciudadDelEvento(ev);
    if (c) conteo[c] = (conteo[c] || 0) + 1;
  }
  return conteo;
}

export const rutaCiudad = (nombre) => `/ciudad/${slugCiudad(nombre)}`;

// Nombre del lugar: la primera parte de place ("DAVIarena, Cra. 49 ..." → "DAVIarena").
export const venueDe = (place = "") => String(place || "").split(",")[0].trim();

// Los n valores más frecuentes de una lista, en orden.
export function masFrecuentes(valores, n) {
  const c = {};
  for (const v of valores) if (v) c[v] = (c[v] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).slice(0, n).map(([k]) => k);
}

// "A", "A y B", "A, B y C"
export const enumerar = (lista) =>
  lista.length <= 1 ? (lista[0] || "") : `${lista.slice(0, -1).join(", ")} y ${lista[lista.length - 1]}`;

export const NOMBRE_REGION = {
  "Área Metropolitana": "el Área Metropolitana de Medellín",
  "Oriente Cercano": "el Oriente cercano a Medellín",
};

export const RUTA_REGION = {
  "Área Metropolitana": "/area-metropolitana",
  "Oriente Cercano": "/oriente-cercano",
};

// Textos armados solo con datos reales de la tabla (lugares y categorías de los
// eventos publicados), nunca inventados. Copia exacta en api/ciudad-og.js.
export function contenidoCiudad(nombre, zona, events) {
  const venues = masFrecuentes(events.map((e) => venueDe(e.place)), 3);
  const cats = masFrecuentes(events.map((e) => e.category), 3);
  const region = NOMBRE_REGION[zona] || zona;
  const n = events.length;
  const enLugares = venues.length ? ` en lugares como ${enumerar(venues)}` : "";
  const deCats = cats.length ? ` de ${enumerar(cats).toLowerCase()}` : "";
  return {
    title: `Planes y eventos en ${nombre}, Antioquia — Medellín Vibra`,
    metaDescription: `Agenda de eventos en ${nombre}, en ${region}: ${n} planes publicados${deCats}${enLugares}.`,
    heading: `Planes en ${nombre}`,
    intro: `La agenda de ${nombre}, en ${region}: ${n} eventos publicados${deCats}${enLugares}. Toca un evento para ver la fecha, el precio y el lugar.`,
  };
}
