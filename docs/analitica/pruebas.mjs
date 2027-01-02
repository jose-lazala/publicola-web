import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { bucketScore, campaignContext, EVENTS, PARAMS } from "../../analitica/modelo.js";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const HOST = "https://publicola.com.do";
const MAIN = "/servicios/registro-de-proveedores-del-estado/";
const EMAIL = "sintetico+control@example.invalid";
const config = {
  enabled: true, debug: false, gtmId: "GTM-TESTONLY", ga4Id: "G-LOCALTEST", clarityId: "mockproject",
  clarityMaskingVerified: true,
  utm: { utm_source: ["facebook"], utm_medium: ["social"], utm_campaign: ["sandbox-demo"] },
};
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
};
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
});
after(async () => { await browser?.close(); });

async function scenario(t, options = {}) {
  const context = await browser.newContext({ viewport: options.viewport || { width: 1280, height: 820 } });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const requests = [];
  const submissions = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let status = options.status || 200;
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== HOST) {
      if (["www.googletagmanager.com", "www.clarity.ms"].includes(url.hostname)) requests.push(url.origin + url.pathname);
      return route.fulfill({ status: 200, contentType: "text/javascript", body: "" });
    }
    if (url.pathname === "/analitica/config.js" && !options.disabled) {
      return route.fulfill({ contentType: mime[".js"], body: "export default " + JSON.stringify(config) });
    }
    if (url.pathname === "/api/v1/vitrina/solicitudes") {
      submissions.push(true);
      return route.fulfill({
        status, contentType: "application/json",
        body: status === 200 ? '{"ok":true}' : '{"detail":{"texto":"Validación de prueba","campo":"correo"}}',
      });
    }
    if (url.pathname === "/api/v1/mi-publicola/contexto") return route.fulfill({ status: 401 });
    if (url.pathname.startsWith("/api/")) {
      return route.fulfill({ contentType: "application/json", body: '{"items":[],"total":0}' });
    }
    const path = resolve(ROOT, "." + url.pathname + (url.pathname.endsWith("/") ? "index.html" : ""));
    if (!path.startsWith(resolve(ROOT) + sep)) return route.fulfill({ status: 404 });
    try { return route.fulfill({ contentType: mime[extname(path)] || "application/octet-stream", body: await readFile(path) }); }
    catch { return route.fulfill({ status: 404, body: "<p>Ruta fuera de la vitrina.</p>" }); }
  });
  await page.addInitScript(() => {
    document.addEventListener("click", event => {
      if (event.target.closest?.('a[href^="https://wa.me"], a[href^="mailto:"]')) event.preventDefault();
    });
  });
  const navigate = async path => {
    await page.goto(HOST + path, { waitUntil: "load" });
    if (!options.disabled && path !== "/app/") {
      await page.getByRole("button", { name: "Preferencias de analítica" }).waitFor();
    }
  };
  return { page, requests, submissions, errors, navigate, setStatus: value => { status = value; } };
}

const events = (page) => page.evaluate(() => (window.dataLayer || []).filter(entry => entry.publicola_analytics));
const buttons = (page) => page.getByRole("complementary", { name: "Analítica opcional" });

test("contrato, lista de campañas, rutas y clasificación", () => {
  const allowed = new URL(HOST + "/?utm_source=facebook&utm_campaign=sandbox-demo");
  const first = campaignContext(allowed, "https://www.facebook.com/", config.utm);
  assert.equal(first.safe, true);
  assert.equal(first.source, "facebook");
  assert.equal(first.pageReferrer, "https://www.facebook.com/");
  assert.equal(campaignContext(new URL(HOST + "/?utm_campaign=" + EMAIL), "", config.utm).replaySafe, false);
  assert.equal(campaignContext(new URL(HOST + "/?utm_campaign=" + EMAIL), "", config.utm).pageLocation, HOST + "/");
  assert.equal(campaignContext(new URL(HOST + "/?utm_source=facebook&utm_source=otro"), "", config.utm).safe, false);
  assert.equal(campaignContext(new URL(HOST + "/app/"), "", config.utm), null);
  assert.deepEqual([0, 20, 40, 60, 80, 100].map(bucketScore), ["exploratorio", "bajo", "moderado", "alto", "muy_alto", "muy_alto"]);
  assert.equal(new Set(PARAMS).size, 25);
  const triggerNames = [...EVENTS];
  assert(triggerNames.every(event => event.length <= 40));
});

test("paquete de producción desactivado, sin contenedor ni aviso", async (t) => {
  const { page, requests, navigate } = await scenario(t, { disabled: true });
  await navigate("/");
  assert.equal(await page.getByRole("button", { name: "Preferencias de analítica" }).count(), 0);
  assert.equal(await page.locator("h1").count() > 0, true);
  assert.deepEqual(requests, []);
  assert.deepEqual(await events(page), []);
});

test("rechazo y revocación en móvil; consentimiento independiente", async (t) => {
  const { page, requests, navigate } = await scenario(t, { viewport: { width: 390, height: 844 } });
  await navigate("/");
  assert.deepEqual(requests, []);
  await buttons(page).getByRole("button", { name: "Rechazar" }).click();
  assert.deepEqual(requests, []);
  await page.getByRole("button", { name: "Preferencias de analítica" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Estadísticas de uso").check();
  await dialog.getByRole("button", { name: "Guardar selección" }).click();
  await page.waitForFunction(() => window.dataLayer?.some(item => item.event === "page_view"));
  assert.deepEqual(requests, ["https://www.googletagmanager.com/gtm.js"]);
  const consent = await page.evaluate(() => window.dataLayer.filter(a => a[0] === "consent").map(a => [...a]));
  assert.equal(consent[0][2].analytics_storage, "denied");
  assert.equal(consent[1][2].analytics_storage, "granted");
  assert.equal(consent[1][2].ad_user_data, "denied");
  assert.equal(consent[1][2].ad_personalization, "denied");
  await page.getByRole("button", { name: "Preferencias de analítica" }).click();
  await Promise.all([page.waitForEvent("load"), dialog.getByRole("button", { name: "Rechazar" }).click()]);
  assert.deepEqual(await events(page), []);
  assert.deepEqual(requests, ["https://www.googletagmanager.com/gtm.js"]);
});

test("Clarity en modo independiente y sin captura ante parámetros desconocidos", async (t) => {
  const { page, requests, navigate } = await scenario(t);
  await navigate("/");
  await buttons(page).getByRole("button", { name: "Configurar" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Mapas y grabaciones").check();
  await dialog.getByRole("button", { name: "Guardar selección" }).click();
  await page.waitForFunction(() => document.querySelector('script[data-publicola-vendor="clarity"]'));
  assert.deepEqual(requests, ["https://www.clarity.ms/tag/mockproject"]);
  assert.deepEqual(await events(page), []);
  const consent = await page.evaluate(() => [...window.clarity.q[0]]);
  assert.deepEqual(consent, ["consentv2", { ad_Storage: "denied", analytics_Storage: "granted" }]);
  await navigate("/contacto/?valor=" + encodeURIComponent(EMAIL));
  assert.equal(await page.locator("script[data-publicola-vendor]").count(), 0);
  assert.equal(requests.length, 1);
});

test("intento, rechazo del servidor, aceptación y conversión sin valores del formulario", async (t) => {
  const { page, navigate, setStatus, submissions, errors } = await scenario(t, { status: 422 });
  await navigate("/contacto/");
  await buttons(page).getByRole("button", { name: "Aceptar todo" }).click();
  const form = page.locator("form.sol");
  assert.equal(await form.getAttribute("data-clarity-mask"), "true");
  await form.locator('[name="vende"]').fill("Actividad sintética de control");
  await form.locator('[name="correo"]').fill(EMAIL);
  await form.locator('[name="acepto"]').check();
  await form.getByRole("button", { name: "Enviar" }).click();
  await page.waitForFunction(() => window.dataLayer?.some(item => item.event === "form_error"));
  assert.equal((await events(page)).filter(item => item.event === "generate_lead").length, 0);
  setStatus(200);
  await form.getByRole("button", { name: "Enviar" }).click();
  await page.getByText("Recibimos tu mensaje", { exact: true }).waitFor();
  const layer = await events(page);
  const names = layer.map(item => item.event);
  for (const name of ["form_view", "form_start", "form_progress", "form_submit", "form_error", "form_success", "generate_lead"]) {
    assert(names.includes(name), name);
  }
  assert.equal(names.filter(name => name === "form_submit").length, 2);
  assert.equal(names.filter(name => name === "generate_lead").length, 1);
  assert.equal(submissions.length, 2);
  assert.equal(names.indexOf("form_success") < names.indexOf("generate_lead"), true);
  assert.equal(JSON.stringify(layer).includes(EMAIL), false);
  assert.equal(JSON.stringify(layer).includes("Actividad sintética de control"), false);
  assert.equal(await page.locator(".sol-listo").getAttribute("data-clarity-mask"), "true");
  assert.deepEqual(errors, []);
});

test("WhatsApp por ubicación, deduplicación de puntos y atribución durante otra página", async (t) => {
  const { page, navigate } = await scenario(t);
  await navigate(MAIN + "?utm_source=facebook&utm_medium=social&utm_campaign=sandbox-demo");
  await buttons(page).getByRole("button", { name: "Aceptar todo" }).click();
  await page.locator("details.pu-contact summary").first().click();
  const whatsapp = page.locator("main a[data-analytics-action=click_whatsapp]").first();
  await whatsapp.click();
  await whatsapp.click();
  const clicks = (await events(page)).filter(item => item.event === "click_whatsapp").map(item => item.analytics);
  assert.equal(clicks.length, 2);
  assert.equal(clicks[0].element_id, clicks[1].element_id);
  assert.equal(clicks[0].lead_score, clicks[1].lead_score);
  assert.equal(clicks[0].service_name, "registro-de-proveedores-del-estado");
  assert.equal(clicks[0].utm_campaign, "sandbox-demo");
  assert.equal((await events(page)).filter(item => item.event === "generate_lead").length, 0);
  await navigate("/contacto/");
  await page.locator("main a[data-analytics-action=click_whatsapp]").first().click();
  const context = (await events(page)).find(item => item.event === "click_whatsapp").analytics;
  assert.equal(context.session_page_count, 2);
  assert.equal(context.last_source, "facebook");
  assert.equal(context.service_name, "registro-de-proveedores-del-estado");
  assert.notEqual(context.element_location + context.element_id, clicks[0].element_location + clicks[0].element_id);
});

test("búsqueda sin resultados, lectura con hitos únicos y exclusión de la app", async (t) => {
  const { page, navigate, requests } = await scenario(t);
  await navigate("/");
  await buttons(page).getByRole("button", { name: "Aceptar todo" }).click();
  const search = page.locator('form[role="search"]');
  await search.locator("input").fill(EMAIL);
  await search.getByRole("button", { name: "Ver licitaciones" }).click();
  await page.waitForFunction(() => window.dataLayer?.some(item => item.event === "search_no_results"));
  assert.equal(JSON.stringify(await events(page)).includes(EMAIL), false);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => window.dataLayer?.some(item => item.event === "scroll_depth" && item.analytics.scroll_depth === 100));
  const depths = (await events(page)).filter(item => item.event === "scroll_depth").map(item => item.analytics.scroll_depth);
  assert.deepEqual(depths, [10, 25, 50, 75, 90, 100]);
  await navigate("/app/");
  assert.equal(await page.locator("script[data-publicola-vendor]").count(), 0);
  assert.equal(requests.length, 2);
});

test("los hitos de tiempo activo respetan la inactividad y se emiten una sola vez", async (t) => {
  const { page, navigate } = await scenario(t, { viewport: { width: 834, height: 1112 } });
  await page.clock.install();
  await navigate("/");
  await buttons(page).getByRole("button", { name: "Aceptar todo" }).click();
  await page.clock.fastForward(130_000);
  let levels = (await events(page)).filter(item => item.event === "active_time").map(item => item.analytics.outcome);
  assert.deepEqual(levels, ["seg_10", "seg_30", "seg_60"]);
  await page.keyboard.press("Shift");
  await page.clock.fastForward(61_000);
  levels = (await events(page)).filter(item => item.event === "active_time").map(item => item.analytics.outcome);
  assert.deepEqual(levels, ["seg_10", "seg_30", "seg_60", "seg_120"]);
});

test("exclusión de tráfico interno con los permisos concedidos", async (t) => {
  const { page, navigate, requests } = await scenario(t);
  await navigate("/");
  await page.evaluate(() => localStorage.setItem("publicola_analytics_internal_v1", "true"));
  await buttons(page).getByRole("button", { name: "Aceptar todo" }).click();
  assert.deepEqual(requests, []);
  assert.deepEqual(await events(page), []);
});
