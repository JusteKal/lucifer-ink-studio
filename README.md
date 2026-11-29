# Lucifer Ink — Studio de publications

Petit outil pour créer les visuels Instagram du studio Lucifer Ink (Ciney) : publications 4:5 et stories 9:16, exportées en PNG 1080 px.

## Utilisation

En ligne : https://justekal.github.io/lucifer-ink-studio/

Ou en local : ouvrir `Lucifer-Studio.html` dans un navigateur (double-clic). Le fichier contient tout : polices, logo et fonds. Aucune installation ni connexion n'est nécessaire.

1. Choisir le format : publication ou story
2. Choisir un modèle : Annonce, Horaires, Communiqué, Promo / Flash day
3. Modifier les textes, le fond, l'assombrissement et le cadrage
4. Télécharger le PNG

Les textes saisis sont gardés dans le navigateur d'une utilisation à l'autre.

## Développement

- `src/` : interface (`index.html`, `style.css`) et rendu sur canvas (`app.js`)
- `assets/` : logo, fonds, polices (Cinzel, Cormorant Garamond, Instrument Sans, licence SIL OFL)
- `tools/genbg.py` : génère les fonds « mur de plâtre et ombres végétales » (`python tools/genbg.py assets/bg`)

Après une modification, reconstruire le fichier autonome :

```
pip install pillow numpy
python build.py
```
