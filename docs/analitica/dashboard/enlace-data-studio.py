#!/usr/bin/env python3
"""Construye el enlace oficial para abrir un informe con las fuentes de Publicola."""
import argparse
from urllib.parse import urlencode

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("property_id", help="ID numérico de la propiedad GA4")
parser.add_argument("--account-id", required=True, help="ID numérico de la cuenta de Analytics")
parser.add_argument("--template", required=True, help="ID de un informe privado de Data Studio que el propietario pueda copiar")
parser.add_argument("--analytics-alias", required=True)
parser.add_argument("--search-alias", required=True)
args = parser.parse_args()
ga = "ds." + args.analytics_alias + "."
gsc = "ds." + args.search_alias + "."
if not args.property_id.isdecimal() or (args.account_id and not args.account_id.isdecimal()):
    raise SystemExit("Los identificadores de propiedad y cuenta son numéricos.")
params = {
    "r.reportName": "Publicola | Analítica web",
    ga + "connector": "googleAnalytics",
    ga + "propertyId": args.property_id,
    gsc + "connector": "searchConsole",
    gsc + "siteUrl": "https://publicola.com.do/",
    gsc + "tableType": "SITE_IMPRESSION",
    gsc + "searchType": "WEB",
}
if args.account_id:
    params[ga + "accountId"] = args.account_id
if args.template:
    params["c.reportId"] = args.template
print("https://datastudio.google.com/reporting/create?" + urlencode(params))
