# Site de Marmeaux

Le site est dans le dossier `docs/`, publié par GitHub Pages : ce qui arrive sur la branche `main` est mis en ligne. Il n'y a rien à installer.

- Après une modification de `style.css`, `site.js` ou `carte.js` : lancer `python3 outils/versions.py` avant de mettre en ligne, sinon les navigateurs gardent l'ancien fichier quelques minutes.
- Actualités : elles viennent de PanneauPocket, rien à faire.
- Eau du robinet : lue en direct sur Hub'Eau, rien à faire.
- Horaires, élus, associations : à modifier dans `docs/index.html`.
- Population : l'Insee la met à jour chaque année en décembre. À changer dans `docs/index.html` (en haut de page et « Les habitants ») et dans la liste `RECENSEMENTS` de `docs/site.js`. Logements : liste `LOGEMENTS` du même fichier.
- Hébergeur : indiqué dans `docs/mentions-legales.html`, à changer si le site déménage.
- Dessin du relief : `outils/faire-relief.py`, à ne relancer que pour changer le dessin.
- Carte des champs : lancer `outils/faire-carte.py 2026` quand l'IGN publie le registre 2026, puis remplacer 2025 par 2026 dans `docs/index.html` (curseur de l'année et phrase sur le bio, dont le script affiche le pourcentage) et ajouter ce pourcentage à la liste `BIO` de `docs/site.js`.
