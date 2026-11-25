import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AppText from '../../components/AppText';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import { IconBack } from '../../components/icons/SvgIcon';

const STEPS = [
  { key: 'name', title: 'Your first name', field: 'name', placeholder: 'Alex' },
  { key: 'birthday', title: 'Your birthday', field: 'birthday', placeholder: 'YYYY-MM-DD' },
  { key: 'gender', title: 'How do you identify?', field: 'gender', placeholder: 'Woman / Man / Non-binary' },
  { key: 'intention', title: 'What are you looking for?', field: 'intention', placeholder: 'Life partner' },
  { key: 'photos', title: 'Add your best photos', field: 'photos', placeholder: 'Tap continue — upload in Phase 3' },
  { key: 'prompts', title: 'Answer a prompt', field: 'prompt', placeholder: 'Someone who…' },
];

const ProfileSetupScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const initial = route?.params?.step
    ? Math.max(0, STEPS.findIndex((step) => step.key === route.params.step))
    : 0;
  const [index, setIndex] = useState(initial === -1 ? 0 : initial);
  const [form, setForm] = useState({
    name: '',
    birthday: '',
    gender: '',
    intention: '',
    photos: '',
    prompt: '',
  });

  const step = STEPS[index];
  const progress = useMemo(() => ((index + 1) / STEPS.length) * 100, [index]);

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
      <View style={styles.top}>
        <Pressable
          onPress={() => {
            if (index === 0) navigation.goBack();
            else setIndex((value) => value - 1);
          }}
        >
          <IconBack color={theme.colors.textPrimary} />
        </Pressable>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {index + 1}/{STEPS.length}
        </AppText>
      </View>

      <View style={[styles.meter, { backgroundColor: theme.colors.surfaceMuted }]}>
        <View
          style={[
            styles.fill,
            { width: `${progress}%`, backgroundColor: theme.colors.primary },
          ]}
        />
      </View>

      <AppText variant="heading" style={styles.title}>
        {step.title}
      </AppText>
      <AppInput
        value={form[step.field]}
        onChangeText={(value) => setForm((prev) => ({ ...prev, [step.field]: value }))}
        placeholder={step.placeholder}
      />

      <View style={styles.footer}>
        <AppButton
          title={index === STEPS.length - 1 ? 'Finish' : 'Continue'}
          onPress={() => {
            if (index === STEPS.length - 1) {
              navigation.replace('MainTabs');
              return;
            }
            setIndex((value) => value + 1);
          }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meter: {
    height: 6,
    borderRadius: 999,
    marginTop: 16,
    overflow: 'hidden',
  },
  fill: { height: '100%' },
  title: { marginTop: 28, marginBottom: 18 },
  footer: { marginTop: 'auto' },
});

export default ProfileSetupScreen;
