import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AppText from '../../components/AppText';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import { IconBack } from '../../components/icons/SvgIcon';

const PhoneVerifyScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 20,
        },
      ]}
    >
      <Pressable onPress={() => navigation.goBack()}>
        <IconBack color={theme.colors.textPrimary} />
      </Pressable>
      <AppText variant="heading" style={styles.title}>
        {sent ? 'Enter the code' : 'What’s your number?'}
      </AppText>
      <AppText color={theme.colors.textSecondary} style={styles.sub}>
        {sent
          ? 'We sent a 6-digit code. Demo: any 6 digits works.'
          : 'We’ll text a verification code. Standard rates may apply.'}
      </AppText>
      {!sent ? (
        <AppInput
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
        />
      ) : (
        <AppInput
          label="OTP"
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
        />
      )}
      <AppButton
        title={sent ? 'Verify' : 'Send code'}
        style={styles.cta}
        onPress={() => {
          if (!sent) {
            setSent(true);
            return;
          }
          navigation.navigate('ProfileSetup');
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  title: { marginTop: 18, marginBottom: 8 },
  sub: { marginBottom: 24 },
  cta: { marginTop: 20 },
});

export default PhoneVerifyScreen;
