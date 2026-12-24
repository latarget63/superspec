# SuperSpec · Conduite Lite 1.0

Un simulateur WebGL2 autonome pour Chrome. Les ressources sont locales. Lancez les commandes depuis la racine du dossier avec Node 24 et npm. L'ouverture directe en file:// ne charge pas les modules et les textures.

```sh
npm ci
npm test
npm run build
npm run preview
```

Utilisez l'adresse locale indiquée par Vite. Pour développer, lancez `npm run dev`. Pour publier, copiez le contenu de `dist/` dans le même dossier sur un serveur statique, en gardant les noms et la casse. Le chemin de base relatif accepte un sous-dossier GitHub Pages.

## Piloter

ZQSD ou flèches pour accélérer, tourner et freiner. En automatique, maintenez le frein à l'arrêt pour reculer. En manuel, E monte un rapport, R descend jusqu'à la marche arrière à l'arrêt. Espace actionne le frein à main. Commandes affiche les boutons tactiles. Les profils 145, 177 et 205 ch modifient une courbe de couple indicative. Les performances n'ont pas été étalonnées sur une voiture réelle.

Vue alterne conducteur, capot et poursuite. Plan agrandit la carte. Radio permet de sélectionner un fichier audio local, de le lire, de régler le volume et de couper le son. Aucune station distante ni musique fournie. L'afficheur donne l'heure locale, une température ambiante simulée de 21 °C, le statut audio et la distance de session. Quitter ferme la session. Reprendre crée un nouveau contexte.

## Arborescence

| Fichier | Responsabilité |
|---|---|
| index.html, src/style.css | Barre de commandes, carte, compteur et écran de reprise |
| src/main.ts | Cycle de vie, PMREM, rendu, pause et mesures |
| src/cockpit.ts | GLB, KTX2, aiguilles, écran, mains, caméras et miroirs |
| src/village.ts | Route, trottoirs fusionnés, instances, niveaux de détail et retrait de tronçons |
| src/physics.ts, src/input.ts | Dynamique longitudinale et latérale, boîte, limites de route, clavier et tactile |
| src/hud.ts | Carte en cache, jauges DOM, radio locale et panneaux |
| public/ | Modèle, atlas, transcodeur Basis et licences |
| test.mjs | Tests de physique sans navigateur |

## Choix de rendu

- Le fichier rc.glb est une extraction simplifiée du modèle fourni dans la V14, avec groupes statiques fusionnés et pivots conservés. Le maillage utilise EXT_meshopt_compression. L'atlas instruments.ktx2 en UASTC avec mipmaps provient des graphismes du cockpit. Le transcodage matériel dépend du navigateur. Les deux actifs finaux sont inclus, sans dépendance au configurateur ni à ses outils de création.
- DPR fixe égal au minimum du DPR du navigateur et de 2. Le MSAA est demandé à la création du contexte. Aucun redimensionnement pendant les mouvements, aucun effet de flou. Un écran de DPR supérieur à 2, la compression, les niveaux de détail et le filtrage des textures restent des compromis visuels.
- Un soleil, un éclairage hémisphérique et un environnement PMREM généré une fois. Le ciel utilise un dégradé léger. Les ombres de contact sont approximées. Il n'y a pas de passe SSAO ni de bloom. Seuls la route et le sol utilisent l'anisotropie maximale.
- Les deux miroirs utilisent chacun une cible 512 × 256 et une caméra limitée à 94 m. Un seul miroir est rendu par image en cockpit. Les rétroviseurs sont désactivés dans les autres vues. Les mains sont simplifiées et suivent le volant. Le modèle extérieur reste statique au niveau des roues.
- Le village procédural s'étend sur une route sinueuse sans intersections. Sept tronçons de 64 m sont conservés, dont trois proches détaillés. Les collisions sont limitées aux bords de chaussée. Le trafic, les piétons, les dégâts et le son moteur de la version complète ne sont pas inclus.
- Le chargement initial inclut les trois vues pour éviter de bloquer à la bascule. En stationnement le rendu est espacé, la boucle reste disponible pour les entrées. En arrière-plan la boucle s'arrête et le lecteur se met en pause. Déclencher à nouveau la lecture au retour.

## Checklist Chrome DevTools

1. **Network**. Désactiver le cache et recharger. Vérifier les réponses GLB, KTX2, WASM, JS et CSS. Distinguer taille transférée et taille des ressources. Le total des fichiers nécessaires est voisin de 3,8 Mo avant compression HTTP. Aucune requête audio au démarrage. Refaire cache actif.
2. **Netteté**. Conserver la même fenêtre à 100 % de zoom et comparer arrêt, braquage et accélération. Vérifier au moyen du code ci-dessous que les dimensions du canvas restent fixes. Contrôler les graduations, la signalisation et le cadre des deux miroirs.
3. **Performance**. Enregistrer séparément le démarrage à froid puis 60 secondes de conduite après chauffe, incluant des transitions entre tronçons et les trois vues. Viser 16,7 ms par image à 60 Hz ou 33,3 ms à 30 Hz. Examiner les tâches de plus de 50 ms, la compilation des shaders, le décodage, les allocations et les pics aux frontières. La cible en conduite est zéro tâche longue. Elle doit être mesurée sur le matériel cible.
4. **Rendu**. Lire `window.liteStats` pendant la conduite. Les appels et triangles incluent le miroir rendu dans la même image. Les compteurs varient avec la caméra et le frustum. Le champ dt est plafonné à 50 ms et ne sert pas au calcul des FPS. Utiliser le panneau Performance pour les durées réelles.
5. **Mémoire et VRAM**. Prendre un instantané de tas après chauffe puis après dix cycles de lancement, conduite, radio, changement de vue et sortie, avec collecte forcée entre les mesures. Vérifier les nœuds détachés, écouteurs, buffers et AudioContext. Après Quitter, le canvas WebGL doit disparaître et liteStats être supprimé. Comparer les compteurs après reprise au même endroit. Vérifier aussi la mémoire GPU via le gestionnaire Chrome et, si disponible, une capture WebGL. Les compteurs de Three.js indiquent des objets, pas des octets VRAM. Les deux miroirs en RGBA8 représentent 1 Mio de couleur au total, hors profondeur. Ajouter le framebuffer MSAA, la profondeur, les buffers, les mipmaps et le format réellement transcodé.
6. **Pause**. Masquer l'onglet pendant 20 secondes puis revenir. Vérifier l'absence de saut de position et de touche bloquée. Tester aussi la sortie avec une radio active et la reprise.
7. **Régression**. Refaire la mesure sur GPU intégré et dédié, à DPR 1 et 2, sans extension ni limitation artificielle. Comparer médiane, 95e centile, tâches longues et mémoire stable. Le coût en pixels à DPR 2 est quatre fois celui à DPR 1.

```js
const c = document.querySelector('#stage canvas')
console.table({largeur:c.width, hauteur:c.height, dpr:devicePixelRatio,
  msaa:c.getContext('webgl2').getContextAttributes().antialias, ...window.liteStats})
```

Les licences de Three.js, Meshoptimizer et du transcodeur Basis Universal sont fournies dans public/LICENCES.txt. Le modèle de la voiture provient des éléments fournis pour SuperSpec.
