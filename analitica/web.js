import {
  ACTIVE_LEVELS, campaignContext, CONTACT_ACTIONS, elementData, EVENTS, PARAMS, publicRoute,
  REPLAY_EVENTS, safeToken, SCROLL_LEVELS, serviceOf, STAGE,
} from "./modelo.js";
import {
  clearMetrics, CONSENT_KEY, INTERNAL_KEY, makeState, preferences, read, remove, savePreferences, storage, write,
} from "./estado.js";
import { availableVendors, vendors } from "./proveedores.js";
import { preferenceControl } from "./preferencias.js";

const FORM_SELECTOR = "form[data-analytics-id]:not([role=search])";
const IDLE_READING = 60_000;
const ERROR_REASONS = new Set(["validation", "rate_limited", "network", "server"]);
const SEARCH_SOURCES = new Set(["licitaciones", "guias"]);

function contextFor(config) {
  const url = new URL(location.href);
  const hash = url.hash.slice(1);
  const anchorAllowed = Boolean(safeToken(hash) && document.getElementById(hash));
  return campaignContext(url, document.referrer, config.utm || {}, anchorAllowed);
}

export function start(config, { dryRun = false } = {}) {
  let context = contextFor(config);
  if (!context || !document.body || !document.querySelector("script[data-publicola-analytics]")) return;
  const available = availableVendors(config, dryRun);
  if (!available.metrics && !available.replay) return;
  const local = storage("localStorage");
  const perTab = storage("sessionStorage");
  const provider = vendors(config, dryRun);
  const state = makeState(local, perTab, config.weights);
  let selected = preferences(local);
  let metrics = false;
  let replay = false;
  let initialized = false;
  let currentService = serviceOf(context.path);
  let sessionBand = null;
  let qualified = false;
  let startedAt = 0;
  let latestActivity = 0;
  let lastMeasure = 0;
  let activeMs = 0;
  let timingVisible = !document.hidden;
  let maxScroll = 0;
  let scrollQueued = false;
  let timer = null;
  let observer = null;
  let seen = new Set();
  let forms = new WeakMap();
  let observedForms = new Set();
  let videos = new WeakSet();

  function emit(name, details = {}, stage = null) {
    if (!EVENTS.has(name) || (!metrics && !replay)) return;
    const present = metrics ? state.current() : {};
    const data = Object.fromEntries(PARAMS.map(key => [key, null]));
    const service = details.service_name || currentService || null;
    Object.assign(data, details, context.campaign, {
      service_name: service,
      page_path: context.path,
      page_location: context.pageLocation,
      page_referrer: context.pageReferrer,
      origin_page: context.previous,
      scroll_depth: details.scroll_depth ?? maxScroll,
      engagement_seconds: Math.floor(activeMs / 1000),
      elapsed_seconds: startedAt ? Math.min(86_400, Math.floor((performance.now() - startedAt) / 1000)) : 0,
      session_page_count: present.count ?? null,
      first_source: present.first ?? null,
      last_source: present.last ?? null,
      stage: stage || STAGE[name] || (CONTACT_ACTIONS.has(name) ? "contacto" : null),
      lead_band: present.band ?? null,
      lead_score: present.score ?? null,
    });
    provider.emit(name, data, { metrics, replay: replay && REPLAY_EVENTS.has(name) });
    if (metrics && name !== "intent_level" && present.band !== sessionBand) {
      sessionBand = present.band;
      if (sessionBand) emit("intent_level", { service_name: service, outcome: sessionBand });
    }
  }

  function once(key, run) {
    if (seen.has(key)) return;
    seen.add(key);
    run();
  }

  function setScoringRule(rule) {
    if (metrics) state.award(rule);
  }

  function activity() {
    if (!metrics || document.hidden) return;
    latestActivity = performance.now();
    state.touch();
  }

  function serviceInterest() {
    if (!metrics || !currentService || qualified || activeMs < 30_000 || maxScroll < 50) return;
    qualified = true;
    emit("service_interest", { outcome: "lectura_activa" });
  }

  function measureTime() {
    if (!metrics) return;
    const now = performance.now();
    const activeUntil = Math.min(now, latestActivity + IDLE_READING);
    if (timingVisible) activeMs += Math.max(0, activeUntil - lastMeasure);
    lastMeasure = now;
    const seconds = Math.floor(activeMs / 1000);
    for (const level of ACTIVE_LEVELS) {
      if (seconds < level) break;
      once("active_" + level, () => {
        if (level === 120) setScoringRule("active");
        emit("active_time", { interaction_type: "tiempo_activo", outcome: "seg_" + level }, level === 10 ? "exploracion" : null);
      });
    }
    serviceInterest();
  }

  function measureScroll() {
    if (!metrics || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      if (!metrics || document.hidden) return;
      const element = document.scrollingElement;
      if (!element || !element.scrollHeight) return;
      const bottom = Math.max(0, element.scrollTop) + innerHeight;
      const percent = Math.min(100, Math.floor((bottom + 1) * 100 / element.scrollHeight));
      maxScroll = Math.max(maxScroll, percent);
      for (const level of SCROLL_LEVELS) {
        if (percent < level) break;
        once("scroll_" + level, () => {
          if (level === 75) setScoringRule("reading");
          emit("scroll_depth", { scroll_depth: level, interaction_type: "desplazamiento" }, level === 25 ? "exploracion" : null);
        });
      }
      serviceInterest();
    });
  }

  function formState(form) {
    if (!forms.has(form)) {
      const inputs = [...form.elements].filter(
        field => field.matches("textarea, select, input") &&
          !["hidden", "button", "submit", "reset", "file", "password"].includes(field.type) &&
          !field.closest("[hidden]") && field.name !== "no_llenar" && !field.disabled
      );
      const fields = new Map();
      for (const field of inputs) fields.set(field, field.name || field);
      forms.set(form, { fields, count: new Set(fields.values()).size, touched: new Set(), milestones: new Set(),
        started: false, complete: false, pending: false, visible: false });
      observedForms.add(form);
    }
    return forms.get(form);
  }

  function recordForm(form, name, outcome = null, progress = null) {
    const fields = elementData(form);
    if (!fields.element_id) return;
    fields.service_name ||= currentService || (metrics ? state.current().lastService : null);
    emit(name, {
      ...fields,
      interaction_type: "formulario",
      outcome,
      position: progress,
    });
  }

  function showForm(form) {
    if (form.closest("[hidden]")) return;
    const info = formState(form);
    if (!info.visible) {
      info.visible = true;
      recordForm(form, "form_view");
    }
  }

  function beginForm(form) {
    const info = formState(form);
    showForm(form);
    if (!info.started || info.complete) {
      info.touched.clear();
      info.milestones.clear();
      info.started = true;
      info.complete = false;
      setScoringRule("form");
      recordForm(form, "form_start");
    }
    return info;
  }

  function listenFormInput(event) {
    if ((!metrics && !replay) || !event.isTrusted || !(event.target instanceof HTMLElement)) return;
    const form = event.target.closest(FORM_SELECTOR);
    if (!form || !event.target.matches("input, textarea, select")) return;
    const info = formState(form);
    const field = info.fields.get(event.target);
    if (!field) return;
    beginForm(form);
    info.touched.add(field);
    for (const level of [25, 50, 75, 100]) {
      if (100 * info.touched.size < level * info.count || info.milestones.has(level)) continue;
      info.milestones.add(level);
      recordForm(form, "form_progress", "campos_interactuados", level);
    }
  }

  function actionData(event, element) {
    const fields = elementData(element);
    if (fields.position === null && fields.element_location) {
      const sameRegion = document.querySelectorAll('[data-analytics-location="' + fields.element_location + '"]');
      const index = Array.prototype.indexOf.call(sameRegion, element);
      fields.position = index < 0 ? null : Math.min(index + 1, 999);
    }
    return { ...fields, interaction_type: event.detail === 0 ? "teclado" : "clic" };
  }

  function click(event) {
    if ((!metrics && !replay) || !event.isTrusted || (event.button !== 0 && event.button !== 1)) return;
    const element = event.target instanceof Element ? event.target.closest("[data-analytics-action]") : null;
    if (!element || element.matches("form, summary, video")) return;
    const name = element.dataset.analyticsAction;
    if (!EVENTS.has(name)) return;
    activity();
    const details = actionData(event, element);
    measureTime();
    if (name === "click_whatsapp") setScoringRule("whatsapp");
    if (name === "click_pricing") setScoringRule("pricing");
    if (name === "file_download") setScoringRule("download");
    if (CONTACT_ACTIONS.has(name)) details.service_name ||= currentService || (metrics ? state.current().lastService : null);
    emit(name, details);
    if (CONTACT_ACTIONS.has(name) && details.service_name) emit("service_contact", details);
    if (details.element_location === "pie" && name !== "footer_click") emit("footer_click", details);
    if (["menu", "encabezado"].includes(details.element_location) && name !== "menu_click") emit("menu_click", details);
    if (name !== "image_click" && event.target.closest("img") && !element.textContent.trim()) emit("image_click", details);
    if (name === "click_whatsapp" && element.dataset.analyticsQuote === "true") emit("click_quote", details);
  }

  function detailToggled(event) {
    if ((!metrics && !replay) || !event.target.matches?.("details[open]")) return;
    const summary = event.target.querySelector(":scope > summary[data-analytics-id]");
    if (!summary) return;
    const details = { ...elementData(summary), interaction_type: "apertura" };
    if (summary.dataset.analyticsAction === "service_details") {
      emit("service_details", details);
      return;
    }
    if (summary.dataset.analyticsAction === "click_quote") {
      emit("click_quote", details);
      if (currentService) emit("service_details", details);
      return;
    }
    setScoringRule("faq");
    emit("faq_open", details);
    if (summary.dataset.analyticsAction === "click_pricing") {
      setScoringRule("pricing");
      emit("click_pricing", details);
    }
    if (currentService) emit("service_details", details);
  }

  function siteSignal(event) {
    if (!metrics && !replay) return;
    const detail = event.detail;
    if (detail?.type === "search" && SEARCH_SOURCES.has(detail.source)) {
      const details = {
        element_id: "busqueda_" + detail.source, element_category: "busqueda",
        element_location: "buscador", interaction_type: "busqueda",
        outcome: detail.outcome === "vacia" ? "sin_resultados" : detail.outcome === "error" ? "error" : "con_resultados",
      };
      emit("internal_search", details, "exploracion");
      if (detail.outcome === "vacia") emit("search_no_results", details);
      return;
    }
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches(FORM_SELECTOR) || !form.isConnected) return;
    if (detail?.type === "submit") {
      const info = beginForm(form);
      info.pending = true;
      recordForm(form, "form_submit");
    } else if (detail?.type === "error" && ERROR_REASONS.has(detail.reason)) {
      formState(form).pending = false;
      recordForm(form, "form_error", detail.reason);
    } else if (detail?.type === "success") {
      const info = formState(form);
      if (!info.pending || info.complete) return;
      info.pending = false;
      info.complete = true;
      recordForm(form, "form_success", "servidor");
      if (detail.lead === true) recordForm(form, "generate_lead", "servidor");
      if (detail.quote === true) {
        setScoringRule("quote");
        recordForm(form, "quote_confirmed", "servidor");
      }
      if (detail.appointment === true) recordForm(form, "appointment_booked", "servidor");
    }
  }

  function videoSignal(event) {
    const element = event.target;
    if ((!metrics && !replay) || !(element instanceof HTMLVideoElement) ||
        !element.hasAttribute("data-analytics-id") || element.autoplay) return;
    if (event.type === "play") {
      if (videos.has(element)) return;
      videos.add(element);
      emit("video_start", elementData(element));
    } else if (videos.has(element)) {
      videos.delete(element);
      emit("video_complete", elementData(element));
    }
  }

  function observePage() {
    observer?.disconnect();
    if (!("IntersectionObserver" in window)) return;
    observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        if (target.matches(FORM_SELECTOR)) showForm(target);
        else {
          const slug = safeToken(target.dataset.analyticsSection);
          if (slug) once("section_" + slug, () => emit("section_view", { element_id: slug, element_category: "seccion" }));
        }
      }
    }, { threshold: 0.12 });
    for (const target of document.querySelectorAll(FORM_SELECTOR + ", [data-analytics-section]")) observer.observe(target);
  }

  function beginView() {
    currentService = serviceOf(context.path);
    sessionBand = null;
    qualified = false;
    startedAt = performance.now();
    latestActivity = startedAt;
    lastMeasure = startedAt;
    timingVisible = !document.hidden;
    activeMs = 0;
    maxScroll = 0;
    seen = new Set();
    forms = new WeakMap();
    observedForms = new Set();
    videos = new WeakSet();
    let serviceReturned = false;
    if (metrics) {
      if (state.enter(context.source)) state.award("returning");
      serviceReturned = Boolean(currentService && state.viewService(currentService));
      clearInterval(timer);
      timer = setInterval(measureTime, 1000);
    }
    emit("page_view");
    if (currentService) emit("view_service");
    if (serviceReturned) emit("service_return");
    if (metrics) measureScroll();
    observePage();
  }

  function pageHidden() {
    if (!metrics) return;
    measureTime();
    for (const form of observedForms) {
      const info = forms.get(form);
      if (info.started && !info.complete && !info.pending) recordForm(form, "form_abandon", "estimado");
    }
    clearInterval(timer);
  }

  function listen() {
    if (initialized) return;
    initialized = true;
    document.addEventListener("click", click, { capture: true, passive: true });
    document.addEventListener("auxclick", click, { capture: true, passive: true });
    document.addEventListener("toggle", detailToggled, true);
    document.addEventListener("publicola:analytics", siteSignal);
    for (const name of ["input", "change"]) document.addEventListener(name, listenFormInput, true);
    for (const name of ["play", "ended"]) document.addEventListener(name, videoSignal, true);
    for (const name of ["pointerdown", "keydown", "touchstart"]) addEventListener(name, activity, { passive: true });
    addEventListener("scroll", () => { activity(); measureScroll(); }, { passive: true });
    addEventListener("resize", measureScroll, { passive: true });
    document.addEventListener("visibilitychange", () => {
      measureTime();
      timingVisible = !document.hidden;
      if (timingVisible) activity();
    });
    addEventListener("pagehide", pageHidden);
    addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      const saved = preferences(local);
      if ((metrics && !saved?.metrics) || (replay && !saved?.replay) || read(local, INTERNAL_KEY) === true) {
        apply(saved);
      } else if (metrics || replay) beginView();
    });
    for (const name of ["popstate", "publicola:route-change"]) addEventListener(name, () => {
      const route = publicRoute(location.pathname);
      if (context.path === route) return;
      if (!route) { location.reload(); return; }
      context = contextFor(config);
      if (!context.safe || (replay && !context.replaySafe)) { location.reload(); return; }
      if (metrics || replay) beginView();
    });
  }

  function apply(value) {
    selected = value;
    const internal = read(local, INTERNAL_KEY) === true;
    const google = !internal && selected?.metrics === true && available.metrics && context.safe;
    const microsoft = !internal && selected?.replay === true && available.replay && context.safe && context.replaySafe;
    const stop = { metrics: metrics && !google, replay: replay && !microsoft };
    if (!selected?.metrics) clearMetrics(local, perTab);
    if (stop.metrics || stop.replay) {
      metrics = false;
      replay = false;
      clearInterval(timer);
      observer?.disconnect();
      provider.revoke(stop);
      location.reload();
      return;
    }
    if (!google && !microsoft) return;
    const justStarted = !metrics && !replay;
    const newMetrics = !metrics && google;
    if (newMetrics) provider.startMetrics(context);
    if (!replay && microsoft) provider.startReplay();
    metrics = google;
    replay = microsoft;
    listen();
    if (justStarted || newMetrics) beginView();
  }

  const controls = preferenceControl(available, selected, (value) => {
    savePreferences(local, value);
    apply(value);
  });
  window.publicolaAnalytics = Object.freeze({
    preferences: controls.open,
    setInternal(enabled) {
      if (enabled) {
        write(local, INTERNAL_KEY, true);
        clearMetrics(local, perTab);
      } else remove(local, INTERNAL_KEY);
      location.reload();
    },
  });
  addEventListener("storage", (event) => {
    if (event.key === CONSENT_KEY || event.key === INTERNAL_KEY || event.key === null) {
      const value = preferences(local);
      controls.refresh(value);
      apply(value);
    }
  });
  apply(selected);
}
