# Site de Marmeaux

Le site est dans le dossier `docs/`, publié par GitHub Pages : ce qui arrive sur la branche `main` est mis en ligne. Il n'y a rien à installer. Il y a un fichier par page, et le menu est recopié dans chacun.

- Avant chaque mise en ligne : lancer `python3 outils/versions.py`. Il évite que les navigateurs gardent d'anciens fichiers, et met à jour le plan du site.
- Quand marmeaux.fr sera branché : changer `SITE` dans `outils/versions.py`, puis lancer le script.
- Actualités : elles viennent de PanneauPocket, rien à faire.
- Eau du robinet : lue en direct sur Hub'Eau, rien à faire.
- Horaires et coordonnées de la mairie : à changer dans `docs/index.html` et à deux endroits de `docs/mairie.html` (le texte, et la fiche pour Google en haut du fichier).
- Élus : `docs/mairie.html`. Écoles et santé : `docs/ecole-sante.html`. Associations : `docs/village.html`. Trajets et annonces : `docs/s-installer.html`.
- Population : l'Insee la met à jour chaque année en décembre. À changer dans `docs/index.html` et `docs/village.html` (« Les habitants »), et dans la liste `RECENSEMENTS` de `docs/village.js`. Logements : liste `LOGEMENTS` du même fichier.
- `pratique.html`, `vivre-ici.html`, `decouvrir.html` et `se-loger.html` sont d'anciennes adresses, qui renvoient aux nouvelles pages.
- Hébergeur : indiqué dans `docs/mentions-legales.html`, à changer si le site déménage.
- Dessin du relief : `outils/faire-relief.py`, à ne relancer que pour changer le dessin.
- Carte des champs : lancer `outils/faire-carte.py 2026` quand l'IGN publie le registre 2026, puis remplacer 2025 par 2026 dans `docs/village.html` (curseur de l'année et phrase sur le bio, dont le script affiche le pourcentage) et ajouter ce pourcentage à la liste `BIO` de `docs/village.js`.
