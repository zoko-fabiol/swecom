# SWEcom Always — Site public + CMS multi-rôles

Application React + TypeScript + Vite. Firebase gère les contenus, offres, prospects, rôles et statistiques. Cloudinary héberge les médias (images et visuels).

## 1. Installation locale

```bash
npm install
cp .env.example .env.local
npm run dev
```

Renseignez les paramètres Firebase dans `.env.local`. Activez Email/Password dans Firebase Authentication.

## 2. Initialiser le premier Super Admin

1. Créez votre compte utilisateur dans Firebase Authentication.
2. Récupérez son UID dans la console Firebase.
3. Installez Firebase CLI et connectez-vous avec un compte ayant les droits IAM requis.
4. Configurez Application Default Credentials de façon sécurisée sur votre machine de développement ou votre environnement d'administration.
5. Depuis la racine du projet :

```bash
npm run set-admin -- VOTRE_FIREBASE_AUTH_UID
```

Le script attribue le custom claim `role: super_admin` et crée le document `adminUsers/{uid}`. Déconnectez-vous puis reconnectez-vous pour actualiser le jeton.

Ne placez jamais de clé privée Firebase Admin SDK dans le frontend, dans le dépôt Git ou dans `.env.local`.

## 3. Rôles et permissions

| Rôle | Accès |
|---|---|
| `super_admin` | Tous les modules, configuration Cloudinary et gestion des rôles |
| `admin` | Contenu, offres, prospects, médias, articles, témoignages, paramètres et audit |
| `editor` | Contenu du site, médias, articles et témoignages |
| `sales` | Tableau de bord et traitement des prospects |

Les rôles sont des Firebase custom claims. La Cloud Function `setAdminRole` est réservée au Super Admin. Un compte doit déjà exister dans Firebase Authentication avant de lui attribuer un rôle. Les règles Firestore appliquent également les rôles côté serveur : masquer un bouton dans l'interface n'est jamais considéré comme une mesure de sécurité.

## 4. Configuration Cloudinary

La configuration se fait dans **Administration → Médiathèque → Comptes Cloudinary**. Vous pouvez enregistrer plusieurs profils (par exemple production, test, autre compte Cloudinary).

Pour chaque profil, renseignez :
- **Cloud name** : depuis le tableau de bord Cloudinary.
- **Upload preset** : nom d'un preset unsigned créé dans Cloudinary.
- **Dossier** : par exemple `swecom/site`.

### Créer le preset unsigned

Dans Cloudinary : Settings → Upload → Upload presets → Add upload preset.

Recommandations :
- Signing mode : **Unsigned**.
- Limiter les formats aux images utiles (`jpg`, `jpeg`, `png`, `webp`, `avif`, éventuellement `gif`).
- Fixer une taille maximale (par exemple 8 Mo ou moins).
- Définir un dossier dédié si possible.
- Activer les transformations entrantes / modération uniquement selon vos besoins.

L'application utilise uniquement le Cloud Name et l'Upload Preset unsigned. **Ne saisissez jamais l'API Secret dans le navigateur.** Un preset unsigned est public par conception : protégez-le par des restrictions Cloudinary et surveillez son usage.

Les images téléversées sont stockées dans Cloudinary. Firestore conserve l'URL sécurisée, le public ID, le format, les dimensions, le poids et le profil d'origine. Pour intégrer une image dans le site, copiez son URL depuis la médiathèque et collez-la dans le champ URL de l'image correspondant (logo, bannière, article ou photo de témoignage).

La suppression depuis la médiathèque retire uniquement la référence Firestore; le fichier source reste sur Cloudinary. La suppression physique Cloudinary nécessite une fonction serveur signée avec API Secret, qui n'est volontairement pas exposée dans le navigateur.

## 5. Articles et témoignages

Administration → Articles : création, modification, slug, catégorie, résumé, contenu, URL de couverture, SEO, brouillon/publication et mise en avant.

Administration → Témoignages : nom affiché, fonction, avis, note, photo, validation/publication et mise en avant.

Les éléments non publiés restent invisibles pour les visiteurs. Les collections sont lues publiquement uniquement avec une requête filtrée sur `published == true`. Les index composites requis sont fournis dans `firestore.indexes.json`.

## 6. Journal d'activité

Les opérations d'administration importantes des nouveaux modules sont journalisées dans `adminAuditLogs` via une Cloud Function callable. L'historique inclut l'identité Firebase, l'action, l'élément concerné et quelques détails. L'accès à la consultation est réservé aux rôles Super Admin et Admin.

## 7. Firebase : déploiement

Les fonctions utilisent la région `europe-west1`.

```bash
firebase use VOTRE_FIREBASE_PROJECT_ID
firebase deploy --only firestore:rules,firestore:indexes,functions
```

La fonction de statistiques applique App Check. Configurez App Check sur l'application web avant d'activer l'enforcement. Les Cloud Functions nécessitent généralement le plan Firebase Blaze et un compte de facturation Google Cloud.

Déploiement du frontend :

```bash
npm run build
firebase deploy --only hosting
```

Vous pouvez également déployer `dist/` sur Vercel ou Netlify, en configurant les variables `VITE_FIREBASE_*`.

## 8. Variables d'environnement

Voir `.env.example`. Cloudinary ne requiert pas de variable d'environnement frontend : les profils sont gérés depuis l'administration et sauvegardés dans `appSettings/cloudinary`.

## 9. Vérifications avant production

- Tester chaque rôle avec un compte distinct.
- Vérifier que les comptes non autorisés ne peuvent pas lire/écrire les collections protégées.
- Configurer App Check et vérifier les fonctions callable.
- Vérifier les presets unsigned Cloudinary et leurs limites.
- Publier uniquement des témoignages réels avec accord des personnes concernées.
- Confirmer les tarifs, les débits, les zones de couverture et les frais d'installation SWEcom.
- Faire un build de production et tester sur téléphone.
