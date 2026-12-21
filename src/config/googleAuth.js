/**
 * Web OAuth client ID for Google Sign-In (Firebase project handles-50f24).
 * Required by GoogleSignin even on Android.
 */
export const GOOGLE_WEB_CLIENT_ID =
  '232174441020-r4hd6a3jnkc5vsbgpq2ia34779k1ivvk.apps.googleusercontent.com';

export const isGoogleSignInConfigured = () =>
  Boolean(String(GOOGLE_WEB_CLIENT_ID).includes('.apps.googleusercontent.com'));
