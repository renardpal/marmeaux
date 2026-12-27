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
let choix = null;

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
    p.classList.toggle("pale", choix !== null && p.dataset.g !== choix));
  document.querySelectorAll("#cultures button").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.g === choix));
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
  $("cultures").innerHTML = Object.entries(CULTURES).map(([g, [nom, couleur]]) => {
    const ha = total[g] || 0;
    // 235 ha : la plus grande surface d'une culture sur toute la période
    return `<li><button type="button" data-g="${g}"><span>${nom}</span>
      <span><i style="width:${Math.min(100, ha / 2.35)}%;background:${couleur}"></i></span>
      <span>${nombre(ha)} ha</span></button></li>`;
  }).join("");
  appliquerChoix();
}

function montrerChamp(e) {
  const p = e.target.closest(".c");
  if (!p) return;
  document.querySelector("#parcelles .vu")?.classList.remove("vu");
  p.classList.add("vu");
  const [groupe, code, ha] = CARTE.champs[$("annee").value][p.dataset.i];
  $("champ").textContent = `${CARTE.libelles[code] || CULTURES[groupe][0]}, ${nombre(ha, 1)} ha`;
}

dessinerCarte();
afficherAnnee();
$("annee").addEventListener("input", afficherAnnee);
$("parcelles").addEventListener("pointerover", montrerChamp);
$("parcelles").addEventListener("click", montrerChamp);
$("cultures").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  choix = choix === b.dataset.g ? null : b.dataset.g;
  appliquerChoix();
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

  const lignes = [`Analyse du ${jour}\u00a0: «\u00a0${(derniere.conclusion_conformite_prelevement || "").trim()}\u00a0»`];
  if (nitrates) lignes.push(`Nitrates : ${nombre(nitrates.resultat_numerique, 1)} mg/L, pour une limite de 50.`);
  if (durete) lignes.push(`Dureté : ${nombre(durete.resultat_numerique)} °f.`);
  $("eau").replaceChildren(...lignes.map((t) => Object.assign(document.createElement("p"), { textContent: t })));
}
afficherEau().catch(() => {});
