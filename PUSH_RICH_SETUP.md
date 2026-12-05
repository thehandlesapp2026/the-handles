# Rich push notifications (Handles)

## What changed

- Backend builds privacy-aware payloads via `richNotificationService`.
- Eligible paid members get sender profile photos in like / match / message pushes.
- Free / trial users get app-logo branding and generic copy (no identity leak).
- Android uses channel `handles_branded` with Notifee BigPicture + action buttons.
- APNs payloads set `mutable-content: 1` for a future Notification Service Extension.
- Category preferences: likes, matches, messages, recommendations, verification, subscription, messagePreview.

## Backend env

```
PUBLIC_API_URL=https://your-api-host
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY=...
```

`PUBLIC_API_URL` is required so relative `/uploads/...` photo paths become HTTPS URLs FCM/Notifee can fetch.

Fallback logo: `GET {PUBLIC_API_URL}/uploads/branding/app-logo.png`

## Android

Already configured:

- `POST_NOTIFICATIONS`
- Default channel `handles_branded`
- `ic_stat_handles` / `ic_notification_large`
- Notifee BigPicture when `imageUrl` is `https://...`
- Action buttons (View Likes, Send Message, Open Chat, etc.)

## iOS (manual Xcode steps still required)

1. Add `GoogleService-Info.plist` to the app target.
2. Enable Push Notifications + Background Modes → Remote notifications.
3. Add a **Notification Service Extension** target and use  
   `ios/NotificationService/NotificationService.swift`.
4. Set the extension’s App ID / provisioning with push capability.
5. Ensure APNs key is uploaded to Firebase Cloud Messaging.

Until the NSE is wired, iOS shows title/body (and may show FCM image on supported OS versions) but attachment download is best-effort.

## Preferences API

- `GET /api/v1/notifications/preferences`
- `PATCH /api/v1/notifications/preferences`

Mobile: Settings → **Notification settings**

## Entitlement rule

Photo reveal requires:

1. Recipient account active (not banned/paused)
2. Subscription `isEligible` (active/cancelled-but-not-expired)
3. Paid plan (`isPaidPlan`) — **trial does not unlock photos**

## Test matrix (manual)

1. Free user ← like → logo + “Upgrade to see who”
2. Paid user ← like → sender photo + name
3. Free / paid ← message (preview on/off)
4. New match both sides (dedupe keys prevent duplicates)
5. Subscription expires → next like uses free format
6. Category toggled off → no push
7. Tap action → correct screen (Likes / Chat / Subscription)
8. Cold start tap → pending navigation flush after login/nav ready

## Limitations

- Profile photos stored as local `file://` URIs cannot appear in pushes until uploaded to `/uploads`.
- iOS NSE is provided as source; Xcode target must be created manually.
- Inline iOS reply (UNTextInputNotificationAction) is not implemented; Reply opens chat.
- Recommendation pushes are builder-ready (`buildRecommendationNotification`) but not auto-broadcast on every signup (by design).
