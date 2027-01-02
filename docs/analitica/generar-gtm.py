#!/usr/bin/env python3
"""Genera una versión web de GTM a partir del contrato de eventos, sin crear cuentas."""
import argparse
import json
from pathlib import Path
import re
from subprocess import check_output

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
PREFIX = "Publicola – "


def template(key, value):
    return {"type": "TEMPLATE", "key": key, "value": value}


def boolean(key, value):
    return {"type": "BOOLEAN", "key": key, "value": "true" if value else "false"}


def table(name, fields):
    return {"type": "LIST", "key": name, "list": [
        {"type": "MAP", "map": [template("parameter", key), value | {"key": "parameterValue"}]}
        for key, value in fields
    ]}


def condition(kind, variable, value):
    return {"type": kind, "parameter": [template("arg0", variable), template("arg1", value)]}


def dlv(identifier, label, key):
    return {"variableId": str(identifier), "name": PREFIX + label, "type": "v", "parameter": [
        {"type": "INTEGER", "key": "dataLayerVersion", "value": "2"},
        boolean("setDefaultValue", False), template("name", key),
    ]}


def ref(label):
    return "{{" + PREFIX + label + "}}"


def contract():
    command = ["node", "--input-type=module", "-e",
               "import {EVENTS,PARAMS} from './analitica/modelo.js';"
               "console.log(JSON.stringify({events:[...EVENTS],params:PARAMS}));"]
    return json.loads(check_output(command, cwd=ROOT))


def generate(base):
    spec = contract()
    n = 4300
    if base:
        occupied = [int(item[key])
                    for group, key in (("tag", "tagId"), ("trigger", "triggerId"), ("variable", "variableId"))
                    for item in base.get(group, []) if item.get(key, "").isdigit()]
        n = max([n, *occupied]) + 1
    check_consent = {
        "consentStatus": "NEEDED",
        "consentType": {"type": "LIST", "list": [{"type": "TEMPLATE", "value": "analytics_storage"}]},
    }
    trigger_id, event_id = str(n + 1), str(n + 2)
    event_pattern = "^(?:" + "|".join(re.escape(name) for name in spec["events"]) + ")$"
    triggers = [
        {"triggerId": trigger_id, "name": PREFIX + "Consentimiento concedido", "type": "CUSTOM_EVENT",
         "customEventFilter": [condition("EQUALS", "{{_event}}", "publicola_analytics_ready")]},
        {"triggerId": event_id, "name": PREFIX + "Eventos propios", "type": "CUSTOM_EVENT",
         "customEventFilter": [condition("MATCH_REGEX", "{{_event}}", event_pattern)],
         "filter": [condition("EQUALS", ref("Evento autorizado"), "true")]},
    ]
    ga_settings = [
        ("send_page_view", template("", "false")), ("allow_google_signals", template("", "false")),
        ("allow_ad_personalization_signals", template("", "false")),
        ("page_location", template("", ref("URL inicial saneada"))),
        ("page_referrer", template("", ref("Referencia inicial saneada"))),
    ]
    tags = [
        {"tagId": str(n + 3), "name": PREFIX + "Etiqueta de Google", "type": "googtag",
         "parameter": [template("tagId", ref("ID de GA4")), table("configSettingsTable", ga_settings)],
         "firingTriggerId": [trigger_id], "tagFiringOption": "ONCE_PER_LOAD", "consentSettings": check_consent},
        {"tagId": str(n + 4), "name": PREFIX + "Eventos GA4", "type": "gaawe",
         "parameter": [
             template("measurementIdOverride", ref("ID de GA4")), template("eventName", "{{Event}}"),
             table("eventSettingsTable", [(name, template("", ref(name))) for name in spec["params"]]),
         ],
         "firingTriggerId": [event_id], "tagFiringOption": "ONCE_PER_EVENT", "consentSettings": check_consent},
    ]
    fields = [
        ("ID de GA4", "publicola_measurement_id"), ("Evento autorizado", "publicola_analytics"),
        ("URL inicial saneada", "publicola_page_location"), ("Referencia inicial saneada", "publicola_page_referrer"),
    ] + [(name, "analytics." + name) for name in spec["params"]]
    metadata = {key: base[key] for key in ("path", "accountId", "containerId", "containerVersionId", "container")
                if key in base}
    metadata.setdefault("container", {"name": "Publicola – analítica de la vitrina", "usageContext": ["WEB"]})
    return {
        "exportFormatVersion": 2,
        "exportTime": "2027-01-02 00:00:00",
        "containerVersion": metadata | {
            "tag": tags, "trigger": triggers,
            "variable": [dlv(n + 5 + index, name, key) for index, (name, key) in enumerate(fields)],
            "builtInVariable": [{"type": "EVENT", "name": "Event"}],
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-export", type=Path, help="Utiliza los metadatos de una exportación real de GTM.")
    parser.add_argument("--output", type=Path, default=HERE / "gtm-publicola.json")
    args = parser.parse_args()
    base = json.loads(args.base_export.read_text(encoding="utf-8"))["containerVersion"] if args.base_export else {}
    args.output.write_text(json.dumps(generate(base), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
