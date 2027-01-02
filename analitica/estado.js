import { bucketScore, DEFAULT_WEIGHTS, publicService } from "./modelo.js";

const DAY = 86_400_000;
const IDLE = 30 * 60_000;
const SCORE_TTL = 30 * DAY;
export const CONSENT_KEY = "publicola_analytics_consent_v1";
const ACTIVITY_KEY = "publicola_analytics_activity_v1";
const SESSION_KEY = "publicola_analytics_session_v1";
export const INTERNAL_KEY = "publicola_analytics_internal_v1";
const CONSENT_TTL = 180 * DAY;

export function storage(name) {
  try { return window[name]; } catch { return null; }
}

export function read(store, key) {
  try { return JSON.parse(store?.getItem(key) || "null"); } catch { return null; }
}

export function write(store, key, value) {
  try { store?.setItem(key, JSON.stringify(value)); } catch { /* almacenamiento opcional */ }
}

export function remove(store, key) {
  try { store?.removeItem(key); } catch { /* almacenamiento opcional */ }
}

export function preferences(local, now = Date.now()) {
  const saved = read(local, CONSENT_KEY);
  if (saved && Number.isFinite(saved.until) && saved.until > now) {
    return { metrics: saved.metrics === true, replay: saved.replay === true };
  }
  remove(local, CONSENT_KEY);
  return null;
}

export function savePreferences(local, value, now = Date.now()) {
  write(local, CONSENT_KEY, { ...value, until: now + CONSENT_TTL });
}

export function clearMetrics(local, perTab) {
  remove(local, ACTIVITY_KEY);
  remove(perTab, SESSION_KEY);
}

export function makeState(local, perTab, weights = {}, now = Date.now) {
  const points = { ...DEFAULT_WEIGHTS };
  for (const [key, value] of Object.entries(weights)) {
    if (Object.hasOwn(DEFAULT_WEIGHTS, key) && Number.isInteger(value) && value >= 0 && value <= 100) points[key] = value;
  }

  let active;
  let visit;
  const refresh = () => {
    const stored = read(local, ACTIVITY_KEY);
    const previous = stored?.until > now() && stored.signals && stored.services ? stored : active;
    active = previous?.until > now()
      ? previous
      : { until: now() + SCORE_TTL, signals: {}, services: {}, firstSource: null, lastSource: null };
    return active;
  };
  const persist = () => write(local, ACTIVITY_KEY, active);

  function score() {
    let total = 0;
    for (const value of Object.values(active.signals)) {
      if (Number.isInteger(value) && value >= 0 && value <= 100) total += value;
    }
    return Math.min(100, total);
  }

  function award(rule, service = null) {
    refresh();
    const identifier = rule === "service" && service ? "servicio_" + service : rule;
    if (!Object.hasOwn(points, rule) || Object.hasOwn(active.signals, identifier)) return false;
    const before = score();
    active.signals[identifier] = points[rule];
    persist();
    return score() > before;
  }

  return {
    enter(source) {
      refresh();
      const saved = read(perTab, SESSION_KEY) || visit;
      const newSession = !saved || now() - saved.last >= IDLE || now() < saved.last;
      const returning = newSession && Boolean(active.lastVisit);
      visit = newSession
        ? { start: now(), last: now(), count: 0, service: null }
        : saved;
      visit.count = Math.min(999, visit.count + 1);
      visit.last = now();
      const attributed = source === "interno" ? null : source;
      active.firstSource ||= attributed || "directo";
      if (attributed && (attributed !== "directo" || !active.lastSource)) active.lastSource = attributed;
      active.lastVisit = now();
      persist();
      write(perTab, SESSION_KEY, visit);
      return returning;
    },
    viewService(service) {
      refresh();
      const prior = active.services[service];
      const returning = typeof prior === "number" && prior < visit.start;
      active.services[service] = now();
      visit.service = service;
      persist();
      write(perTab, SESSION_KEY, visit);
      award("service", service);
      if (Object.keys(active.services).length > 1) award("multiple_services");
      return returning;
    },
    touch() {
      if (!visit || now() - visit.last < 5000) return;
      // La pausa prolongada entre interacciones inicia otra sesión de esta pestaña.
      if (now() - visit.last >= IDLE) {
        visit = { start: now(), last: now(), count: 1, service: visit.service };
      } else visit.last = now();
      write(perTab, SESSION_KEY, visit);
    },
    award,
    current() {
      refresh();
      const total = score();
      return {
        score: total, band: bucketScore(total), count: visit?.count || 1,
        lastService: publicService(visit?.service),
        first: active.firstSource, last: active.lastSource,
      };
    },
  };
}
