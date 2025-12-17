# Security Guidelines

## Firestore Security Rules

This is a reference for implementing proper Firestore security rules in production. The admin app currently uses client-side writes for demo purposes, but production deployments MUST implement these rules.

### General Principles

1. **Default Deny**: Start with denying all access, then explicitly allow what's needed
2. **Admin Only**: Admin operations should only be accessible to verified admin users
3. **Read-Write Separation**: Separate read and write permissions
4. **Use Cloud Functions**: Move critical writes to Cloud Functions for validation and logging

### Admin User Validation

```javascript
function isAdmin() {
  return request.auth != null && 
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin" &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.status == "verified";
}
```

### Collection Rules

#### Users Collection

```javascript
match /users/{userId} {
  allow read: if isAdmin();
  allow write: if false; // Only via Cloud Functions
}
```

#### Verifications Collection

```javascript
match /verifications/{verificationId} {
  allow read: if isAdmin();
  allow update: if false; // Only via Cloud Functions for approve/reject
}
```

#### Orders Collection

```javascript
match /orders/{orderId} {
  allow read: if isAdmin();
  allow update: if false; // Only via Cloud Functions for status changes
}
```

#### Disputes Collection

```javascript
match /disputes/{disputeId} {
  allow read: if isAdmin();
  allow write: if false; // Only via Cloud Functions
}
```

#### Legal Zones Collection

```javascript
match /legalZones/{zoneId} {
  allow read: if isAdmin();
  allow write: if false; // Only via Cloud Functions
}
```

#### Audit Logs Collection

```javascript
match /auditLogs/{logId} {
  allow read: if isAdmin();
  allow write: if false; // Append-only via Cloud Functions
}
```

#### App Config Collection

```javascript
match /appConfigs/{configId} {
  allow read: if isAdmin();
  allow write: if false; // Only via Cloud Functions
}
```

## Storage Security Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Verification documents - admin only
    match /verifications/{userId}/{allPaths=**} {
      allow read: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin";
      allow write: if false; // Only via Cloud Functions
    }
    
    // Default deny
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

## Cloud Functions

Implement these critical functions:

### User Management

```typescript
// functions/src/users.ts
export const updateUserRole = functions.https.onCall(async (data, context) => {
  // Verify caller is admin
  if (!context.auth || !(await isAdmin(context.auth.uid))) {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }
  
  // Validate data
  const { userId, role } = data;
  
  // Update user
  await admin.firestore().collection('users').doc(userId).update({
    role,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
  
  // Log action
  await logAuditEvent({
    actorUid: context.auth.uid,
    action: 'user.role.update',
    target: { type: 'user', id: userId },
    metadata: { newRole: role }
  });
  
  return { success: true };
});
```

### Verification Approval

```typescript
export const approveVerification = functions.https.onCall(async (data, context) => {
  if (!context.auth || !(await isAdmin(context.auth.uid))) {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }
  
  const { verificationId, notes } = data;
  
  // Update verification
  await admin.firestore().collection('verifications').doc(verificationId).update({
    status: 'approved',
    reviewedBy: context.auth.uid,
    reviewedAt: admin.firestore.FieldValue.serverTimestamp(),
    notes
  });
  
  // Update user status
  const verification = await admin.firestore().collection('verifications').doc(verificationId).get();
  await admin.firestore().collection('users').doc(verification.data()!.uid).update({
    status: 'verified'
  });
  
  // Log action
  await logAuditEvent({
    actorUid: context.auth.uid,
    action: 'verification.approve',
    target: { type: 'verification', id: verificationId }
  });
  
  return { success: true };
});
```

## Environment Variables

### Required Variables

- `NEXT_PUBLIC_FIREBASE_API_KEY` - Firebase API key (public)
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` - Firebase auth domain
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` - Firebase project ID
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` - Storage bucket
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` - Messaging sender ID
- `NEXT_PUBLIC_FIREBASE_APP_ID` - Firebase app ID

### Production Checklist

- [ ] Implement Firestore security rules
- [ ] Implement Storage security rules
- [ ] Deploy Cloud Functions for sensitive operations
- [ ] Enable Firebase App Check
- [ ] Configure CORS for storage
- [ ] Set up audit logging
- [ ] Implement rate limiting
- [ ] Configure IP allowlisting (optional)
- [ ] Enable two-factor authentication for admins
- [ ] Set up monitoring and alerts
