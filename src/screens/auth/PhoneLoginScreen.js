import React, { useCallback, useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import CinematicStep from '../../components/onboarding/CinematicStep';
import AppToast from '../../components/AppToast';
import GoogleContinueButton from '../../components/auth/GoogleContinueButton';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { sendPhoneOtp } from '../../services/authService';
import { DEFAULT_COUNTRY, findCountryByDial } from '../../constants/countryDialCodes';

const isPhoneValid = (value, dialCode = '+91') => {
  const digits = String(value || '').replace(/\D/g, '');
  const dial = String(dialCode || '+91').replace(/\D/g, '') || '91';
  if (dial === '91') return /^\d{10}$/.test(digits);
  return digits.length >= 6 && digits.length <= 15;
};

const PhoneLoginScreen = ({ navigation, route }) => {
  const keyboardH = useKeyboardHeight();
  const [phone, setPhone] = useState('');
  const [dialCode, setDialCode] = useState(DEFAULT_COUNTRY.dial);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    const next = route.params?.selectedDialCode;
    if (!next) return;
    setDialCode(next);
    navigation.setParams({ selectedDialCode: undefined, selectedCountryCode: undefined });
  }, [navigation, route.params?.selectedDialCode]);

  const clearError = useCallback(() => setErrorText(''), []);

  const submit = async () => {
    if (!isPhoneValid(phone, dialCode) || loading) return;
    setLoading(true);
    setErrorText('');
    try {
      const digits = String(phone).replace(/\D/g, '');
      const data = await sendPhoneOtp({ phone: digits, dialCode });
      navigation.navigate('PhoneOtp', {
        phone: digits,
        dialCode,
        devCode: data?.devCode,
      });
    } catch (error) {
      setErrorText(
        error?.response?.data?.message ||
          error?.message ||
          'Could not send a code. Try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <CinematicStep
        title="Enter your mobile number"
        subtitle="Used for quick sign-in and account security."
        fieldLabel="Mobile Number"
        value={phone}
        onChangeText={(text) => {
          if (errorText) setErrorText('');
          const country = findCountryByDial(dialCode);
          const maxLen = country.code === 'IN' ? 10 : 15;
          setPhone(String(text || '').replace(/\D/g, '').slice(0, maxLen));
        }}
        placeholder="123456789"
        keyboardType="phone-pad"
        phoneMode
        dialCode={dialCode}
        onChangeDialCode={setDialCode}
        onOpenCountryPicker={() => {
          Keyboard.dismiss();
          navigation.navigate('CountryCode', {
            selectedDial: dialCode,
            returnTo: 'PhoneLogin',
          });
        }}
        canContinue={isPhoneValid(phone, dialCode)}
        loading={loading}
        continueLabel="Continue"
        onBack={() => navigation.goBack()}
        onContinue={submit}
        footer={
          <GoogleContinueButton
            navigation={navigation}
            disabled={loading}
            inAuthStack
            showOr
            mode="login"
            onError={setErrorText}
          />
        }
      />
      <AppToast
        visible={Boolean(errorText)}
        tone="error"
        title={
          String(errorText || '').toLowerCase().includes('sign up')
            ? 'Use sign up to continue'
            : 'Couldn’t send code'
        }
        message={errorText}
        onClose={clearError}
        keyboardOffset={keyboardH}
      />
    </View>
  );
};

export default PhoneLoginScreen;
