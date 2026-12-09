import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AppText from '../../components/AppText';
import { IconBack } from '../../components/icons/SvgIcon';
import { blockUser } from '../../services/profileService';
import { showAppAlert } from '../../components/AppAlertHost';

const ACTIONS = [
  { id: 'report', label: 'Report', tone: 'danger' },
  { id: 'block', label: 'Block', tone: 'danger' },
  { id: 'hide', label: 'Don’t show again', tone: 'default' },
];

const ProfileActionsScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = route?.params?.userId || route?.params?.profileUserId;

  const onAction = async (id) => {
    if (id === 'block') {
      if (!userId) {
        showAppAlert('Unavailable', 'This profile can’t be blocked right now.');
        return;
      }
      showAppAlert('Block this person?', 'They won’t appear in Discover and can’t message you.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockUser(userId);
              showAppAlert('Blocked', 'This person was blocked.');
              navigation.goBack();
            } catch (error) {
              showAppAlert('Could not block', error?.response?.data?.message || 'Try again');
            }
          },
        },
      ]);
      return;
    }
    if (id === 'report') {
      showAppAlert('Report submitted', 'Thanks — our safety team will review this profile.');
      navigation.goBack();
      return;
    }
    navigation.goBack();
  };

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
          onPress={() => onAction(action.id)}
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
