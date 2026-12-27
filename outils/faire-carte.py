#!/usr/bin/env python3
"""Fabrique docs/carte.js à partir des données ouvertes de l'IGN.

À relancer une fois par an, quand le nouveau registre parcellaire (RPG) sort :
    pip install shapely
    python3 faire-carte.py
"""
import json
import math
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from shapely import affinity, transform
from shapely.geometry import shape
from shapely.ops import unary_union

INSEE = "89244"
SORTIE = Path(__file__).resolve().parent.parent / "docs" / "carte.js"
PREMIERE_ANNEE = 2015
DERNIERE_ANNEE = int(sys.argv[1]) if len(sys.argv) > 1 else 2025
METRES_PAR_UNITE = 2.5

# Ordre = ordre de la légende. Tout code absent d'ici tombe dans "autres".
GROUPES = {
    "ble": "BTH BTP BDH BDP EPE",
    "orge": "ORH ORP",
    "cereales": "AVH AVP SGH SGP TTH TTP SRS CAG CAH MCR MIS MLT SOG",
    "colza": "CZH CZP",
    "tournesol": "TRN",
    "luzerne": "LUZ LU5 LU6 LU7 LU8 TRE TR5 TR6 TR7 TR8 SAI SA7 LOT MLF ML5 ML6 MLC MLG",
    "pois": "PHI PPR LEC FVL PCH SOJ MPC",
    "lin": "LIH LIP",
    "prairie": "PPH PTR PRL RGA",
}
GROUPE_DE = {code: g for g, codes in GROUPES.items() for code in codes.split()}


def lire(url):
    with urllib.request.urlopen(url, timeout=90) as r:
        return json.load(r)


def wfs(couche, bbox=None):
    p = {"SERVICE": "WFS", "VERSION": "2.0.0", "REQUEST": "GetFeature", "COUNT": 5000,
         "OUTPUTFORMAT": "application/json", "TYPENAMES": couche}
    if bbox:
        p |= {"SRSNAME": "CRS:84", "BBOX": ",".join(map(str, bbox)) + ",CRS:84"}
    f = lire("https://data.geopf.fr/wfs/ows?" + urllib.parse.urlencode(p))["features"]
    if len(f) >= 5000:
        sys.exit(f"{couche} : réponse tronquée à 5000 objets")
    return f


commune = shape(lire(f"https://geo.api.gouv.fr/communes/{INSEE}?fields=contour")["contour"])
lon0, lat0, lon1, lat1 = commune.bounds
bbox = (lon0 - .002, lat0 - .002, lon1 + .002, lat1 + .002)
kx, ky = 111320 * math.cos(math.radians((lat0 + lat1) / 2)), 111195


def metres(geom):
    """Degrés vers mètres, origine au coin nord-ouest, y vers le bas."""
    return transform(geom, lambda c: [[(x - lon0) * kx, (lat1 - y) * ky] for x, y in c[:, :2]])


C = metres(commune)


def polygones(g):
    if g.geom_type == "Polygon":
        return [g]
    return [p for q in getattr(g, "geoms", []) for p in polygones(q)]


def lignes(g):
    if g.geom_type == "LineString":
        return [g]
    return [p for q in getattr(g, "geoms", []) for p in lignes(q)]


def suite(coords):
    pts = []
    for x, y in coords:
        p = (round(x / METRES_PAR_UNITE), round(y / METRES_PAR_UNITE))
        if not pts or pts[-1] != p:
            pts.append(p)
    return "M" + " ".join(f"{x} {y}" for x, y in pts) if len(pts) > 1 else ""


def trace(g, tolerance=3):
    if g.is_empty:
        return ""
    g = g.simplify(tolerance)
    d = "".join(t + "z" for p in polygones(g) for a in (p.exterior, *p.interiors) if (t := suite(a.coords[:-1])))
    return d + "".join(suite(l.coords) for l in lignes(g))


def coupe(f):
    g = metres(shape(f["geometry"]))
    if g.geom_type.endswith("Polygon"):
        g = g.buffer(0)
    return g.intersection(C)


annees = range(PREMIERE_ANNEE, DERNIERE_ANNEE + 1)
couches = ["batiment", "troncon_de_route", "zone_de_vegetation", "troncon_hydrographique",
           "lieu_dit_non_habite", "zone_d_habitation"]
with ThreadPoolExecutor(5) as ex:
    rpg = dict(zip(annees, ex.map(
        lambda a: wfs(f"RPG.{'LATEST' if a == DERNIERE_ANNEE else a}:parcelles_graphiques", bbox), annees)))
    topo = dict(zip(couches, ex.map(lambda c: wfs(f"BDTOPO_V3:{c}", bbox), couches)))
    codes = {f["properties"]["code_culture"]: f["properties"]["libelle_culture"]
             for f in wfs("RPG.LATEST:codes_cultures")}

libelles, champs = {}, {}
for annee, objets in rpg.items():
    champs[annee] = []
    for f in objets:
        g = coupe(f)
        if g.area < 500:
            continue
        code = f["properties"]["code_cultu"]
        if code in codes:
            libelles[code] = codes[code].replace("’", "'").split(" (")[0]
        champ = [GROUPE_DE.get(code, "autres"), code, round(g.area / 1e4, 1), trace(g)]
        # Le registre n'indique les parcelles bio que depuis 2025.
        champs[annee].append(champ + [1] if f["properties"].get("bio") else champ)

bois = unary_union([g for f in topo["zone_de_vegetation"]
                    if f["properties"]["nature"].startswith(("Bois", "Forêt")) and (g := coupe(f)).area > 0])
routes = {"route": [], "chemin": []}
for f in topo["troncon_de_route"]:
    genre = "route" if f["properties"]["nature"].startswith("Route à") else "chemin"
    routes[genre] += lignes(coupe(f))
batiments = [g for f in topo["batiment"] if (g := coupe(f)).area > 15]
eglise = next(metres(shape(f["geometry"])).centroid for f in topo["batiment"]
              if f["properties"]["nature"] == "Eglise" and coupe(f).area > 0)

libelles |= {"LUZ": "Luzerne", "TRE": "Trèfle"}

noms = []
for couche in ("lieu_dit_non_habite", "zone_d_habitation"):
    for f in topo[couche]:
        g = metres(shape(f["geometry"])).centroid
        nom = f["properties"]["toponyme"]
        if nom and C.contains(g) and nom != "Marmeaux":
            noms.append([nom[0].upper() + nom[1:], round(g.x / METRES_PAR_UNITE), round(g.y / METRES_PAR_UNITE)])

carte = {
    "taille": [round(C.bounds[2] / METRES_PAR_UNITE), round(C.bounds[3] / METRES_PAR_UNITE)],
    "eglise": [round(eglise.x / METRES_PAR_UNITE), round(eglise.y / METRES_PAR_UNITE)],
    "commune": trace(C),
    "bois": trace(bois, 5),
    "eau": "".join(trace(coupe(f)) for f in topo["troncon_hydrographique"]),
    "routes": "".join(trace(l) for l in routes["route"]),
    "chemins": "".join(trace(l, 5) for l in routes["chemin"]),
    "batiments": "".join(trace(b, 1) for b in batiments),
    "noms": noms,
    "libelles": libelles,
    "champs": champs,
}
SORTIE.write_text("// Fabriqué par outils/faire-carte.py, ne pas modifier à la main.\nconst CARTE = "
                  + json.dumps(carte, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
derniers = champs[DERNIERE_ANNEE]
bio = sum(c[2] for c in derniers if len(c) > 4) / sum(c[2] for c in derniers)
print(f"Bio en {DERNIERE_ANNEE} : {bio:.0%} des surfaces agricoles")
print(SORTIE, SORTIE.stat().st_size // 1024, "Ko, bois", round(bois.area / 1e4), "ha")
