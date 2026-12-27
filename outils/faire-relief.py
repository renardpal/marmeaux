#!/usr/bin/env python3
"""Dessine docs/relief.svg : le relief réel autour de Marmeaux, vu depuis le sud.

Chaque trait est une coupe est-ouest du terrain (altitudes IGN, RGE ALTI).
Les traits sont plus clairs à l'intérieur de la commune.
"""
import json
import math
import time
import urllib.request
from pathlib import Path

from shapely.geometry import Point, shape

SORTIE = Path(__file__).resolve().parent.parent / "docs" / "relief.svg"
VILLAGE = (4.0975, 47.5815)
LARGEUR_KM, NORD_KM, SUD_KM = 11, 4.6, 2.6
RANGS, POINTS = 46, 190
L, H = 1800, 760          # taille du dessin
HAUT, PAS = 190, 11.6     # premier trait, écart entre deux traits
EXAGERATION = 1.25        # pixels par mètre d'altitude

kx, ky = 111.32 * math.cos(math.radians(VILLAGE[1])), 111.195
lons = [VILLAGE[0] + (i / (POINTS - 1) - .5) * LARGEUR_KM / kx for i in range(POINTS)]
lats = [VILLAGE[1] + (NORD_KM - j / (RANGS - 1) * (NORD_KM + SUD_KM)) / ky for j in range(RANGS)]

with urllib.request.urlopen("https://geo.api.gouv.fr/communes/89244?fields=contour", timeout=60) as r:
    commune = shape(json.load(r)["contour"])


def altitudes(points):
    corps = json.dumps({"lon": "|".join(f"{x:.6f}" for x, _ in points), "lat": "|".join(f"{y:.6f}" for _, y in points),
                        "resource": "ign_rge_alti_wld", "delimiter": "|", "zonly": "true"}).encode()
    q = urllib.request.Request("https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json", corps,
                               {"Content-Type": "application/json"})
    with urllib.request.urlopen(q, timeout=90) as r:
        return json.load(r)["elevations"]


tous = [(x, y) for y in lats for x in lons]
z = []
for i in range(0, len(tous), 3000):
    z += altitudes(tous[i:i + 3000])
    time.sleep(.3)
if min(z) < 0:
    raise SystemExit("altitudes manquantes")
bas = min(z)


def lisse(v):
    return [sum(v[max(0, i - 1):i + 2]) / len(v[max(0, i - 1):i + 2]) for i in range(len(v))]


traits = []
rang_village = min(range(RANGS), key=lambda j: abs(lats[j] - VILLAGE[1]))
for j, lat in enumerate(lats):
    ligne = lisse(z[j * POINTS:(j + 1) * POINTS])
    pts = [(i / (POINTS - 1) * L, HAUT + j * PAS - (a - bas) * EXAGERATION + 60) for i, a in enumerate(ligne)]
    d = "M" + " ".join(f"{x:.0f} {y:.1f}" for x, y in pts)
    traits.append(f'<path class="fond" d="{d} {L} {H} 0 {H}z"/><path class="loin" d="{d}"/>')
    dedans, morceau = [commune.contains(Point(x, lat)) for x in lons], []
    for p, ok in zip(pts + [None], dedans + [False]):
        if ok:
            morceau.append(p)
        elif morceau:
            if len(morceau) > 1:
                traits.append('<path class="ici" d="M' + " ".join(f"{x:.0f} {y:.1f}" for x, y in morceau) + '"/>')
            morceau = []
    if j == rang_village:
        village = pts[POINTS // 2]

x, y = village
SORTIE.write_text(f"""<svg id="fond" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {L} {H}" preserveAspectRatio="xMidYMax slice" >
<style>
path {{ fill: none; stroke-linejoin: round; }}
.fond {{ fill: #3f1a28; }}
.loin {{ stroke: #a87f88; stroke-width: 1; opacity: .5; }}
.ici {{ stroke: #f6ebe6; stroke-width: 1.7; }}
.point {{ fill: #f6ebe6; }}
/* relief.svg#fond : sans la commune, pour les autres pages que l'accueil. */
#fond:target .ici {{ stroke: #a87f88; stroke-width: 1; opacity: .5; }}
#fond:target .point {{ display: none; }}
</style>
{"".join(traits)}
<circle class="point" cx="{x:.0f}" cy="{y:.1f}" r="4.5"/>
</svg>
""", encoding="utf-8")
print(SORTIE.stat().st_size // 1024, "Ko", "altitudes", bas, max(z), "village", village)
