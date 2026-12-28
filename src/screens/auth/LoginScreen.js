import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppToast from '../../components/AppToast';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { IconBack, IconEye, IconEyeOff } from '../../components/icons/SvgIcon';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import GoogleContinueButton from '../../components/auth/GoogleContinueButton';
import { login } from '../../services/authService';
import { BrandFont } from '../../theme/fonts';

const INK = '#1C1C1C';
const TEAL = '#00ABBB';
const FIELD_LINE = '#CECECE';
const PLACEHOLDER = 'rgba(95, 95, 95, 0.3)';

const looksLikeEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
const looksLikePhone = (value) => {
  const raw = String(value || '').trim();
  if (!/^\+?[\d\s()-]+$/.test(raw)) return false;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
};

const LoginScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const keyboardH = useKeyboardHeight();
  const [identifier, setIdentifier] = useState(
    String(route?.params?.email || route?.params?.phone || ''),
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [formFocused, setFormFocused] = useState(false);
  const enter = useRef(new Animated.Value(0)).current;
  const blurTimer = useRef(null);
  const hideGoogle = formFocused || keyboardH > 0;

  const trimmedId = identifier.trim();
  const digitsOnly = trimmedId.replace(/\D/g, '');
  const isEmail = looksLikeEmail(trimmedId);
  const isPhone = looksLikePhone(trimmedId);
  const canSubmit = (isEmail || isPhone) && password.length >= 4;

  useEffect(() => {
    if (route?.params?.email) setIdentifier(String(route.params.email));
    else if (route?.params?.phone) setIdentifier(String(route.params.phone));
  }, [route?.params?.email, route?.params?.phone]);

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter]);

  const clearError = useCallback(() => setErrorText(''), []);

  const onFormFocus = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    setFormFocused(true);
  };

  const onFormBlur = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = setTimeout(() => setFormFocused(false), 80);
  };

  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );

  const onIdentifierChange = (text) => {
    if (errorText) setErrorText('');
    setIdentifier(text);
  };

  const onPasswordChange = (text) => {
    if (errorText) setErrorText('');
    setPassword(text);
  };

  const submit = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    setErrorText('');
    try {
      const result = await login({
        email: isEmail ? trimmedId : undefined,
        phone: isPhone ? (trimmedId.startsWith('+') ? `+${digitsOnly}` : digitsOnly) : undefined,
        password,
      });
      navigation.replace('LoginSuccess', { result, email: isEmail ? trimmedId : undefined });
    } catch (error) {
      const network =
        !error?.response &&
        (error?.message === 'Network Error' || error?.code === 'ECONNABORTED');
      setErrorText(
        network
          ? 'Cannot reach the API. Check that the server is running and adb reverse is set.'
          : error?.response?.data?.message ||
              error?.message ||
              'Check your email or phone, password, or API connection.',
      );
    } finally {
      setLoading(false);
    }
  };

  const bottomPad = Math.max(insets.bottom, 12) + 6 + (keyboardH > 0 ? keyboardH - insets.bottom : 0);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: bottomPad }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
          <IconBack color="#424242" size={24} />
        </Pressable>
        <View style={styles.lockup} pointerEvents="none">
          <HandlesLockup size="signup" />
        </View>
        <View style={styles.back} />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: enter,
            transform: [
              {
                translateY: enter.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.sub}>Sign in to continue discovering people</Text>

          <View style={styles.fieldShell}>
            <View style={styles.fieldBox}>
              <TextInput
                value={identifier}
                onChangeText={onIdentifierChange}
                onFocus={onFormFocus}
                onBlur={onFormBlur}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="default"
                textContentType="username"
                autoComplete="username"
                placeholder="Email or mobile number"
                placeholderTextColor={PLACEHOLDER}
                selectionColor={TEAL}
                style={styles.input}
                returnKeyType="next"
              />
            </View>
            <View style={styles.fieldNotch} pointerEvents="none">
              <Text style={styles.fieldLabel}>Email or mobile number</Text>
            </View>
          </View>

          <View style={[styles.fieldShell, styles.fieldGap]}>
            <View style={[styles.fieldBox, styles.fieldBoxSecure]}>
              <TextInput
                value={password}
                onChangeText={onPasswordChange}
                onFocus={onFormFocus}
                onBlur={onFormBlur}
                secureTextEntry={!showPassword}
                placeholder="********"
                placeholderTextColor={PLACEHOLDER}
                selectionColor={TEAL}
                style={[styles.input, styles.inputWithToggle]}
                returnKeyType="done"
                onSubmitEditing={submit}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <IconEyeOff color="rgba(0,0,0,0.5)" size={22} />
                ) : (
                  <IconEye color="rgba(0,0,0,0.5)" size={22} />
                )}
              </Pressable>
            </View>
            <View style={styles.fieldNotch} pointerEvents="none">
              <Text style={styles.fieldLabel}>Password</Text>
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      <Pressable
        disabled={loading || !canSubmit}
        onPress={submit}
        style={({ pressed }) => [
          styles.cta,
          canSubmit && !loading ? styles.ctaFilled : styles.ctaOutline,
          { opacity: pressed && canSubmit ? 0.88 : 1 },
        ]}
      >
        <Text
          style={[
            styles.ctaText,
            canSubmit && !loading ? styles.ctaTextFilled : styles.ctaTextOutline,
          ]}
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </Text>
      </Pressable>

      {hideGoogle ? null : (
        <View style={styles.googleWrap}>
          <GoogleContinueButton
            navigation={navigation}
            disabled={loading}
            onError={setErrorText}
            inAuthStack
            showOr
            mode="login"
          />
        </View>
      )}

      <Pressable
        onPress={() => navigation.navigate('PhoneLogin')}
        hitSlop={10}
        style={styles.phoneLink}
      >
        <Text style={styles.phoneLinkText}>Login with phone number</Text>
      </Pressable>

      <AppToast
        visible={Boolean(errorText)}
        tone="error"
        title={
          String(errorText || '').toLowerCase().includes('sign up')
            ? 'Use sign up to continue'
            : 'Sign in failed'
        }
        message={errorText}
        onClose={clearError}
        keyboardOffset={keyboardH}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 32,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    marginTop: 8,
  },
  back: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  lockup: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 36,
    paddingBottom: 20,
  },
  title: {
    color: INK,
    fontFamily: BrandFont.uiBold,
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  sub: {
    color: '#5F5F5F',
    fontFamily: BrandFont.uiRegular,
    fontSize: 16,
    lineHeight: 19,
    fontWeight: '400',
    letterSpacing: -0.06 * 16,
    textAlign: 'center',
    marginBottom: 40,
  },
  fieldShell: {
    position: 'relative',
  },
  fieldGap: {
    marginTop: 19,
  },
  fieldBox: {
    borderWidth: 1.6,
    borderColor: FIELD_LINE,
    borderRadius: 20,
    paddingHorizontal: 22,
    minHeight: 72,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  fieldBoxSecure: {
    position: 'relative',
  },
  fieldNotch: {
    position: 'absolute',
    top: -10,
    left: 24,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
  },
  fieldLabel: {
    color: '#A1A1A1',
    fontFamily: BrandFont.label,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  input: {
    fontFamily: BrandFont.uiRegular,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '400',
    color: INK,
    letterSpacing: -0.06 * 20,
    paddingVertical: 0,
  },
  inputWithToggle: {
    paddingRight: 44,
  },
  eyeBtn: {
    position: 'absolute',
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  googleWrap: {
    marginTop: 12,
    marginBottom: 4,
  },
  phoneLink: {
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  phoneLinkText: {
    color: TEAL,
    fontFamily: BrandFont.ui,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  cta: {
    height: 59,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  ctaFilled: {
    backgroundColor: INK,
    borderWidth: 0,
  },
  ctaOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C7C7C7',
  },
  ctaText: {
    fontFamily: BrandFont.ui,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  ctaTextFilled: {
    color: '#FFFFFF',
  },
  ctaTextOutline: {
    color: INK,
  },
});

export default LoginScreen;
