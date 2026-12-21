import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BrandFont } from '../../theme/fonts';
import { isGoogleSignInConfigured } from '../../config/googleAuth';
import { loginWithGoogle } from '../../services/authService';
import { showAppAlert } from '../AppAlertHost';

const GoogleMark = () => (
  <Svg width={18} height={18} viewBox="0 0 48 48">
    <Path
      fill="#FFC107"
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z"
    />
    <Path
      fill="#FF3D00"
      d="M6.3 14.7l6.6 4.8C14.7 16 18.1 13.2 24 13.2c3.1 0 5.8 1.1 8 3l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <Path
      fill="#4CAF50"
      d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.3 44 24 44z"
    />
    <Path
      fill="#1976D2"
      d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.1-3.5 5.5-6.4 6.5l6.3 5.3C38.2 37.3 44 32 44 24c0-1.3-.1-2.6-.4-3.5z"
    />
  </Svg>
);

const GoogleContinueButton = ({
  navigation,
  disabled = false,
  onError,
  inAuthStack = false,
  mode = 'login',
  showOr = false,
  label,
}) => {
  const [busy, setBusy] = useState(false);
  const ready = isGoogleSignInConfigured();
  const isSignup = mode === 'signup';
  const title = label || (isSignup ? 'Sign up with Google' : 'Sign in with Google');

  const onPress = async () => {
    if (busy || disabled) return;
    if (!ready) {
      const message =
        'Google sign-in is not configured. Add the Web client ID from Firebase project handles-50f24 in src/config/googleAuth.js.';
      if (onError) onError(message);
      else showAppAlert('Google sign-in', message);
      return;
    }
    setBusy(true);
    try {
      const result = await loginWithGoogle({ mode: isSignup ? 'signup' : 'login' });
      const params = { result, email: result?.user?.email || '' };
      if (inAuthStack) navigation.navigate('LoginSuccess', params);
      else navigation.navigate('Auth', { screen: 'LoginSuccess', params });
    } catch (error) {
      const cancelled =
        String(error?.code || '').includes('CANCEL') ||
        String(error?.message || '').toLowerCase().includes('cancel');
      if (cancelled) return;
      const code = error?.response?.data?.data?.code;
      const message =
        error?.response?.data?.message || error?.message || 'Google sign-in failed';
      if (code === 'GOOGLE_ACCOUNT_NOT_FOUND') {
        if (onError) onError(message);
        else showAppAlert('Use sign up to continue', message);
        return;
      }
      if (onError) onError(message);
      else showAppAlert('Google sign-in failed', message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      {showOr ? (
        <View style={styles.orRow}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>or</Text>
          <View style={styles.orLine} />
        </View>
      ) : null}
      <Pressable
        onPress={onPress}
        disabled={busy || disabled}
        style={({ pressed }) => [styles.btn, { opacity: pressed || busy ? 0.85 : 1 }]}
      >
        <View style={styles.mark}>
          <GoogleMark />
        </View>
        {busy ? (
          <ActivityIndicator color="#1C1C1C" />
        ) : (
          <Text style={styles.label}>{title}</Text>
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    marginBottom: 12,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#D0D0D0',
  },
  orText: {
    color: '#8A8A8A',
    fontFamily: BrandFont.uiRegular,
    fontSize: 14,
    lineHeight: 18,
    textTransform: 'lowercase',
  },
  btn: {
    minHeight: 52,
    borderRadius: 55,
    borderWidth: 1.4,
    borderColor: '#DADCE0',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
  },
  mark: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: '#1C1C1C',
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    fontSize: 16,
  },
});

export default GoogleContinueButton;
