import config from "./config.js";

const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const isProduction = location.origin === "https://publicola.com.do";
if (config.enabled && (isProduction || (isLocal && config.debug))) {
  import("./web.js").then(({ start }) => start(config, { dryRun: !isProduction })).catch(() => {
    if (config.debug && isLocal) console.warn("Publicola: la vista previa de analítica no inició.");
  });
}
