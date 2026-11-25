import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AppText from '../../components/AppText';
import { IconBack } from '../../components/icons/SvgIcon';

const ACTIONS = [
  { id: 'report', label: 'Report', tone: 'danger' },
  { id: 'block', label: 'Block', tone: 'danger' },
  { id: 'share', label: 'Share profile', tone: 'default' },
  { id: 'hide', label: 'Don’t show again', tone: 'default' },
];

const ProfileActionsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top + 10,
          paddingBottom: insets.bottom + 20,
        },
      ]}
    >
      <Pressable onPress={() => navigation.goBack()} style={styles.back}>
        <IconBack color={theme.colors.textPrimary} />
      </Pressable>
      <AppText variant="heading" style={styles.title}>
        Profile options
      </AppText>
      {ACTIONS.map((action) => (
        <Pressable
          key={action.id}
          style={[styles.item, { borderColor: theme.colors.border }]}
          onPress={() => navigation.goBack()}
        >
          <AppText
            color={
              action.tone === 'danger' ? theme.colors.danger : theme.colors.textPrimary
            }
          >
            {action.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20 },
  back: { marginBottom: 16 },
  title: { marginBottom: 18 },
  item: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
});

export default ProfileActionsScreen;
