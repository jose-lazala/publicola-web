const DENIED = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

function appendScript(url, owner) {
  const script = document.createElement("script");
  script.async = true;
  script.src = url;
  script.dataset.publicolaVendor = owner;
  document.head.appendChild(script);
}

export function availableVendors(config, dryRun) {
  return {
    metrics: dryRun || (/^GTM-[A-Z0-9]+$/.test(config.gtmId) && /^G-[A-Z0-9]+$/.test(config.ga4Id)),
    replay: dryRun || (config.clarityMaskingVerified === true && /^[a-z0-9]{6,24}$/.test(config.clarityId)),
  };
}

export function vendors(config, dryRun) {
  let google = false;
  let microsoft = false;
  let lastService = null;
  const layer = () => (window.dataLayer ||= []);
  function gtag() { layer().push(arguments); }
  const clarification = (granted) => window.clarity?.("consentv2", {
    ad_Storage: "denied",
    analytics_Storage: granted ? "granted" : "denied",
  });

  return {
    startMetrics(context) {
      if (google) return;
      google = true;
      window.gtag ||= gtag;
      gtag("consent", "default", DENIED);
      gtag("set", "ads_data_redaction", true);
      gtag("consent", "update", { ...DENIED, analytics_storage: "granted" });
      layer().push({ event: "gtm.js", "gtm.start": Date.now() });
      layer().push({
        event: "publicola_analytics_ready",
        publicola_measurement_id: dryRun ? null : config.ga4Id,
        publicola_page_location: context.pageLocation,
        publicola_page_referrer: context.pageReferrer,
      });
      if (!dryRun) appendScript("https://www.googletagmanager.com/gtm.js?id=" + config.gtmId, "gtm");
    },
    startReplay() {
      if (microsoft) return;
      microsoft = true;
      window.clarity ||= function () { (window.clarity.q ||= []).push(arguments); };
      clarification(true);
      if (!dryRun) appendScript("https://www.clarity.ms/tag/" + config.clarityId, "clarity");
    },
    emit(name, data, { metrics, replay }) {
      if (metrics && google) layer().push({ event: name, publicola_analytics: true, analytics: data });
      if (replay && microsoft) {
        if (data.service_name && data.service_name !== lastService) {
          lastService = data.service_name;
          window.clarity("set", "servicio", lastService);
        }
        window.clarity("event", name);
      }
    },
    revoke({ metrics, replay }) {
      if (metrics && google) {
        google = false;
        gtag("consent", "update", DENIED);
        expire(/^_ga(?:_[A-Z0-9]+)?$/i);
      }
      if (replay && microsoft) {
        microsoft = false;
        clarification(false);
        expire(/^_cl(?:ck|sk)$/i);
      }
    },
  };
}

function expire(names) {
  for (const token of document.cookie.split(";")) {
    const name = token.split("=", 1)[0].trim();
    if (!names.test(name)) continue;
    document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax";
    if (location.hostname === "publicola.com.do") {
      document.cookie = name + "=; Max-Age=0; Path=/; Domain=publicola.com.do; Secure; SameSite=Lax";
    }
  }
}
