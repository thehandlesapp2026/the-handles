import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../../services/accountService';
import { ACCENT, INK, INK_LINE, INK_MUTED } from '../../theme/brand';

const ROWS = [
  { key: 'push', label: 'Push notifications', hint: 'System tray alerts' },
  { key: 'inApp', label: 'In-app alerts', hint: 'Realtime banners while using Handles' },
  { key: 'likes', label: 'New likes', hint: 'When someone likes your profile' },
  { key: 'matches', label: 'New matches', hint: 'When you match with someone' },
  { key: 'messages', label: 'New messages', hint: 'Chat messages from matches' },
  {
    key: 'messagePreview',
    label: 'Message preview',
    hint: 'Show message text in notifications',
  },
  { key: 'recommendations', label: 'New recommendations', hint: 'Suggested profiles nearby' },
  { key: 'verification', label: 'Profile verification', hint: 'Face / profile status updates' },
  {
    key: 'subscription',
    label: 'Membership & payments',
    hint: 'Renewals, expiry reminders, boosts',
  },
];

const NotificationPrefsScreen = ({ navigation }) => {
  const [prefs, setPrefs] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getNotificationPreferences();
      setPrefs(data?.notificationPrefs || {});
    } catch {
      setPrefs({});
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggle = async (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setSaving(true);
    setMessage('');
    try {
      const data = await updateNotificationPreferences({ [key]: value });
      setPrefs(data?.notificationPrefs || next);
      setMessage('Saved');
    } catch (error) {
      setMessage(error?.response?.data?.message || 'Could not save');
      setPrefs(prefs);
    } finally {
      setSaving(false);
    }
  };

  return (
    <InkScaffold title="Notification settings" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText color={INK_MUTED} style={styles.intro}>
          Control which Handles alerts you receive. OS permission must also stay enabled.
        </AppText>
        {ROWS.map((row) => (
          <View key={row.key} style={styles.row}>
            <View style={styles.copy}>
              <AppText style={styles.label}>{row.label}</AppText>
              <AppText color={INK_MUTED} style={styles.hint}>
                {row.hint}
              </AppText>
            </View>
            <Switch
              value={prefs[row.key] !== false}
              onValueChange={(value) => toggle(row.key, value)}
              disabled={saving}
              trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
              thumbColor={prefs[row.key] !== false ? ACCENT : '#f4f4f4'}
            />
          </View>
        ))}
        {message ? (
          <AppText color={INK_MUTED} style={styles.message}>
            {message}
          </AppText>
        ) : null}
        <Pressable style={styles.link} onPress={() => navigation.navigate('Notifications')}>
          <AppText style={styles.linkText}>View notification inbox</AppText>
        </Pressable>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  intro: { marginBottom: 18, lineHeight: 20, fontSize: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  copy: { flex: 1 },
  label: { color: INK, fontSize: 15, fontWeight: '600' },
  hint: { marginTop: 4, fontSize: 12, lineHeight: 17 },
  message: { marginTop: 16, fontSize: 13 },
  link: { marginTop: 22, paddingVertical: 10 },
  linkText: { color: ACCENT, fontWeight: '600' },
});

export default NotificationPrefsScreen;
