# Politique de confidentialité — ClipLeçon 1.8.0

Dernière mise à jour : 20 décembre 2026.

**Responsable :** Edmond Sahyoun (éditeur proposé : EdmondS Studio), Belgique.
**Contact :** edmondns@hotmail.com

ClipLeçon est une extension pédagogique indépendante et gratuite, sans compte utilisateur, destinée aux enseignants. Elle ne constitue pas un produit officiel de La Digitale ni de YouTube.

## Données et finalités

- La bibliothèque contient les identifiants YouTube, titres, consignes, catégories, bornes temporelles, favoris, dates de création/modification et éventuels liens de fiches Digiview. Ces données et les préférences sont conservées dans le stockage local du navigateur pour permettre la préparation et la réutilisation des vidéos.
- Sur les pages YouTube prises en charge, le script de l'extension lit l'identifiant de la vidéo, la position et la durée du lecteur. Le panneau ne s'affiche qu'à la demande de l'enseignant ; les données sont utilisées pour configurer le partage. La durée peut être saisie manuellement si elle est indisponible.
- Les QR codes et les liens directs sont construits localement. ClipLeçon 1.8.0 ne crée aucune fiche distante automatiquement, ne fait pas d'appel POST aux services internes de Digiview et ne transmet ni titres ni consignes de la bibliothèque à un serveur propre.
- Si l'enseignant choisit d'ouvrir Digiview, il peut utiliser le site officiel et y créer une fiche manuellement. Il gère cette fiche sur ce site ; il peut ensuite enregistrer son lien dans ClipLeçon.

## Services tiers

Les miniatures sont fournies par les serveurs d'images de YouTube. L'ouverture ou l'aperçu d'un lien Digiview charge le lecteur de La Digitale, qui utilise YouTube. Ces services reçoivent les informations de connexion habituelles du navigateur (par exemple adresse IP et identifiant de vidéo). Les liens partagés contiennent l'identifiant de la vidéo et ses bornes temporelles, pas le titre ni les consignes locales. Un lien de fiche hébergée peut donner accès à son contenu public.

La Digitale : https://ladigitale.dev/
YouTube / Google : https://policies.google.com/privacy?hl=fr

ClipLeçon ne contient aucun service propre de publicité, télémétrie, analyse comportementale, vente de données ou synchronisation centrale. L'absence de publicité ou de suivi par les services tiers ne peut être garantie.

## Conservation et contrôle

Les préparations restent stockées localement jusqu'à leur suppression ou à la désinstallation de l'extension. L'enseignant peut consulter, modifier, exporter, importer et supprimer sa bibliothèque. Les exports JSON sont des fichiers que l'utilisateur doit protéger et supprimer lui-même si nécessaire. La suppression d'une préparation locale ne révoque pas un lien partagé ni une fiche créée sur Digiview.

L'éditeur de ClipLeçon n'accède pas à la bibliothèque locale. Les demandes de confidentialité peuvent être adressées à edmondns@hotmail.com. Les utilisateurs peuvent aussi saisir l'autorité compétente en matière de protection des données (en Belgique, l'Autorité de protection des données : https://www.autoriteprotectiondonnees.be/).

## Permissions

- storage : bibliothèque et préférences locales ;
- tabs : identifier les onglets YouTube correspondant à la vidéo, ouvrir l'atelier et les liens choisis ;
- activeTab et scripting : lire la position/durée et, si nécessaire, réinjecter le panneau sur la page YouTube active après mise à jour ;
- contextMenus : raccourci de préparation depuis les pages ou liens YouTube ;
- clipboardWrite : copier les liens à la demande.
- scripts de contenu : uniquement sur www.youtube.com et m.youtube.com, pour les fonctions de sélection.

Aucune autorisation d'hôte générale n'est demandée pour La Digitale. Le chargement d'une page distante pour la lecture n'est pas une injection de code de l'extension sur ce domaine.
