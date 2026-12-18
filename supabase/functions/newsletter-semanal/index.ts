import { NEWSLETTER_I18N, resolveLang, buildSemanaLabel, type Lang } from "./i18n.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const FROM_EMAIL = "hola@medellinvibra.co";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SITE = "https://www.medellinvibra.co";
const IMG_FALLBACK = "https://pub-c5ba255ea192436da56e91e3ef3ecfa5.r2.dev/default-fallback-medellin";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const CAT_EMOJI: Record<string, string> = {
  "Música": "🎵", "Arte": "🎨", "Comedia": "😂", "Tech": "💻",
  "Gastronomía": "🍽️", "Baile": "💃", "Deportes": "⚽",
  "Teatro": "🎭", "Bienestar": "🧘", "Académicos": "📚",
};

// DIAS/MESES_CORTO son solo para las fechas de cada evento (formatFecha), que
// siempre van en español — nunca se traducen. El rótulo del rango de la
// semana en el header sí se traduce, vía buildSemanaLabel en i18n.ts.
const DIAS = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const MESES_CORTO = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

function slugify(str: string) {
  return String(str)
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function formatFecha(isoStr: string | null, isoFin: string | null): string {
  if (!isoStr) return "";
  const [y, m, d] = isoStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const diaStr = `${DIAS[dt.getDay()]} ${d} ${MESES_CORTO[m - 1]}`;
  if (isoFin && isoFin !== isoStr) {
    const [y2, m2, d2] = isoFin.split("-").map(Number);
    const dt2 = new Date(y2, m2 - 1, d2);
    return `${diaStr} - ${DIAS[dt2.getDay()]} ${d2} ${MESES_CORTO[m2 - 1]}`;
  }
  return diaStr;
}

// `time` es texto libre tal como se escribió en la base ("2:00 p. m.",
// "19 dic: 3:00 y 7:00 p.m. — 20 dic: 11:00 a.m.", "Desde las 6:00 p. m.").
// Se muestra completo, sin recortarlo a 5 caracteres ni reemplazar ":" por "h"
// (eso producía "19 di", "2h00", "4h00" en el boletín del 18 dic 2026). Solo se
// normalizan espacios, se escapa HTML y se acorta en una palabra si es muy largo.
function formatHora(time: string | null | undefined): string {
  if (!time) return "";
  let t = String(time).replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (t.length > 70) {
    const corte = t.lastIndexOf(" ", 67);
    t = t.slice(0, corte > 30 ? corte : 67).replace(/[\s,;:—–-]+$/, "") + "…";
  }
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Elige los eventos del boletín repartidos en la semana. Antes se tomaban los
// primeros 8 por fecha_real, y como el sábado suele concentrar muchos eventos,
// el boletín del 18 dic 2026 salió con los 8 entre el 19 y el 21 aunque el
// asunto decía "del 19 al 26".
// 1) Todos los Destacado primero (hasta el tope).
// 2) El resto, por turnos entre días: un evento por día en cada vuelta, del
//    día más cercano al más lejano, hasta completar el tope.
// 3) Dentro de cada día se prefiere: imagen propia, hora escrita y enlace de
//    compra; y en la primera vuelta no se repite organizador.
function seleccionarEventos(lista: any[], tope: number): any[] {
  const esFallback = (e: any) => !e.image_url || String(e.image_url).includes("default-fallback");
  const puntaje = (e: any) =>
    (esFallback(e) ? 0 : 4) + ((e.time || "").trim() ? 2 : 0) + ((e.ticket_link || "").trim() ? 1 : 0);

  const destacados = lista.filter((e) => e.tag === "Destacado").slice(0, tope);
  const elegidos: any[] = [...destacados];
  const usados = new Set(elegidos.map((e) => e.id));
  const organizadores = new Set(elegidos.map((e) => (e.organizer_name || "").toLowerCase()));

  const porDia = new Map<string, any[]>();
  for (const e of lista) {
    if (usados.has(e.id)) continue;
    const k = e.fecha_real || "";
    if (!porDia.has(k)) porDia.set(k, []);
    porDia.get(k)!.push(e);
  }
  const dias = [...porDia.keys()].sort();
  for (const d of dias) porDia.get(d)!.sort((a, b) => puntaje(b) - puntaje(a));

  let vuelta = 0;
  while (elegidos.length < tope && dias.some((d) => porDia.get(d)!.length > 0)) {
    for (const d of dias) {
      if (elegidos.length >= tope) break;
      const cola = porDia.get(d)!;
      if (cola.length === 0) continue;
      let i = 0;
      if (vuelta === 0) {
        const j = cola.findIndex((e) => !organizadores.has((e.organizer_name || "").toLowerCase()));
        i = j >= 0 ? j : 0;
      }
      const [e] = cola.splice(i, 1);
      elegidos.push(e);
      organizadores.add((e.organizer_name || "").toLowerCase());
    }
    vuelta++;
  }

  const resto = elegidos.slice(destacados.length)
    .sort((a, b) => String(a.fecha_real).localeCompare(String(b.fecha_real)));
  return [...destacados, ...resto];
}

async function logNewsletter(
  estado: "ok" | "parcial" | "error",
  destinatarios: number | null,
  enviados: number,
  errores: number,
  mensajeError: string | null,
  desgloseIdioma: string | null,
) {
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/newsletter_log`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
      },
      body: JSON.stringify({
        estado,
        destinatarios,
        enviados,
        errores,
        mensaje_error: mensajeError,
        desglose_idioma: desgloseIdioma,
      }),
    });
  } catch (_e) {
    // Si el log falla, no debe tumbar el envío del newsletter.
  }
}

// "es:54, en:2, pt:1" — cuenta cuántos destinatarios había por idioma en esta
// corrida. Sirve sobre todo para saber si la traducción se está usando de
// verdad, ya que hoy el 100% de subscribers.idioma es 'es' por defecto.
function formatDesgloseIdioma(subscribers: { idioma?: string | null }[]): string {
  const counts: Partial<Record<Lang, number>> = {};
  for (const sub of subscribers) {
    const lang = resolveLang(sub.idioma);
    counts[lang] = (counts[lang] || 0) + 1;
  }
  return Object.entries(counts).map(([lang, n]) => `${lang}:${n}`).join(", ");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // destinatarios queda en null hasta que se conoce el conteo real de
  // suscriptores. Si el error ocurre antes de ese punto, se loguea NULL
  // en vez de 0, para distinguir "no llegué a contar" de "conté 0 reales".
  let destinatarios: number | null = null;

  try {
    // Filtrar desde mañana para no mostrar eventos que ya pasaron hoy
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 8);
    const mananaStr = manana.toISOString().split("T")[0];
    const nextWeekStr = nextWeek.toISOString().split("T")[0];

    // Traer TODOS los eventos aprobados de la próxima semana (tope amplio para
    // no perder eventos Destacado que caigan tarde en el orden por fecha).
    // El recorte a 8 se hace después de priorizar Destacado, no antes.
    const eventsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/events?estado=eq.aprobado&fecha_real=gte.${mananaStr}&fecha_real=lte.${nextWeekStr}&order=fecha_real.asc,time.asc.nullslast&limit=200`,
      { headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}` } }
    );
    let events = await eventsRes.json();

    events = seleccionarEventos(Array.isArray(events) ? events : [], 8);

    const subsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/subscribers?activo=eq.true&select=email,nombre,idioma`,
      { headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}` } }
    );
    const subscribers = await subsRes.json();
    destinatarios = subscribers.length;

    // Patrocinador vigente del envío (a lo sumo uno — no_solape_patrocinadores lo
    // garantiza a nivel de base de datos). "hoy" se resuelve contra fecha_inicio/
    // fecha_fin (date, sin hora) tal como los escribió el admin en Table Editor;
    // este cron corre una vez a la semana a una hora fija (13:00 UTC = 8am
    // Colombia, ver newsletter-semanal-viernes), lejos de cualquier medianoche,
    // así que no hace falta el ajuste de offset Bogotá que sí es necesario en
    // consultas que corren en cualquier momento del día (ver fetchOrgClicks en
    // App.jsx). Sin patrocinador activo, patrocinador queda null y el bloque
    // simplemente no se arma — el correo queda idéntico al de antes de esto.
    const hoyStr = new Date().toISOString().split("T")[0];
    const patrocinadorRes = await fetch(
      `${SUPABASE_URL}/rest/v1/newsletter_patrocinador?fecha_inicio=lte.${hoyStr}&fecha_fin=gte.${hoyStr}&limit=1`,
      { headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}` } }
    );
    const patrocinadorRows = await patrocinadorRes.json();
    const patrocinador = patrocinadorRows?.[0] ?? null;

    if (!subscribers.length) {
      await logNewsletter("ok", 0, 0, 0, null, null);
      return new Response(JSON.stringify({ message: "Sin suscriptores" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Las tarjetas de evento dependen del idioma solo por los botones fijos
    // ("Comprar boleta →", "Ver detalle →") y el estado vacío — el contenido
    // del evento (título, categoría, precio, lugar) siempre va en español,
    // tal cual viene de la BD. Se arma una vez por idioma presente entre los
    // suscriptores (como mucho 4), no una vez por persona.
    function buildEventCards(lang: Lang): string {
      const t = NEWSLETTER_I18N[lang];
      if (events.length === 0) {
        return `<p style="color:#888;text-align:center;padding:32px 0;">${t.emptyEvents}</p>`;
      }
      return events.map((ev: any) => {
        const isDestacado = ev.tag === "Destacado";
        const emoji = CAT_EMOJI[ev.category] || "📅";
        const price = ev.price === "Gratis"
          ? `<span style="color:#059669;font-weight:700;">Gratis ✓</span>`
          : `<span style="color:#C8860A;font-weight:700;">${ev.price || "Consultar boletería"}</span>`;
        const image = ev.image_url || IMG_FALLBACK;
        const eventUrl = `${SITE}/evento/${slugify(ev.title)}-${ev.id}`;
        const fechaDisplay = formatFecha(ev.fecha_real, ev.fecha_fin);
        const horaTexto = formatHora(ev.time);
        const horaDisplay = horaTexto ? ` · ${horaTexto}` : "";
        const ticketBtn = ev.ticket_link
          ? `<a href="${SITE}/api/r?event_id=${ev.id}&page=email_newsletter" style="display:inline-block;margin-top:8px;margin-right:8px;background:#1a1a1a;color:white;padding:7px 16px;border-radius:8px;text-decoration:none;font-size:12px;font-weight:700;">${t.ticketBtn}</a>`
          : "";
        const destacadoBadge = isDestacado
          ? `<span style="display:inline-block;background:#C8860A;color:white;font-size:11px;font-weight:800;letter-spacing:0.3px;padding:3px 9px;border-radius:100px;margin-left:8px;vertical-align:middle;white-space:nowrap;">★ Destacado</span>`
          : "";
        const cardBorder = isDestacado ? "2px solid #D9A521" : "1px solid #ece8dd";
        const cardBg = isDestacado ? "#FFF9EC" : "white";
        const cardShadow = isDestacado ? "0 4px 14px rgba(200,134,10,0.28)" : "0 2px 8px rgba(0,0,0,0.05)";
        const topBorder = isDestacado ? "4px solid #D9A521" : "3px solid #C8860A";
        return `
          <div style="background:${cardBg};border-radius:14px;margin-bottom:24px;overflow:hidden;border:${cardBorder};box-shadow:${cardShadow};">
            <a href="${eventUrl}" style="text-decoration:none;display:block;">
              <img src="${image}" alt="${ev.title}" style="width:100%;height:220px;object-fit:cover;display:block;" />
            </a>
            <div style="padding:20px;border-top:${topBorder};">
              <div style="font-size:12px;color:#C8860A;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">${emoji} ${ev.category}</div>
              <a href="${eventUrl}" style="text-decoration:none;">
                <h3 style="margin:0 0 10px;color:#1a1a1a;font-size:18px;line-height:1.3;">${ev.title}${destacadoBadge}</h3>
              </a>
              <p style="margin:4px 0;color:#444;font-size:14px;">📅 <strong>${fechaDisplay}${horaDisplay}</strong></p>
              <p style="margin:4px 0;color:#666;font-size:13px;">📍 ${ev.place}</p>
              <div style="margin-top:14px;display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
                <span style="font-size:14px;">${price}</span>
                ${ticketBtn}
                <a href="${eventUrl}" style="display:inline-block;background:#C8860A;color:white;padding:7px 16px;border-radius:8px;text-decoration:none;font-size:12px;font-weight:700;">${t.detailBtn}</a>
              </div>
            </div>
          </div>
        `;
      }).join("");
    }

    const today = new Date();

    // Cache por idioma: cada idioma presente entre los suscriptores arma su
    // HTML de eventos, su rótulo de semana y su asunto una sola vez, no una
    // vez por persona.
    const eventCardsByLang = new Map<Lang, string>();
    const asuntoByLang = new Map<Lang, string>();
    const semanaLabelByLang = new Map<Lang, string>();
    function getEventCards(lang: Lang): string {
      if (!eventCardsByLang.has(lang)) eventCardsByLang.set(lang, buildEventCards(lang));
      return eventCardsByLang.get(lang)!;
    }
    function getSemanaLabel(lang: Lang): string {
      if (!semanaLabelByLang.has(lang)) {
        semanaLabelByLang.set(lang, buildSemanaLabel(manana.getDate(), nextWeek.getDate(), nextWeek.getMonth(), lang));
      }
      return semanaLabelByLang.get(lang)!;
    }
    function getAsunto(lang: Lang): string {
      if (!asuntoByLang.has(lang)) {
        const asuntos = NEWSLETTER_I18N[lang].asuntos(events.length, getSemanaLabel(lang));
        asuntoByLang.set(lang, asuntos[today.getDate() % asuntos.length]);
      }
      return asuntoByLang.get(lang)!;
    }

    // Bloque de patrocinador: la etiqueta ("Este boletín es presentado por") se
    // traduce por idioma, pero nombre/mensaje/link del patrocinador NUNCA se
    // traducen — igual que el contenido de cada evento, vienen tal cual los
    // escribió una vez el patrocinador, siempre en español. Sin patrocinador
    // vigente devuelve "" y no deja ningún rastro en el HTML (mismo patrón que
    // ticketBtn/destacadoBadge en buildEventCards).
    function buildPatrocinadorBlock(lang: Lang): string {
      if (!patrocinador) return "";
      const t = NEWSLETTER_I18N[lang];
      const logo = patrocinador.logo_url
        ? `<img src="${patrocinador.logo_url}" alt="${patrocinador.nombre}" style="height:28px;max-width:120px;object-fit:contain;vertical-align:middle;margin-right:8px;" />`
        : "";
      const nombreHtml = patrocinador.link
        ? `<a href="${patrocinador.link}" style="color:#C8860A;text-decoration:none;font-weight:800;">${patrocinador.nombre}</a>`
        : `<span style="color:#C8860A;font-weight:800;">${patrocinador.nombre}</span>`;
      return `
        <div style="background:#fff;border-bottom:1px solid #ece8dd;padding:10px 24px;text-align:center;">
          <span style="font-size:12px;color:#888;">${t.patrocinadoPor}</span>
          <div style="margin-top:4px;">${logo}<span style="font-size:14px;">${nombreHtml}</span></div>
          <div style="font-size:12px;color:#666;margin-top:2px;">${patrocinador.mensaje}</div>
        </div>
      `;
    }

    const buildHtml = (nombre: string, email: string, lang: Lang) => {
      const t = NEWSLETTER_I18N[lang];
      const unsubscribeToken = btoa(email);
      const unsubscribeUrl = `${SITE}/api/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
      return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f0ede6;">
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#f5f3ef;">
        <!-- Header -->
        <div style="background:#C8860A;padding:32px 24px;text-align:center;">
          <h1 style="color:white;margin:0;font-size:30px;letter-spacing:3px;font-weight:900;">MEDELLÍN VIBRA</h1>
          <p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:14px;letter-spacing:0.5px;">${t.subtitleAgenda} — ${getSemanaLabel(lang)}</p>
        </div>
        <!-- Patrocinador (vacío si no hay ninguno vigente) -->
        ${buildPatrocinadorBlock(lang)}
        <!-- Saludo -->
        <div style="padding:28px 24px 0;">
          <p style="color:#333;font-size:16px;margin:0 0 6px;">${t.hi}${nombre ? " <strong>" + nombre + "</strong>" : ""}! 👋</p>
          <p style="color:#666;font-size:14px;margin:0 0 28px;">${t.intro(events.length)}</p>
        </div>
        <!-- Eventos -->
        <div style="padding:0 24px;">
          ${getEventCards(lang)}
        </div>
        <!-- CTA -->
        <div style="text-align:center;padding:8px 24px 36px;">
          <a href="${SITE}" style="display:inline-block;background:#C8860A;color:white;padding:16px 40px;border-radius:100px;text-decoration:none;font-weight:800;font-size:16px;letter-spacing:0.5px;">${t.ctaBtn}</a>
          <p style="color:#888;font-size:12px;margin:16px 0 0;">${t.ctaSub}</p>
        </div>
        <!-- Footer -->
        <div style="background:#1a1a1a;padding:24px;text-align:center;">
          <p style="color:#C8860A;font-size:16px;font-weight:700;margin:0 0 4px;">MEDELLÍN VIBRA</p>
          <p style="color:#888;font-size:12px;margin:0;"><a href="${SITE}" style="color:#C8860A;text-decoration:none;">medellinvibra.co</a></p>
          <p style="color:#555;font-size:11px;margin:16px 0 0;">${t.footerReceived}</p>
          <p style="margin:8px 0 0;"><a href="${unsubscribeUrl}" style="color:#666;font-size:11px;">${t.unsubscribe}</a></p>
        </div>
      </div>
      </body></html>`;
    };

    let enviados = 0;
    let errores = 0;

    for (const sub of subscribers) {
      const lang = resolveLang(sub.idioma);
      const html = buildHtml(sub.nombre || "", sub.email, lang);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `Medellín Vibra <${FROM_EMAIL}>`,
          to: [sub.email],
          subject: getAsunto(lang),
          html,
        }),
      });
      if (res.ok) enviados++;
      else errores++;
      await new Promise(r => setTimeout(r, 120));
    }

    const estado = errores === 0 ? "ok" : (enviados === 0 ? "error" : "parcial");
    const mensajeError = estado === "error" ? "Todos los envíos a Resend fallaron" : null;
    const desgloseIdioma = formatDesgloseIdioma(subscribers);
    await logNewsletter(estado, destinatarios, enviados, errores, mensajeError, desgloseIdioma);

    return new Response(
      JSON.stringify({ message: "Newsletter enviado", enviados, errores, eventos: events.length, semana: getSemanaLabel("es") }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const mensajeError = err instanceof Error ? err.message : String(err);
    await logNewsletter("error", destinatarios, 0, 0, mensajeError, null);
    return new Response(
      JSON.stringify({ error: mensajeError }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

