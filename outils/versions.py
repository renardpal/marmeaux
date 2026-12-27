#!/usr/bin/env python3
"""Prépare les pages avant chaque mise en ligne.

- Change l'adresse des fichiers CSS et JS modifiés (style.css?v=...). Sans cela,
  les navigateurs gardent l'ancien fichier jusqu'à dix minutes et la page
  s'affiche de travers.
- Écrit l'adresse du site (SITE) dans toutes les pages, sitemap.xml et robots.txt.
  C'est la seule ligne à changer quand marmeaux.fr sera branché.
"""
import hashlib
import re
from pathlib import Path

SITE = "https://renardpal.github.io/marmeaux/"
DOCS = Path(__file__).resolve().parent.parent / "docs"


def adresse(m):
    empreinte = hashlib.sha256((DOCS / m[2]).read_bytes()).hexdigest()[:8]
    return f'{m[1]}="{m[2]}?v={empreinte}"'


accueil = (DOCS / "index.html").read_text(encoding="utf-8")
ancien_site = re.search(r'<link rel="canonical" href="([^"]+)"', accueil)[1]
adresses = []
for page in sorted(DOCS.glob("*.html")):
    texte = page.read_text(encoding="utf-8").replace(ancien_site, SITE)
    page.write_text(re.sub(r'(href|src)="([\w-]+\.(?:css|js))(?:\?v=\w+)?"', adresse, texte), encoding="utf-8")
    if 'http-equiv="refresh"' not in texte:  # ancienne adresse, qui renvoie ailleurs
        adresses.append(re.search(r'<link rel="canonical" href="([^"]+)"', texte)[1])

(DOCS / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"  <url><loc>{a}</loc></url>\n" for a in adresses)
    + "</urlset>\n", encoding="utf-8")
(DOCS / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n", encoding="utf-8")
