#!/usr/bin/env bash
# Script d'aide à exécuter dans Google Cloud Shell
# Usage: bash scripts/run_in_cloudshell.sh [--deploy]

set -euo pipefail
PROJECT=${1:-pec5a-f502c}
DEPLOY=false
if [[ "${2:-}" == "--deploy" ]] || [[ "${1:-}" == "--deploy" ]]; then
  DEPLOY=true
fi

echo "Using Firebase project: $PROJECT"

# Ensure gcloud & firebase available
if ! command -v gcloud >/dev/null 2>&1; then
  echo "gcloud not found — Cloud Shell should have it. Aborting." >&2
  exit 1
fi
if ! command -v firebase >/dev/null 2>&1; then
  echo "firebase CLI not found — install via 'curl -sL https://firebase.tools | bash'" >&2
  exit 1
fi

# Authenticate (interactive)
echo "If not already authenticated, please follow the browser prompt to login."
gcloud auth login --brief || true
# Application Default Credentials for Admin SDK
gcloud auth application-default login --brief || true

# Ensure repo present
REPO_DIR=$(pwd)
echo "Working directory: $REPO_DIR"

# Select firebase project
firebase use --add "$PROJECT" || firebase use "$PROJECT"

# Install & build functions
echo "Installing functions dependencies..."
cd functions
npm install

echo "Building functions (TypeScript)..."
npm run build
cd ..

# Run seed script using npx ts-node (uses ADC)
echo "Running seed script for project $PROJECT"
export FIREBASE_PROJECT=$PROJECT
npx ts-node scripts/seed_more.ts --project "$PROJECT"

# Optionally deploy rules+functions
if [ "$DEPLOY" = true ]; then
  echo "Deploying functions and rules to project $PROJECT"
  firebase deploy --project "$PROJECT" --only functions,firestore:rules,storage:rules,firestore:indexes
fi

echo "Done. Check the Firebase Console (Firestore, Auth, Storage, Functions) for seeded data and deployed functions."

# Print quick next-step curl examples
cat <<'EOF'

--- Examples de tests curl ---
# 1) Sign in user (obtenir idToken) — remplacez API_KEY, EMAIL, PASSWORD
curl -s -X POST "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"EMAIL","password":"PASSWORD","returnSecureToken":true}' | jq .

# 2) Appeler une fonction HTTP protégée (ex: createOrder)
curl -X POST "https://us-central1-${PROJECT}.cloudfunctions.net/createOrder" \
  -H "Authorization: Bearer <ID_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":"prod_demo","qty":1}],"address":{"lat":48.85,"lng":2.35},"paymentMethod":"card"}'

EOF
