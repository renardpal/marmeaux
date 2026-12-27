"use strict";

// Carte des champs. Les données sont dans carte.js.
const CULTURES = {
  ble: ["Blé et épeautre", "#dcc48c"],
  orge: ["Orge", "#ece1c0"],
  cereales: ["Autres céréales", "#b39d80"],
  colza: ["Colza", "#c9a545"],
  tournesol: ["Tournesol", "#b9744f"],
  luzerne: ["Luzerne et trèfle", "#86709c"],
  pois: ["Pois et lentilles", "#7fa29c"],
  lin: ["Lin", "#8aa6c8"],
  prairie: ["Prairie", "#b3bf9f"],
  autres: ["Jachère et divers", "#dcd8d4"],
};

const $ = (id) => document.getElementById(id);
const nombre = (n, d = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: d });
const choix = new Set(); // cultures choisies ; vide = toutes

function dessinerCarte() {
  const [l, h] = CARTE.taille;
  const [ex, ey] = CARTE.eglise;
  const svg = $("carte");
  svg.setAttribute("viewBox", `-10 -10 ${l + 20} ${h + 20}`);
  svg.innerHTML = `
    <path d="${CARTE.commune}" fill="#f4f2f0"/>
    <path d="${CARTE.bois}" fill="#74817c"/>
    <g id="parcelles"></g>
    <g fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">
      <path d="${CARTE.eau}" stroke="#6d8fb0" stroke-width="4"/>
      <path d="${CARTE.chemins}" stroke="#fff" stroke-width="3" opacity=".7"/>
      <path d="${CARTE.routes}" stroke="#fff" stroke-width="8"/>
      <path d="${CARTE.commune}" stroke="#3f1a28" stroke-width="3"/>
    </g>
    <path d="${CARTE.batiments}" fill="#3f1a28" pointer-events="none"/>
    ${CARTE.noms.map(([nom, x, y]) =>
      `<text class="lieu" y="${y}" x="${Math.min(Math.max(x, nom.length * 9), l - nom.length * 9)}">${nom}</text>`).join("")}
    <text class="bourg" x="${ex}" y="${ey - 60}">Marmeaux</text>`;
}

function appliquerChoix() {
  document.querySelectorAll("#parcelles .c").forEach((p) =>
    p.classList.toggle("pale", choix.size > 0 && !choix.has(p.dataset.g)));
  document.querySelectorAll("#cultures button").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.g ? choix.has(b.dataset.g) : choix.size === 0));
}

function afficherAnnee() {
  const annee = $("annee").value;
  const champs = CARTE.champs[annee];
  const total = {};
  for (const [groupe, , ha] of champs) total[groupe] = (total[groupe] || 0) + ha;

  $("annee-lue").textContent = annee;
  $("champ").textContent = "";
  $("parcelles").innerHTML = champs.map(([g, , , d], i) =>
    `<path class="c" data-g="${g}" data-i="${i}" fill="${CULTURES[g][1]}" fill-rule="evenodd" d="${d}"/>`).join("");
  $("cultures").innerHTML = `<li><button type="button">Toutes les cultures</button></li>`
    + Object.entries(CULTURES).map(([g, [nom, couleur]]) =>
      `<li><button type="button" data-g="${g}"><i style="background:${couleur}"></i>${nom} <span>${nombre(total[g] || 0)} ha</span></button></li>`).join("");
  appliquerChoix();
}

function montrerChamp(e) {
  const p = e.target.closest(".c");
  if (!p) return;
  document.querySelector("#parcelles .vu")?.classList.remove("vu");
  p.classList.add("vu");
  const [groupe, code, ha, , bio] = CARTE.champs[$("annee").value][p.dataset.i];
  $("champ").textContent = `${CARTE.libelles[code] || CULTURES[groupe][0]}, ${nombre(ha, 1)} ha${bio ? ", bio" : ""}`;
}

dessinerCarte();
afficherAnnee();
$("annee").addEventListener("input", afficherAnnee);
$("parcelles").addEventListener("pointerover", montrerChamp);
$("parcelles").addEventListener("click", montrerChamp);
$("cultures").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (!b.dataset.g) choix.clear();
  else if (!choix.delete(b.dataset.g)) choix.add(b.dataset.g);
  appliquerChoix();
});

// Population de Marmeaux : Cassini (EHESS) jusqu'en 1962, puis Insee.
// Au prochain recensement, ajouter une ligne à la fin.
const RECENSEMENTS = [
  [1793, 330], [1800, 275], [1806, 274], [1821, 254], [1831, 261], [1836, 245], [1841, 287], [1846, 249],
  [1851, 257], [1856, 266], [1861, 271], [1866, 299], [1872, 242], [1876, 213], [1881, 223], [1886, 229],
  [1891, 213], [1896, 200], [1901, 188], [1906, 184], [1911, 152], [1921, 133], [1926, 143], [1931, 132],
  [1936, 117], [1946, 119], [1954, 112], [1962, 118], [1968, 91], [1975, 84], [1982, 67], [1990, 67],
  [1999, 83], [2007, 76], [2012, 79], [2017, 93], [2023, 84], [2025, 78],
];
const REPERES = [1793, 1866, 1982, RECENSEMENTS.at(-1)[0]];

function dessinerCourbe(survol) {
  const svg = $("courbe");
  const l = svg.clientWidth, h = 340, haut = 40, bas = 34, bord = 22;
  const [debut, fin] = [RECENSEMENTS[0][0], RECENSEMENTS.at(-1)[0]];
  const x = (an) => bord + (an - debut) / (fin - debut) * (l - 2 * bord);
  const y = (n) => h - bas - n / 330 * (h - bas - haut);
  const point = ([an, n]) => {
    const ancre = x(an) < 80 ? "start" : x(an) > l - 80 ? "end" : "middle";
    const px = ancre === "start" ? x(an) - 6 : ancre === "end" ? x(an) + 6 : x(an);
    const trait = survol ? `<line class="axe" x1="${x(an)}" x2="${x(an)}" y1="26" y2="${h - bas}"/>` : "";
    return `${trait}<circle cx="${x(an)}" cy="${y(n)}" r="5"/>
      <text class="valeur" x="${px}" y="${survol ? 18 : y(n) - 14}" text-anchor="${ancre}">${survol ? `${an} : ${n} habitants` : n}</text>`;
  };
  svg.setAttribute("viewBox", `0 0 ${l} ${h}`);
  svg.innerHTML = `
    <line class="axe" x1="0" x2="${l}" y1="${h - bas}" y2="${h - bas}"/>
    ${[1800, 1850, 1900, 1950, 2000].map((an) => `<text x="${x(an)}" y="${h - 8}" text-anchor="middle">${an}</text>`).join("")}
    <polyline class="trace" points="${RECENSEMENTS.map(([an, n]) => `${x(an)},${y(n)}`).join(" ")}"/>
    ${(survol ? [survol] : RECENSEMENTS.filter(([an]) => REPERES.includes(an))).map(point).join("")}`;
}

function survolerCourbe(e) {
  const cadre = $("courbe").getBoundingClientRect();
  const position = (e.clientX - cadre.left - 22) / (cadre.width - 44);
  const an = 1793 + position * (RECENSEMENTS.at(-1)[0] - 1793);
  dessinerCourbe(RECENSEMENTS.reduce((a, r) => (Math.abs(r[0] - an) < Math.abs(a[0] - an) ? r : a)));
}

dessinerCourbe();
$("courbe").addEventListener("pointermove", survolerCourbe);
$("courbe").addEventListener("pointerdown", survolerCourbe);
$("courbe").addEventListener("pointerleave", () => dessinerCourbe());
addEventListener("resize", () => dessinerCourbe());

// Part des surfaces agricoles en bio ou en conversion, en %.
// Agence Bio de 2019 à 2024, puis registre de l'IGN (outils/faire-carte.py l'affiche).
const BIO = [[2019, 50], [2020, 55], [2021, 55], [2022, 56], [2023, 55], [2024, 56], [2025, 41]];

function dessinerBio() {
  const svg = $("bio");
  const l = svg.clientWidth, h = 150;
  const x = (i) => 24 + i * (l - 48) / (BIO.length - 1);
  const y = (n) => h - 30 - n * 1.5;
  svg.setAttribute("viewBox", `0 0 ${l} ${h}`);
  svg.innerHTML = `
    <line class="axe" x1="0" x2="${l}" y1="${h - 30}" y2="${h - 30}"/>
    <polyline class="trace" points="${BIO.map(([, n], i) => `${x(i)},${y(n)}`).join(" ")}"/>
    ${BIO.map(([an, n], i) => `<circle cx="${x(i)}" cy="${y(n)}" r="5"/>
      <text class="valeur" x="${x(i)}" y="${y(n) - 13}" text-anchor="middle">${n}</text>
      <text x="${x(i)}" y="${h - 8}" text-anchor="middle">${an}</text>`).join("")}`;
}
dessinerBio();
addEventListener("resize", dessinerBio);

// Logements selon l'Insee : année, habités à l'année, secondaires, vacants.
const LOGEMENTS = [
  [1968, 33, 19, 11], [1975, 30, 27, 5], [1982, 29, 28, 8], [1990, 26, 35, 3], [1999, 36, 27, 6],
  [2007, 37, 24, 10], [2012, 40, 22, 9], [2017, 42, 26, 7], [2023, 39, 28, 7],
];
const MARGE_NOMS = 128;

function dessinerLogements(survol) {
  const svg = $("logements");
  const l = svg.clientWidth, h = 340, haut = 40, bas = 34, bord = 22;
  const [debut, fin] = [LOGEMENTS[0], LOGEMENTS.at(-1)];
  const x = (an) => bord + (an - debut[0]) / (fin[0] - debut[0]) * (l - bord - MARGE_NOMS);
  const y = (n) => h - bas - n / 42 * (h - bas - haut);
  const lu = survol || fin;
  const courbes = [["habites", "à l'année"], ["secondaires", "secondaires"], ["vacants", "vacants"]];
  svg.setAttribute("viewBox", `0 0 ${l} ${h}`);
  svg.innerHTML = `
    <line class="axe" x1="0" x2="${l}" y1="${h - bas}" y2="${h - bas}"/>
    ${survol ? `<line class="axe" x1="${x(lu[0])}" x2="${x(lu[0])}" y1="26" y2="${h - bas}"/>
      <text class="valeur" x="${x(lu[0])}" y="18" text-anchor="middle">${lu[0]}</text>` : ""}
    ${[1970, 1990, 2010].map((an) => `<text x="${x(an)}" y="${h - 8}" text-anchor="middle">${an}</text>`).join("")}
    ${courbes.map(([classe, nom], i) => `
      <polyline class="trace ${classe}" points="${LOGEMENTS.map((r) => `${x(r[0])},${y(r[i + 1])}`).join(" ")}"/>
      <circle cx="${x(lu[0])}" cy="${y(lu[i + 1])}" r="5"/>
      <text x="${x(fin[0]) + 12}" y="${y(fin[i + 1]) + 6}"><tspan class="valeur">${lu[i + 1]}</tspan> ${nom}</text>`).join("")}`;
}

function survolerLogements(e) {
  const cadre = $("logements").getBoundingClientRect();
  const an = 1968 + (e.clientX - cadre.left - 22) / (cadre.width - 22 - MARGE_NOMS) * (LOGEMENTS.at(-1)[0] - 1968);
  dessinerLogements(LOGEMENTS.reduce((a, r) => (Math.abs(r[0] - an) < Math.abs(a[0] - an) ? r : a)));
}

dessinerLogements();
$("logements").addEventListener("pointermove", survolerLogements);
$("logements").addEventListener("pointerdown", survolerLogements);
$("logements").addEventListener("pointerleave", () => dessinerLogements());
addEventListener("resize", () => dessinerLogements());

// Âges : autant de points que le nombre écrit au bout de la ligne.
document.querySelectorAll(".signes b").forEach((b) => {
  const signes = document.createElement("div");
  signes.innerHTML = "<i></i>".repeat(Number(b.textContent));
  b.before(signes);
});

// Dernière analyse de l'eau du robinet, lue en direct sur Hub'Eau.
// Si le service ne répond pas, le texte prévu dans la page reste affiché.
async function afficherEau() {
  const r = await fetch("https://hubeau.eaufrance.fr/api/v1/qualite_eau_potable/resultats_dis?code_commune=89244&size=200&sort=desc");
  if (!r.ok) return;
  const mesures = (await r.json()).data;
  const derniere = mesures[0];
  if (!derniere) return;
  const memeJour = mesures.filter((m) => m.code_prelevement === derniere.code_prelevement);
  const nitrates = memeJour.find((m) => m.libelle_parametre === "Nitrates (en NO3)");
  const durete = memeJour.find((m) => m.libelle_parametre === "Titre hydrotimétrique");
  const jour = new Date(derniere.date_prelevement).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

  const avis = document.createElement("q");
  avis.textContent = (derniere.conclusion_conformite_prelevement || "").trim();
  const lignes = [[`Analyse du ${jour}\u00a0: `, avis]];
  if (nitrates) lignes.push([`Nitrates : ${nombre(nitrates.resultat_numerique, 1)} mg/L, pour une limite de 50.`]);
  if (durete) lignes.push([`Dureté : ${nombre(durete.resultat_numerique)} °f.`]);
  $("eau").replaceChildren(...lignes.map((contenu) => {
    const p = document.createElement("p");
    p.append(...contenu);
    return p;
  }));
}
afficherEau().catch(() => {});
