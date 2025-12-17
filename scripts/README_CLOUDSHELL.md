# Instructions pour Cloud Shell

But : peupler et/ou déployer le backend (Functions + règles) sur le projet Firebase `pec5a-f502c` depuis Google Cloud Shell.

Pré-requis
- Un compte Google avec accès au projet `pec5a-f502c` (Owner ou Editor).
- Firebase CLI installé (Cloud Shell l'a généralement) et `gcloud` configurés.

Étapes rapides (manuelles)
1. Ouvrir Cloud Shell dans le navigateur (https://console.cloud.google.com/cloudshell)
2. Cloner le repo si nécessaire :
   git clone <votre-repo-url>
   cd greendrop
3. Authentification :
   gcloud auth login
   gcloud auth application-default login
4. Sélectionner le projet Firebase :
   firebase use --add pec5a-f502c
5. Installer et builder les fonctions :
   cd functions && npm install && npm run build && cd ..
6. Lancer le seed :
   export FIREBASE_PROJECT=pec5a-f502c
   npx ts-node scripts/seed_more.ts --project $FIREBASE_PROJECT

Déployer (optionnel)
- Pour déployer fonctions + règles :
  firebase deploy --project pec5a-f502c --only functions,firestore:rules,storage:rules,firestore:indexes

Notes de sécurité
- Ne mettez jamais vos clés Stripe en clair dans le repo.
- Pour configurer des secrets pour les fonctions :
  firebase functions:config:set stripe.secret="sk_..." stripe.webhook_secret="whsec_..."
  puis : firebase deploy --only functions

Tests rapides
- Obtenir un `idToken` via REST (remplacez `API_KEY`) :
  curl -s -X POST "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"email":"EMAIL","password":"PASSWORD","returnSecureToken":true}' | jq .

- Appeler une fonction HTTP protégée :
  curl -X POST "https://us-central1-pec5a-f502c.cloudfunctions.net/createOrder" \
    -H "Authorization: Bearer <ID_TOKEN>" \
    -H "Content-Type: application/json" \
    -d '{"items":[{"productId":"prod_demo","qty":1}],"address":{"lat":48.85,"lng":2.35},"paymentMethod":"card"}'

Questions fréquentes
- Mon compte n'a pas les permissions : demandez au propriétaire du projet les rôles nécessaires.
- Erreur "Missing environment variable" : vérifier `functions/src` pour les clés attendues et configurer via `firebase functions:config:set`.
