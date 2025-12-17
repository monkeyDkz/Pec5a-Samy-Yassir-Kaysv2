# GreenDrop Admin Back Office

Production-ready Admin Back Office web app for the GreenDrop platform, built with Next.js 14+ App Router, TypeScript, Tailwind CSS, and Firebase.

## Features

- **Authentication**: Email/password and Google sign-in with role-based access control
- **User Management**: View, search, and manage user accounts with role and status updates
- **Verification System**: Review and approve identity and license verifications
- **Order Management**: Track orders with timeline visualization and admin status overrides
- **Dispute Resolution**: Handle customer disputes with refund processing
- **Legal Zones**: Configure geographic restrictions and category allowances
- **Metrics Dashboard**: View platform analytics and performance metrics
- **Moderation Queue**: Review and moderate reported content
- **Audit Logs**: Comprehensive append-only log of all admin actions
- **Promotions**: Create and manage discount codes
- **Job Queue**: Monitor background job processing
- **App Configuration**: Feature flags and system settings

## Stack

- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **Backend**: Firebase (Auth, Firestore, Storage)
- **Forms**: react-hook-form + zod validation
- **State**: SWR for data fetching and caching

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Firebase configuration:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### 3. Firebase Setup

#### Enable Authentication

1. Go to Firebase Console > Authentication > Sign-in method
2. Enable Email/Password provider
3. (Optional) Enable Google provider if needed

#### Create Firestore Database

1. Go to Firebase Console > Firestore Database
2. Create database in production mode
3. Apply security rules (see `docs/security.md`)

#### Create Admin User

1. Create a user via Firebase Console Authentication
2. Add a document in `users/{uid}` with:
   ```json
   {
     "uid": "user-uid-here",
     "email": "admin@example.com",
     "role": "admin",
     "status": "verified",
     "createdAt": "2024-01-01T00:00:00Z",
     "updatedAt": "2024-01-01T00:00:00Z"
   }
   ```

#### Firestore Indexes

Some queries require composite indexes. Firebase will prompt you to create them when needed, or you can deploy `firestore.indexes.json`.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Routes

- `/login` - Admin authentication
- `/admin` - Dashboard overview
- `/admin/users` - User management
- `/admin/verifications` - Verification reviews
- `/admin/orders` - Order tracking
- `/admin/orders/[id]` - Order details
- `/admin/disputes` - Dispute resolution
- `/admin/legal-zones` - Geographic restrictions
- `/admin/metrics` - Analytics dashboard
- `/admin/moderation` - Content moderation
- `/admin/audit-logs` - System logs
- `/admin/promotions` - Discount codes
- `/admin/jobs` - Background jobs
- `/admin/config` - App configuration

## Security Notes

**IMPORTANT**: This implementation uses client-side Firebase writes for demo purposes only.

### For Production

1. **Implement Firestore Security Rules**: Restrict all admin operations to verified admin users
2. **Use Cloud Functions**: Move sensitive writes (user role changes, verification approvals, etc.) to Cloud Functions
3. **Private Storage Paths**: Store verification documents in private paths with proper access control
4. **Environment Validation**: Validate all environment variables on startup
5. **Rate Limiting**: Implement rate limiting for admin actions
6. **IP Allowlisting**: Consider allowlisting admin IPs for additional security

### Example Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin" &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.status == "verified";
    }
    
    match /users/{userId} {
      allow read: if isAdmin();
      allow write: if false; // Use Cloud Functions
    }
    
    match /verifications/{verificationId} {
      allow read: if isAdmin();
      allow write: if false; // Use Cloud Functions
    }
    
    // ... similar rules for other collections
  }
}
```

## Development

### Project Structure

```
├── app/                    # Next.js app routes
│   ├── admin/             # Admin pages
│   └── login/             # Login page
├── src/
│   ├── components/        # Reusable UI components
│   ├── lib/
│   │   ├── firebase/      # Firebase client integration
│   │   └── repositories/  # Data access layer
│   ├── providers/         # React context providers
│   └── types/             # TypeScript type definitions
└── docs/                  # Additional documentation
```

### Adding New Features

1. Define types in `src/types/index.ts`
2. Create repository in `src/lib/repositories/`
3. Build UI in `app/admin/[feature]/`
4. Add route to sidebar in `src/components/admin-app-shell.tsx`

## License

MIT
