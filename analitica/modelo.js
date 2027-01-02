import { ROUTES, SERVICES } from "./rutas.js";

export const ORIGIN = "https://publicola.com.do";
export const SCROLL_LEVELS = [10, 25, 50, 75, 90, 100];
export const ACTIVE_LEVELS = [10, 30, 60, 120, 180, 300, 600];
export const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
export const PARAMS = [
  "element_id", "element_category", "element_location", "service_name", "page_path", "page_location",
  "page_referrer", "origin_page", "position", "interaction_type", "scroll_depth", "engagement_seconds",
  "elapsed_seconds", "session_page_count", ...CAMPAIGN_KEYS, "first_source", "last_source", "outcome", "stage",
  "lead_band", "lead_score",
];
export const EVENTS = new Set([
  "page_view", "scroll_depth", "active_time", "intent_level", "link_click", "button_click", "section_view",
  "click_whatsapp", "click_phone", "click_email", "click_contact", "click_quote", "click_schedule", "click_pricing",
  "click_hire", "generate_lead", "appointment_booked", "quote_confirmed",
  "view_service", "click_service", "service_details", "service_interest", "service_contact", "service_return",
  "menu_click", "footer_click", "image_click", "card_click", "faq_open", "external_link_click", "social_click",
  "file_download", "video_start", "video_complete", "internal_search", "search_no_results",
  "form_view", "form_start", "form_progress", "form_error", "form_abandon", "form_submit", "form_success",
]);
export const CONTACT_ACTIONS = new Set([
  "click_whatsapp", "click_phone", "click_email", "click_contact", "click_quote", "click_schedule", "click_hire",
]);
export const REPLAY_EVENTS = new Set([
  "view_service", "service_details", "service_interest", "click_whatsapp", "click_phone", "click_email",
  "click_quote", "click_contact", "internal_search", "search_no_results", "form_start", "form_submit", "generate_lead",
]);
export const STAGE = {
  page_view: "entrada",
  view_service: "servicio",
  service_details: "detalle",
  service_interest: "interes",
  form_start: "inicio_formulario",
  form_success: "solicitud",
  generate_lead: "prospecto",
};
export const DEFAULT_WEIGHTS = Object.freeze({
  service: 5, reading: 5, active: 10, multiple_services: 10, returning: 15, pricing: 20,
  download: 20, faq: 5, form: 25, whatsapp: 30, quote: 50,
});

const REFERRERS = [
  [/^([a-z]+\.)?google\.(com|com\.do|es|co\.uk)$/, "google"],
  [/^([a-z]+\.)?facebook\.com$/, "facebook"],
  [/^([a-z]+\.)?instagram\.com$/, "instagram"],
  [/^([a-z]+\.)?linkedin\.com$/, "linkedin"],
  [/^(www\.)?(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/^(www\.)?(x\.com|twitter\.com|t\.co)$/, "x"],
  [/^(www\.)?(youtube\.com|youtu\.be)$/, "youtube"],
];
const OFFICIAL_PROCESS = /^[a-z]{2,20}(?:-[a-z]{2,12}){1,4}-20[0-9]{2}-[0-9]{1,8}$/i;

export function publicRoute(path) {
  let route = path.replace(/\/index\.html$/, "/");
  if (route !== "/" && !route.endsWith("/") && !route.includes(".")) route += "/";
  return ROUTES.has(route) ? route : null;
}

export function publicService(value) {
  return SERVICES.has(value) ? value : null;
}

export function serviceOf(route) {
  return publicService(route?.match(/^\/servicios\/([^/]+)\//)?.[1]);
}

export function safeToken(value) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,95}$/.test(value) ? value : null;
}

export function bucketScore(score) {
  if (score >= 80) return "muy_alto";
  if (score >= 60) return "alto";
  if (score >= 40) return "moderado";
  if (score >= 20) return "bajo";
  return "exploratorio";
}

export function campaignContext(url, referrer, utm, anchorAllowed = false) {
  const path = publicRoute(url.pathname);
  if (!path) return null;
  const campaign = {};
  let safe = !url.hash || anchorAllowed;
  let replaySafe = safe;
  const seen = new Set();
  for (const [key, value] of url.searchParams) {
    if (seen.has(key)) {
      safe = false;
      replaySafe = false;
      continue;
    }
    seen.add(key);
    if (CAMPAIGN_KEYS.includes(key) && utm[key]?.includes(value) && safeToken(value)) {
      campaign[key] = value;
    } else if (path === "/contacto/" && key === "codigo" && OFFICIAL_PROCESS.test(value)) {
      replaySafe = false;
    } else {
      safe = false;
      replaySafe = false;
    }
  }
  let source = "directo";
  let previous = null;
  let pageReferrer = "";
  if (referrer) {
    try {
      const referring = new URL(referrer);
      if (referring.origin === url.origin || referring.origin === ORIGIN) {
        previous = publicRoute(referring.pathname);
        if (previous) pageReferrer = ORIGIN + previous;
        if (referring.search || !previous || referring.hash) replaySafe = false;
        source = "interno";
      } else if (referring.protocol === "https:" || referring.protocol === "http:") {
        const match = REFERRERS.find(([host]) => host.test(referring.hostname));
        source = match ? match[1] : "referencia";
        if (match) pageReferrer = referring.origin + "/";
        if (referring.pathname !== "/" || referring.search || referring.hash) replaySafe = false;
      } else {
        replaySafe = false;
      }
    } catch {
      replaySafe = false;
    }
  }
  const query = new URLSearchParams(campaign).toString();
  return {
    path, previous, safe, replaySafe, campaign, source: campaign.utm_source || source,
    pageLocation: ORIGIN + path + (query ? "?" + query : ""), pageReferrer,
  };
}

export function elementData(element) {
  const d = element?.dataset || {};
  return {
    element_id: safeToken(d.analyticsId),
    element_category: safeToken(d.analyticsCategory),
    element_location: safeToken(d.analyticsLocation),
    service_name: publicService(d.analyticsService),
    position: /^\d{1,3}$/.test(d.analyticsPosition || "") ? Number(d.analyticsPosition) : null,
  };
}
