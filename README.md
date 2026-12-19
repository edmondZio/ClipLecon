# ClipLeçon — 1.8.0

Extension indépendante pour préparer des vidéos et extraits pédagogiques via le lecteur Digiview de La Digitale. Gratuite, sans compte ni publicité propre, code source AGPL v3.

## Installer pour un test local
1. Décompresser le ZIP dans un dossier permanent.
2. Edge : ouvrir edge://extensions ; Chrome : chrome://extensions.
3. Activer le mode développeur, puis Charger l'extension non empaquetée ; sélectionner le dossier qui contient manifest.json.
4. Si la vidéo YouTube était déjà ouverte, la recharger. Épingler l'icône ClipLeçon.
5. Pour migrer : exporter la bibliothèque depuis le mode complet de l'ancienne extension, puis importer le JSON dans ClipLeçon. Ne désinstaller l'ancienne qu'après contrôle.

## Utilisation
- Sur une vidéo YouTube, cliquer sur ClipLeçon. Vidéo entière : cliquer sur Générer le lien et le QR code. La durée vient du lecteur de la vidéo déjà ouverte. Si elle est inconnue, attendre le chargement ou saisir la durée totale.
- Extrait : sélectionner Extrait pour ouvrir le panneau flottant sur YouTube. La fin est initialisée à la durée totale si disponible. Les horloges capturent les positions ; le panneau reste ouvert et peut être déplacé.
- Tester le lien avant de le transmettre. Les élèves n'installent pas l'extension.
- Bibliothèque : les préparations sont locales. Dans le mode complet, export/import, catégories, description et favoris ; suppression individuelle avec confirmation. Un lien local supprimé ne révoque pas les liens déjà partagés.
- L'atelier ouvre Digiview pour créer manuellement une fiche hébergée si souhaité. On peut ensuite coller son lien dans le champ dédié.
- La génération de liens directs et QR ne crée aucune fiche ou requête POST vers Digiview.

## Limites
Le lecteur public et YouTube sont externes : disponibilité, publicités et restrictions des vidéos ne sont pas garanties. La lecture de vidéo privée, non intégrable, en direct ou soumise à une restriction peut échouer. La diffusion publique présuppose une vérification du nom, des règles de plateformes et des conditions d'utilisation du lecteur public.

## Source
Aucun build nécessaire. manifest.json à la racine ; les scripts JS, CSS, HTML, icônes et QR generator sont fournis intégralement. Voir ATTRIBUTION.md, LICENSE, CHANGELOG.md et PRIVACY-POLICY.md. Pour reproduire les tests, consulter le kit de prépublication.
