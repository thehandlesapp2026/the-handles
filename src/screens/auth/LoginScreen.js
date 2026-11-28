import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import AppToast from '../../components/AppToast';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { IconBack, IconEye, IconEyeOff } from '../../components/icons/SvgIcon';
import { login } from '../../services/authService';

const INK = '#1C1C1C';
const TEAL = '#00ABBB';
const FIELD_LINE = '#C7C7C7';

const looksLikeEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
const looksLikePhone = (value) => /^\d{10}$/.test(String(value || '').replace(/\D/g, ''));

const LoginScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const [identifier, setIdentifier] = useState(
    String(route?.params?.email || route?.params?.phone || ''),
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const enter = useRef(new Animated.Value(0)).current;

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

  const submit = async () => {
    setLoading(true);
    setErrorText('');
    try {
      const result = await login({
        email: isEmail ? trimmedId : undefined,
        phone: isPhone ? digitsOnly : undefined,
        password,
      });
      navigation.replace('LoginSuccess', { result, email: isEmail ? trimmedId : undefined });
    } catch (error) {
      setErrorText(
        error?.response?.data?.message ||
          error?.message ||
          'Check your email or phone, password, or API connection.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <IconBack color={INK} size={24} />
        </Pressable>
        <View style={styles.lockup} pointerEvents="none">
          <HandlesLockup />
        </View>
        <View style={styles.back} />
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
          <AppText align="center" style={styles.title}>
            Welcome back
          </AppText>
          <AppText align="center" style={styles.sub}>
            Sign in to continue discovering people
          </AppText>

          <View style={styles.fieldShell}>
            <View style={styles.fieldBox}>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                keyboardType={isPhone ? 'phone-pad' : 'email-address'}
                placeholder="Email or phone"
                placeholderTextColor="rgba(95,95,95,0.3)"
                selectionColor={TEAL}
                style={styles.input}
              />
            </View>
            <View style={styles.fieldNotch} pointerEvents="none">
              <AppText style={styles.fieldLabel}>Email or phone</AppText>
            </View>
          </View>

          <View style={[styles.fieldShell, { marginTop: 18 }]}>
            <View style={styles.fieldBox}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="********"
                placeholderTextColor="rgba(95,95,95,0.3)"
                selectionColor={TEAL}
                style={[styles.input, styles.inputWithToggle]}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                hitSlop={12}
              >
                {showPassword ? (
                  <IconEyeOff color={INK} size={22} />
                ) : (
                  <IconEye color={INK} size={22} />
                )}
              </Pressable>
            </View>
            <View style={styles.fieldNotch} pointerEvents="none">
              <AppText style={styles.fieldLabel}>Password</AppText>
            </View>
          </View>

        </Animated.View>
      </KeyboardAvoidingView>

      <Pressable
        disabled={loading || !canSubmit}
        onPress={submit}
        style={({ pressed }) => [
          styles.cta,
          canSubmit && !loading ? styles.ctaFilled : styles.ctaOutline,
          { opacity: pressed && canSubmit ? 0.88 : 1 },
        ]}
      >
        <AppText
          align="center"
          style={[styles.ctaText, canSubmit && !loading ? styles.ctaTextFilled : styles.ctaTextOutline]}
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </AppText>
      </Pressable>
      <AppToast
        visible={Boolean(errorText)}
        tone="error"
        title="Sign in failed"
        message={errorText}
        onClose={() => setErrorText('')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  back: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  lockup: {
    flex: 1,
    alignItems: 'center',
  },
  body: { flex: 1, justifyContent: 'center' },
  title: {
    color: INK,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    marginBottom: 10,
  },
  sub: {
    color: '#5F5F5F',
    fontSize: 16,
    marginBottom: 36,
  },
  fieldShell: {
    marginTop: 4,
  },
  fieldBox: {
    borderWidth: 2,
    borderColor: FIELD_LINE,
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 16,
    minHeight: 72,
    justifyContent: 'center',
  },
  fieldNotch: {
    position: 'absolute',
    top: -10,
    left: 28,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
  },
  fieldLabel: {
    color: '#A1A1A1',
    fontSize: 16,
    fontWeight: '500',
  },
  input: {
    fontSize: 20,
    color: INK,
    letterSpacing: -1,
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
  cta: {
    height: 59,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaFilled: {
    backgroundColor: INK,
  },
  ctaOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: FIELD_LINE,
  },
  ctaText: {
    fontSize: 18,
    fontWeight: '600',
  },
  ctaTextFilled: {
    color: '#FFFFFF',
  },
  ctaTextOutline: {
    color: INK,
  },
  errorInline: {
    marginTop: 18,
    color: '#E4574C',
    fontSize: 13,
    lineHeight: 18,
  },
});

export default LoginScreen;