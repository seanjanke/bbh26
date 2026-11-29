"""Tavily finds trusted patient-information pages for a finding, so every explanation links to a source a doctor
would also point to. Search is restricted to a short allow-list of public health and radiology sites."""

from urllib.parse import urlsplit

import httpx

from .cache import cached
from .config import TAVILY_API_KEY

URL = "https://api.tavily.com/search"
SITES = {
    "radiologyinfo.org": "RadiologyInfo",
    "medlineplus.gov": "MedlinePlus",
    "www.nhs.uk": "NHS",
    "mayoclinic.org": "Mayo Clinic",
    "my.clevelandclinic.org": "Cleveland Clinic",
    "msdmanuals.com": "MSD Manual",
    "gesund.bund.de": "gesund.bund.de",
    "gesundheitsinformation.de": "gesundheitsinformation.de",
}
GERMAN = ["gesund.bund.de", "gesundheitsinformation.de", "msdmanuals.com"]


class SourcesError(Exception):
    pass


def _site(url: str) -> str | None:
    host = urlsplit(url).hostname or ""
    return next((name for domain, name in SITES.items() if host == domain or host.endswith("." + domain)), None)


def find(topic: str, language: str = "en", limit: int = 3) -> tuple[list[dict], bool]:
    domains = GERMAN if language == "de" else [d for d in SITES if d not in ("gesund.bund.de", "gesundheitsinformation.de")]
    query = f"{topic} explained for patients"

    def compute() -> list[dict]:
        try:
            r = httpx.post(URL, headers={"Authorization": f"Bearer {TAVILY_API_KEY}"}, timeout=30,
                           json={"query": query, "max_results": 8, "include_domains": domains, "search_depth": "basic"})
        except httpx.HTTPError as e:
            raise SourcesError(f"Tavily unreachable: {e}") from e
        if r.status_code != 200:
            raise SourcesError(f"Tavily {r.status_code}: {r.text[:200]}")
        picked, seen = [], set()
        for hit in r.json().get("results", []):
            site, page = _site(hit["url"]), urlsplit(hit["url"])
            if not site or site in seen or "/video/" in page.path or "/professional/" in page.path:
                continue
            seen.add(site)  # one page per site: the best match, not three variations of it
            picked.append({"title": hit["title"].split(" | ")[0].split(" - ")[0].strip(), "url": f"{page.scheme}://{page.netloc}{page.path}", "site": site})
        return picked[:limit]

    return cached("sources", {"query": query, "domains": domains}, compute)
