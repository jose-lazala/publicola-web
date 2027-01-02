#!/usr/bin/env python3
"""Añade los identificadores de analítica sin volver a serializar el HTML de Publicola."""
import argparse
import csv
from collections import Counter
from hashlib import sha256
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
LOADER = '<script type="module" src="/analitica/inicio.js" data-publicola-analytics></script>'
EXCLUDED = {"docs", "clientes", "app", "admin", "analitica", "analizador", "inscripcion.html"}
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
PUBLIC_HOSTS = {"", "publicola.com.do", "www.publicola.com.do"}
SOCIAL = {
    "facebook.com": "facebook", "instagram.com": "instagram", "linkedin.com": "linkedin",
    "x.com": "x", "twitter.com": "x", "youtube.com": "youtube", "youtu.be": "youtube",
}
FILES = {".pdf", ".zip", ".doc", ".docx", ".xls", ".xlsx", ".csv", ".pptx", ".ics", ".odt"}
TRACKED = {"a", "button", "summary", "form", "video", "area", "input"}
EXTRA_FIELDS = ("data-analytics-id", "data-analytics-category", "data-analytics-action",
                "data-analytics-location", "data-analytics-service")


def token(text):
    return re.sub(r"[^a-z0-9]+", "_", (text or "").lower()).strip("_")


def shorten(text):
    if len(text) <= 90:
        return text
    return text[:77].rstrip("_") + "_" + sha256(text.encode()).hexdigest()[:10]


def route_for(path):
    name = path.as_posix()
    if path.name == "index.html":
        parent = path.parent.as_posix()
        return "/" if parent == "." else "/" + parent + "/"
    return "/" + name


def service_for(path):
    match = re.match(r"^/servicios/([a-z0-9-]+)/", path)
    return match.group(1) if match else ""


def link_info(href):
    try:
        return urlsplit(href or "")
    except ValueError:
        return urlsplit("")


def matches_host(host, suffix):
    return host in (suffix, "www." + suffix, "m." + suffix)


class Inventory(HTMLParser):
    def __init__(self, source, route):
        super().__init__(convert_charrefs=True)
        self.route = route
        self.service = service_for(route)
        self.offsets = [0] + [match.end() for match in re.finditer("\n", source)]
        self.stack = []
        self.edits = []
        self.rows = []
        self.identifiers = Counter()
        self.head_end = None
        self.has_loader = False
        self.redirect = False

    def handle_startendtag(self, tag, attributes):
        self.visit(tag, dict(attributes), close=True)

    def handle_starttag(self, tag, attributes):
        self.visit(tag, dict(attributes), close=False)

    def location(self, attrs):
        context = [*self.stack, ("here", attrs)]
        identifiers = " ".join((values.get("id") or "") + " " + (values.get("class") or "")
                               for _, values in context)
        if re.search(r"\b(flotante|floating|sticky-wa|whatsapp-float)\b", identifiers):
            return "flotante"
        if any(tag == "footer" for tag, _ in context):
            return "pie"
        if any(tag == "header" for tag, _ in context):
            return "menu" if any(tag == "nav" for tag, _ in context) else "encabezado"
        sections = (
            ("buscador", r"\b(pc-bus|bv-|rec-bus|rec-rejilla)"),
            ("faq", r"\b(pu-faq|s-faq|faq|preguntas)\b"),
            ("contacto", r"\b(pc-contacto|pc-end-|pu-contact|s-contact|contacto)\b"),
            ("principal", r"\b(pc-hero|pc-slide|s-hero|b-hero|pu-hero)\b"),
            ("tarjetas", r"\b(s-art|pu-card|s-card|b-card|s-servicios)\b"),
        )
        for region, pattern in sections:
            if re.search(pattern, identifiers):
                return "servicio" if region == "contacto" and self.service else region
        if self.route == "/contacto/":
            return "contacto"
        if self.route == "/preguntas-frecuentes/":
            return "faq"
        return "servicio" if self.service else "contenido"

    def identify(self, tag, attrs, region):
        url = link_info(attrs.get("href"))
        path = url.path
        host = url.hostname or ""
        href = attrs.get("href") or ""
        explicit = attrs.get("id") or attrs.get("aria-controls") or ""
        service = self.service if region not in ("pie", "menu", "encabezado") else ""
        if tag in ("a", "area"):
            if not href or href == "#" or url.scheme not in ("", "http", "https", "mailto", "tel", "whatsapp"):
                return None
            if explicit == "saltar" or "skip" in (attrs.get("class") or "").split():
                return None
            if any(matches_host(host, value) for value in ("wa.me", "whatsapp.com", "api.whatsapp.com", "web.whatsapp.com")) or url.scheme == "whatsapp":
                return "contacto", "click_whatsapp", "whatsapp", service
            if url.scheme in ("mailto", "tel"):
                return "contacto", "click_email" if url.scheme == "mailto" else "click_phone", url.scheme, service
            for domain, name in SOCIAL.items():
                if matches_host(host, domain):
                    return "redes", "social_click", name, service
            if "download" in attrs or Path(path).suffix.lower() in FILES:
                # El identificador distingue documentos sin transmitir su nombre ni su URL.
                target = sha256(path.encode()).hexdigest()[:12]
                return "documentos", "file_download", target, service
            if host not in PUBLIC_HOSTS:
                target = sha256((host + path).encode()).hexdigest()[:12]
                return "enlace", "external_link_click", target, service
            requested_service = service_for(path)
            if requested_service:
                return "servicio", "click_service", requested_service, requested_service
            if path.rstrip("/") in ("/contacto", "/contacto.html"):
                return "contacto", "click_contact", "contacto", service
            if path.rstrip("/") in ("/planes", "/planes.html"):
                return "contacto", "click_pricing", "planes", service
            if region == "tarjetas" or "s-art" in (attrs.get("class") or "").split():
                return "navegacion", "card_click", path, service
            action = "footer_click" if region == "pie" else "menu_click" if region in ("menu", "encabezado") else "link_click"
            return "navegacion", action, path or url.fragment or "inicio", service
        if tag == "form":
            form_type = ("busqueda" if attrs.get("role") == "search"
                         else "solicitud_" + (attrs.get("data-tipo") or "general"))
            return "formulario", form_type, explicit or form_type, service
        if tag == "summary":
            parent = next((a for t, a in reversed(self.stack) if t == "details"), {})
            parent_id = parent.get("id") or explicit or ""
            contact = "pu-contact" in (parent.get("class") or "").split()
            pricing = parent_id.startswith(("cuanto-cuesta-", "precio-"))
            action = "service_details" if contact else "click_pricing" if pricing else "faq_open"
            return "contenido", action, parent_id or "detalle", service
        if tag == "video":
            return "video", "video_start", explicit or "video", service
        if tag == "input" and attrs.get("type") not in ("button", "submit", "image"):
            return None
        if tag in ("button", "input") and attrs.get("type") in ("submit", "reset"):
            return None
        if tag == "area" or tag == "img":
            return "navegacion", "image_click", explicit or "imagen", service
        action = "menu_click" if region in ("menu", "encabezado") else "button_click"
        hint = next((key for key in attrs if key in ("data-anterior", "data-siguiente", "data-mas", "data-volver", "data-busca")), "")
        return "navegacion", action, explicit or hint or "control", service

    def visit(self, tag, attrs, close):
        if tag == "meta" and (attrs.get("http-equiv") or "").lower() == "refresh":
            self.redirect = True
        if tag == "script" and "data-publicola-analytics" in attrs:
            self.has_loader = True
        additions = {}
        mask = (tag in ("form", "input", "textarea", "select") or
                attrs.get("data-vista") in ("recibida", "formulario") or "data-resultados" in attrs or
                attrs.get("id") == "rec-rejilla" or "data-correo-recibido" in attrs)
        if mask and "data-clarity-mask" not in attrs:
            additions["data-clarity-mask"] = "true"
        if tag in ("section", "article") and attrs.get("id"):
            section = shorten(token(attrs["id"]))
            if section and "data-analytics-section" not in attrs:
                additions["data-analytics-section"] = section
            if section:
                self.rows.append((self.route, tag, attrs.get("data-analytics-section", section),
                                  "seccion", "section_view", self.location(attrs), self.service))
        control = tag in TRACKED or attrs.get("role") in ("button", "link") or (tag == "img" and "tabindex" in attrs)
        identified = self.identify(tag, attrs, self.location(attrs)) if control else None
        if identified:
            category, action, target, service = identified
            region = self.location(attrs)
            base = shorten(token(region + "_" + action + "_" + target))
            self.identifiers[base] += 1
            count = self.identifiers[base]
            element_id = base if count == 1 else f"{base}_{count}"
            for field, value in zip(EXTRA_FIELDS, (element_id, category, action, region, service)):
                if value and field not in attrs:
                    additions[field] = value
            row_data = dict(attrs, **additions)
            self.rows.append((self.route, tag, *(row_data.get(field, "") for field in EXTRA_FIELDS)))
        if additions:
            line, column = self.getpos()
            raw = self.get_starttag_text()
            end = self.offsets[line - 1] + column + len(raw) - (2 if raw.endswith("/>") else 1)
            value = "".join(f' {name}="{escape(content, quote=True)}"' for name, content in additions.items())
            self.edits.append((end, value))
        if not close and tag not in VOID:
            self.stack.append((tag, attrs))

    def handle_endtag(self, tag):
        if tag == "head":
            line, column = self.getpos()
            self.head_end = self.offsets[line - 1] + column
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                break


def candidates():
    entries = subprocess.check_output(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "*.html"], cwd=ROOT
    ).decode().split("\0")
    for name in sorted(set(filter(None, entries))):
        path = Path(name)
        if path.parts[0] in EXCLUDED or path.name in ("404.html",) or re.fullmatch(r"google[0-9a-f]+\.html", path.name):
            continue
        yield path


def save(path, content, check):
    previous = path.read_text(encoding="utf-8") if path.exists() else None
    if previous == content:
        return True
    if check:
        print("Requiere actualización:", path.relative_to(ROOT))
        return False
    path.write_text(content, encoding="utf-8")
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verifica consistencia sin editar archivos")
    args = parser.parse_args()
    routes, rows = [], []
    clean = True
    for path in candidates():
        absolute = ROOT / path
        route = route_for(path)
        initial = absolute.read_text(encoding="utf-8")
        inventory = Inventory(initial, route)
        inventory.feed(initial)
        if inventory.redirect or inventory.head_end is None:
            continue
        routes.append(route)
        rows.extend(inventory.rows)
        edits = inventory.edits
        if not inventory.has_loader:
            edits.append((inventory.head_end, LOADER + "\n"))
        changed = initial
        for position, text in sorted(edits, reverse=True):
            changed = changed[:position] + text + changed[position:]
        clean = save(absolute, changed, args.check) and clean
        ids = [row[2] for row in inventory.rows if row[2] and row[4] != "section_view"]
        if len(ids) != len(set(ids)):
            raise SystemExit(f"Identificadores duplicados en {route}")

    services = sorted({service_for(route) for route in routes} - {""})
    lines = [
        "// Generado por docs/analitica/instrumentar.py.",
        "export const ROUTES = new Set(" + json.dumps(routes, ensure_ascii=False, indent=2) + ");",
        "export const SERVICES = new Set(" + json.dumps(services, ensure_ascii=False, indent=2) + ");",
        "",
    ]
    clean = save(ROOT / "analitica/rutas.js", "\n".join(lines), args.check) and clean
    built_rows = [
        ("/", "button", "resultados_participar", "contacto", "click_contact", "buscador", ""),
        ("/", "button", "buscador_contacto_sin_resultados", "contacto", "click_contact", "buscador", ""),
        ("/recursos/", "a", "resultados_guia", "navegacion", "card_click", "buscador", ""),
        ("/recursos/*/", "button", "guias_menu_categorias", "navegacion", "menu_click", "menu", ""),
        ("/", "button", "vitrina_contacto_correo_alternativo", "contacto", "click_email", "contacto", ""),
        ("/contacto/", "button", "vitrina_contacto_correo_alternativo", "contacto", "click_email", "contacto", ""),
    ]
    from io import StringIO
    buffer = StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(("ruta", "elemento", "id", "categoria", "accion", "ubicacion", "servicio"))
    writer.writerows(sorted([*rows, *built_rows]))
    clean = save(ROOT / "docs/analitica/inventario.csv", buffer.getvalue(), args.check) and clean
    print(f"Páginas elegibles: {len(routes)}. Servicios: {len(services)}. Elementos: {len(rows) + len(built_rows)}.")
    if not clean:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
