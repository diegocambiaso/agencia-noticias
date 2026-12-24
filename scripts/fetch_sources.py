#!/usr/bin/env python3
"""Descarga las fuentes RSS definidas en data/sources.json y genera data/candidates.json.

Solo usa la librería estándar. Los fallos de una fuente no detienen las demás.
"""

import argparse
import hashlib
import html
import json
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCES = ROOT / "data" / "sources.json"
DEFAULT_OUTPUT = ROOT / "data" / "candidates.json"
USER_AGENT = "agencia-noticias/1.0 (+RSS reader)"
TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")


def clean_text(value: str | None) -> str:
    if not value:
        return ""
    text = TAG_RE.sub(" ", html.unescape(value))
    return WS_RE.sub(" ", text).strip()


def parse_date(value: str | None) -> str:
    if not value:
        return ""
    try:
        dt = parsedate_to_datetime(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except (TypeError, ValueError):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc).isoformat()
        except ValueError:
            return ""


def fetch_feed(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.read(4_000_000)


def parse_items(payload: bytes, source: dict, limit: int) -> list[dict]:
    root = ET.fromstring(payload)
    entries = root.findall(".//item")
    is_atom = not entries and root.tag.endswith("feed")
    if is_atom:
        entries = root.findall(".//{http://www.w3.org/2005/Atom}entry")

    items = []
    for entry in entries[:limit]:
        if is_atom:
            ns = "{http://www.w3.org/2005/Atom}"
            title = clean_text(entry.findtext(f"{ns}title"))
            link_el = next(
                (el for el in entry.findall(f"{ns}link") if el.get("rel", "alternate") == "alternate"),
                None,
            )
            link = (link_el.get("href") if link_el is not None else "") or ""
            summary = clean_text(entry.findtext(f"{ns}summary") or entry.findtext(f"{ns}content"))
            date = parse_date(entry.findtext(f"{ns}published") or entry.findtext(f"{ns}updated"))
        else:
            title = clean_text(entry.findtext("title"))
            link = clean_text(entry.findtext("link"))
            summary = clean_text(entry.findtext("description"))
            date = parse_date(entry.findtext("pubDate"))

        if not title or not link:
            continue
        items.append(
            {
                "id": hashlib.sha1(link.encode("utf-8")).hexdigest()[:16],
                "title": title,
                "link": link,
                "summary": summary[:600],
                "source_id": source["id"],
                "source_name": source["name"],
                "category": source.get("category", ""),
                "published": date,
                "status": "propuesta",
            }
        )
    return items


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources", type=Path, default=DEFAULT_SOURCES)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--limit", type=int, default=8, help="Máximo de noticias por fuente")
    parser.add_argument("--dry-run", action="store_true", help="No escribe el archivo de salida")
    args = parser.parse_args()

    config = json.loads(args.sources.read_text(encoding="utf-8"))
    sources = [s for s in config["sources"] if s.get("enabled", True)]
    items: list[dict] = []
    seen_links: set[str] = set()
    errors: list[str] = []

    for source in sources:
        try:
            parsed = parse_items(fetch_feed(source["url"]), source, args.limit)
        except (urllib.error.URLError, ET.ParseError, OSError, ValueError) as exc:
            errors.append(f"{source['name']}: {exc}")
            print(f"Aviso: no se pudo leer {source['name']} ({exc})", file=sys.stderr)
            continue
        for item in parsed:
            if item["link"] in seen_links:
                continue
            seen_links.add(item["link"])
            items.append(item)

    items.sort(key=lambda item: item["published"] or "", reverse=True)
    result = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "sources": [{"id": s["id"], "name": s["name"], "category": s.get("category", "")} for s in sources],
        "items": items,
    }

    if args.dry_run:
        print(f"Dry run: {len(items)} candidatas de {len(sources)} fuentes ({len(errors)} errores)")
    else:
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Guardadas {len(items)} candidatas en {args.output} ({len(errors)} errores)")
    return 0 if len(errors) < len(sources) else 1


if __name__ == "__main__":
    raise SystemExit(main())
