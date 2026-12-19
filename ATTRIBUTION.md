# ClipLeçon 1.8.0 — crédits et licences

ClipLeçon est un projet pédagogique indépendant, non officiel et non affilié à La Digitale, Digiview, Google ou YouTube.
Éditeur : Edmond Sahyoun (nom d'éditeur proposé : EdmondS Studio).

## Digiview

- Projet : https://ladigitale.dev/digiview/
- Code source : https://codeberg.org/ladigitale/digiview
- Créateur : Emmanuel Zimmert / La Digitale.
- Version du code original analysé : 1.4.2 (archive digiview-master.zip, révision 0cd00c6d25a703060c7dc0a6c1a0ee32a8447ce4).
- Licence de Digiview : GNU AGPL v3 ; texte intégral dans LICENSE. Le code original comporte des exceptions de licence concernant certaines polices, qui ne sont pas incorporées ici.

ClipLeçon n'embarque pas le lecteur PHP/JS de Digiview. Le projet utilise le lecteur public à l'adresse ladigitale.dev/digiview/inc/video.php en configurant l'identifiant YouTube et les bornes. Le serveur original reste indépendant ; sa disponibilité, les autorisations d'accès et les droits des plateformes tierces ne sont pas accordés par la licence logicielle. La version 1.8.0 supprime la passerelle d'appels POST depuis un onglet masqué. La création manuelle d'une fiche reste possible sur le site.

Le code propre de ClipLeçon est distribué sous GNU AGPL v3, sans garantie. Les modifications de la version 1.7.1 sont datées du 20 décembre 2026 et documentées dans CHANGELOG.md. Les notices et textes de licences des dépendances restent inclus.

## QR codes
- Arase, QR Code generator : MIT, voir LICENSE-QR-Arase-MIT.txt, notices maintenues dans vendor/qr.js.
- La notice Apache 2.0 historique est conservée ; le générateur QR actuel n'intègre pas cette dépendance.

## Distribution
Le ZIP contient le code source complet modifiable, sans compilation nécessaire. Avant publication, joindre une URL stable du code et de la politique de confidentialité. L'utilisation du lecteur public doit être clarifiée avant une diffusion importante ; aucune affiliation n'est revendiquée.
