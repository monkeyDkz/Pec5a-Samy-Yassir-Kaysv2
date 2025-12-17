# GreenDrop — Curl examples to test backend endpoints

Prereq: obtain an `idToken` (Firebase Auth) for the user you want to act as.

1) Sign up (emulator or REST)

```bash
# Sign up (Auth REST - emulator example)
curl -s -X POST "http://localhost:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=any" \
  -H "Content-Type: application/json" \
  -d '{"email":"client@greendrop.com","password":"Test@123","returnSecureToken":true}'
```

2) Sign in and get idToken

```bash
curl -s -X POST "http://localhost:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=any" \
  -H "Content-Type: application/json" \
  -d '{"email":"client@greendrop.com","password":"Test@123","returnSecureToken":true}'

# Note the `idToken` value in response
```

3) Call callable `createOrder` (emulator functions URL)

```bash
PROJECT=demo-project
ID_TOKEN=<ID_TOKEN>
curl -X POST "http://localhost:5001/$PROJECT/us-central1/createOrder" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ID_TOKEN" \
  -d '{"data": { "items": [{"productId":"<prodId>", "qty":1, "price":1000}], "shopId":"demo-shop", "address": {"street":"Rue", "city":"Paris"}}}'
```

4) Call callable `claimOrder` as courier

```bash
# get courier idToken then:
curl -X POST "http://localhost:5001/$PROJECT/us-central1/claimOrder" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <COURIER_ID_TOKEN>" \
  -d '{"data": {"orderId":"<orderId>"}}'
```

5) Admin approve verification

```bash
curl -X POST "http://localhost:5001/$PROJECT/us-central1/reviewVerification" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_ID_TOKEN>" \
  -d '{"data": {"verificationId":"<verifId>", "approve": true, "notes":"OK"}}'
```

6) Simulate Stripe webhook (payment succeeded)

```bash
curl -X POST "http://localhost:5001/$PROJECT/us-central1/stripeWebhook" \
  -H "Content-Type: application/json" \
  -d '{"id":"evt_test_1","type":"payment_intent.succeeded","data":{"object":{"id":"pi_test_1","amount_received":1300,"currency":"eur","metadata":{"orderId":"<orderId>"}}}}'
```

Notes
- Replace `<ID_TOKEN>`, `<COURIER_ID_TOKEN>`, `<ADMIN_ID_TOKEN>`, `<orderId>`, `<prodId>`, `<verifId>` with real values from your project/emulator.
- For production you will call the deployed HTTPS function URLs (not the emulator localhost ones).
