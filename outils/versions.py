#!/usr/bin/env python3
"""Change l'adresse des fichiers CSS et JS modifiés (style.css?v=...).

À lancer avant chaque mise en ligne. Sans cela, les navigateurs gardent
l'ancien fichier jusqu'à dix minutes et la page s'affiche de travers.
"""
import hashlib
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"


def adresse(m):
    empreinte = hashlib.sha256((DOCS / m[2]).read_bytes()).hexdigest()[:8]
    return f'{m[1]}="{m[2]}?v={empreinte}"'


for page in DOCS.glob("*.html"):
    texte = page.read_text(encoding="utf-8")
    page.write_text(re.sub(r'(href|src)="([\w-]+\.(?:css|js))(?:\?v=\w+)?"', adresse, texte), encoding="utf-8")
