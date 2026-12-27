"use strict";

// Dernière analyse de l'eau du robinet, lue en direct sur Hub'Eau.
// Si le service ne répond pas, le texte prévu dans la page reste affiché.
const nombre = (n, d = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: d });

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
  document.getElementById("eau").replaceChildren(...lignes.map((contenu) => {
    const p = document.createElement("p");
    p.append(...contenu);
    return p;
  }));
}
afficherEau().catch(() => {});
