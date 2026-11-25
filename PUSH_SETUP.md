# Push notifications (FCM)

## Backend

Add Firebase Admin credentials to `backend/.env`:

```
FIREBASE_PROJECT_ID=your-project
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@....iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Or set `FIREBASE_SERVICE_ACCOUNT_JSON` to the full service-account JSON string.

Without credentials the API still **stores device tokens** and logs dry-run pushes.

## Mobile — register your FCM token

When you have a device token from Firebase Messaging:

```js
import { registerPushToken } from './src/services/notificationService';

await registerPushToken('YOUR_FCM_DEVICE_TOKEN');
```

Endpoints:

- `POST /api/v1/notifications/device` `{ token, platform }`
- `POST /api/v1/notifications/test` `{ type: "welcome" | "tip" | "custom" }`

## Automatic pushes already wired

- Welcome on signup
- Profile tip a few seconds later
- New chat message to the recipient
- Handles bot replies in the welcome conversation
