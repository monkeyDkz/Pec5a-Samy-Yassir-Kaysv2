# GreenDrop — Backend README

This document explains how to run and deploy the Firebase backend of GreenDrop (Firestore rules, Cloud Functions, Storage rules, indexes and seed scripts).

Quick steps (production)

1. Ensure you have a Firebase project and billing enabled (Blaze) for Functions, Cloud Build and Storage triggers.
2. Set environment variables for functions:

   - `STRIPE_SECRET`
   - `STRIPE_ENDPOINT_SECRET` (for webhook verification)

3. Build & deploy functions:

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions,firestore:rules,storage:rules,firestore:indexes
```

Running locally (using real Firebase project, no emulator):

- If you already have a live Firebase connection in your front-end, you can run functions locally if necessary but typically you deploy them.
- To seed real project data run the seed scripts with admin credentials (use Cloud Shell with ADC or run on a machine with gcloud configured):

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
node scripts/seed_more.ts
```

Emulator (optional)

```bash
firebase emulators:start --only auth,firestore,functions,storage
```

Curl examples & testing

- Use callable functions via HTTP endpoints exposed by Functions emulator or by deployed endpoints. To call callable from curl against emulator you must craft POST JSON `{ "data": {...} }` and include `Authorization: Bearer <ID_TOKEN>`.

Security notes

- Production must enforce Firestore `firestore.rules` and `storage.rules` (already in repo). Do NOT use Admin SDK from frontend — admin SDK bypasses rules.
- Critical operations (orders creation, refunds, status transitions) must run through Cloud Functions only.

CI/CD

- Add a GitHub Actions workflow to build and deploy `functions` and rules on merges to `main` (example workflow in `.github/workflows`).
