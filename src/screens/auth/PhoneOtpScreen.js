import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppToast from '../../components/AppToast';
import OtpBoxes from '../../components/auth/OtpBoxes';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import { IconBack } from '../../components/icons/SvgIcon';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { sendPhoneOtp, verifyPhoneOtp } from '../../services/authService';
import { BrandFont } from '../../theme/fonts';

const INK = '#1C1C1C';
const TEAL = '#00ABBB';

const PhoneOtpScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const keyboardH = useKeyboardHeight();
  const phone = String(route?.params?.phone || '');
  const dialCode = route?.params?.dialCode || '+91';
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendIn, setResendIn] = useState(20);
  const [errorText, setErrorText] = useState('');
  const [errorTitle, setErrorTitle] = useState('Couldn’t verify');
  const [infoText, setInfoText] = useState('');
  const verifying = useRef(false);

  const clearError = useCallback(() => setErrorText(''), []);

  const verify = useCallback(
    async (nextCode) => {
      const digits = String(nextCode || '').replace(/\D/g, '');
      if (digits.length !== 4 || verifying.current) return;
      verifying.current = true;
      setLoading(true);
      setErrorText('');
      try {
        const result = await verifyPhoneOtp({ phone, dialCode, code: digits });
        navigation.replace('LoginSuccess', { result });
      } catch (error) {
        verifying.current = false;
        setErrorTitle('Couldn’t verify');
        setErrorText(
          error?.response?.data?.message ||
            error?.message ||
            'That code didn’t match. Try again.',
        );
      } finally {
        setLoading(false);
      }
    },
    [dialCode, navigation, phone],
  );

  useEffect(() => {
    if (code.length === 4) verify(code);
  }, [code, verify]);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const resend = async () => {
    if (loading || resending || resendIn > 0) return;
    setResending(true);
    setErrorText('');
    try {
      const data = await sendPhoneOtp({ phone, dialCode });
      setCode('');
      verifying.current = false;
      setResendIn(20);
      setInfoText(
        data?.devCode ? `Your login code is ${data.devCode}` : 'Check your messages.',
      );
    } catch (error) {
      const codeName = error?.response?.data?.data?.code;
      setErrorTitle('Couldn’t resend');
      setErrorText(
        codeName === 'OTP_COOLDOWN'
          ? 'Wait a few seconds, then try again.'
          : error?.response?.data?.message || 'Could not resend the code.',
      );
    } finally {
      setResending(false);
    }
  };

  const canSubmit = code.length === 4 && !loading;
  const bottomPad = Math.max(insets.bottom, 12) + 6;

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
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Enter the code</Text>
        <Text style={styles.sub}>
          {`We sent a 4-digit code to ${dialCode} ${phone}.`}
        </Text>
        <OtpBoxes
          value={code}
          onChange={(next) => {
            if (errorText) setErrorText('');
            setCode(next);
          }}
          length={4}
          editable={!loading}
        />
        <Pressable
          onPress={resend}
          hitSlop={10}
          disabled={resendIn > 0 || resending}
          style={styles.resend}
        >
          <Text style={[styles.resendText, resendIn > 0 && styles.resendWait]}>
            {resending
              ? 'Sending…'
              : resendIn > 0
                ? `Resend code in ${resendIn}s`
                : 'Resend code'}
          </Text>
        </Pressable>
      </ScrollView>

      <Pressable
        disabled={!canSubmit}
        onPress={() => verify(code)}
        style={({ pressed }) => [
          styles.cta,
          canSubmit ? styles.ctaFilled : styles.ctaOutline,
          { opacity: pressed && canSubmit ? 0.88 : 1 },
        ]}
      >
        <Text style={[styles.ctaText, canSubmit ? styles.ctaTextFilled : styles.ctaTextOutline]}>
          {loading ? 'Verifying…' : 'Confirm'}
        </Text>
      </Pressable>

      <AppToast
        visible={Boolean(errorText)}
        tone="error"
        title={errorTitle}
        message={errorText}
        onClose={clearError}
        keyboardOffset={keyboardH}
      />
      <AppToast
        visible={Boolean(infoText) && !errorText}
        tone="success"
        title="Code sent"
        message={infoText}
        onClose={() => setInfoText('')}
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
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 32,
  },
  resend: {
    alignSelf: 'center',
    marginTop: 22,
  },
  resendText: {
    color: TEAL,
    fontFamily: BrandFont.ui,
    fontSize: 16,
    fontWeight: '600',
  },
  resendWait: {
    color: '#A1A1A1',
  },
  cta: {
    height: 59,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  ctaFilled: { backgroundColor: INK },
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
  },
  ctaTextFilled: { color: '#FFFFFF' },
  ctaTextOutline: { color: INK },
});

export default PhoneOtpScreen;
