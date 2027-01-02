#!/usr/bin/env python3
"""Genera la configuración pública con los identificadores suministrados."""
import argparse
import json
import os
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
UTM = {
    "utm_source": ["facebook", "instagram", "linkedin", "google", "whatsapp", "direct", "publicola", "newsletter", "email", "x", "youtube"],
    "utm_medium": ["organic", "organic_social", "social", "paid_social", "cpc", "referral", "email", "messaging"],
    "utm_campaign": ["equipos-informaticos-202611"],
    "utm_content": ["imagen-01"],
    "utm_term": [],
}


def flag(name):
    value = os.environ.get(name, "false")
    if value.lower() not in {"true", "false"}:
        raise SystemExit(f"{name} debe ser true o false.")
    return value.lower() == "true"


def public_id(name, pattern):
    value = os.environ.get(name, "")
    if value and not re.fullmatch(pattern, value):
        raise SystemExit(f"Formato inválido para {name}.")
    return value


def campaign_allowlist():
    pathname = os.environ.get("ANALYTICS_UTM_FILE")
    values = {key: entries.copy() for key, entries in UTM.items()}
    if pathname:
        extra = json.loads(Path(pathname).read_text(encoding="utf-8"))
        if not isinstance(extra, dict) or set(extra) - set(values):
            raise SystemExit("ANALYTICS_UTM_FILE admite únicamente las cinco claves utm_*.")
        for key, entries in extra.items():
            if not isinstance(entries, list) or any(
                not isinstance(item, str) or not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,95}", item) for item in entries
            ):
                raise SystemExit(f"{key} debe contener solo identificadores de campaña aprobados.")
            values[key] = sorted(set(values[key] + entries))
    return values


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "analitica/config.js")
    args = parser.parse_args()
    gtm = public_id("GTM_CONTAINER_ID", r"GTM-[A-Z0-9]{4,16}")
    ga4 = public_id("GA4_MEASUREMENT_ID", r"G-[A-Z0-9]{4,20}")
    clarity = public_id("CLARITY_PROJECT_ID", r"[a-z0-9]{6,24}")
    enable = flag("ANALYTICS_ENABLED")
    debug = flag("ANALYTICS_DEBUG")
    masking = flag("CLARITY_MASKING_VERIFIED")
    if bool(gtm) != bool(ga4):
        raise SystemExit("Indique juntos GTM_CONTAINER_ID y GA4_MEASUREMENT_ID.")
    if masking and not clarity:
        raise SystemExit("CLARITY_MASKING_VERIFIED requiere CLARITY_PROJECT_ID.")
    if enable and not debug and not (gtm or masking):
        raise SystemExit("La activación requiere los identificadores reales de al menos una herramienta configurada.")
    settings = {
        "enabled": enable, "debug": debug, "gtmId": gtm, "ga4Id": ga4, "clarityId": clarity,
        "clarityMaskingVerified": masking, "utm": campaign_allowlist(),
    }
    args.output.write_text("// Configuración pública generada por docs/analitica/configurar.py.\n"
                           "export default Object.freeze(" + json.dumps(settings, indent=2) + ");\n",
                           encoding="utf-8")


if __name__ == "__main__":
    main()
