import React, { useCallback, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { navigationRef } from '../../navigation/navigationRef';
import { ACCENT, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { fetchMe, logout } from '../../services/authService';
import {
  getSettings,
  listBlockedUsers,
  patchPauseProfile,
  patchPrivacySettings,
  unblockUser,
} from '../../services/profileService';
import {
  getHideAppPreviewPref,
  setHideAppPreviewPref,
} from '../../components/PrivacyOverlay';
import {
  getDiscoverHintsPref,
  setDiscoverHintsPref,
} from '../../services/discoverHints';
import { showAppAlert } from '../../components/AppAlertHost';

const Row = ({ title, subtitle, onPress, right, danger }) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress && !right}
    style={({ pressed }) => [styles.row, pressed && onPress && { opacity: 0.85 }]}
  >
    <View style={styles.rowCopy}>
      <AppText style={[styles.rowTitle, danger && { color: '#E4574C' }]}>{title}</AppText>
      {subtitle ? (
        <AppText color={INK_MUTED} style={styles.rowSub}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
    {right || (onPress ? <AppText style={styles.chevron}>›</AppText> : null)}
  </Pressable>
);

const Section = ({ title, children }) => (
  <View style={styles.section}>
    <AppText style={styles.sectionTitle}>{title}</AppText>
    <View style={styles.card}>{children}</View>
  </View>
);

const SettingsScreen = ({ navigation }) => {
  const [settings, setSettings] = useState(null);
  const [hidePreview, setHidePreview] = useState(true);
  const [discoverHints, setDiscoverHints] = useState(true);
  const [blocked, setBlocked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  const load = useCallback(async () => {
    try {
      const [bundle, preview, hints, blockedRows, me] = await Promise.all([
        getSettings().catch(() => null),
        getHideAppPreviewPref(),
        getDiscoverHintsPref(),
        listBlockedUsers().catch(() => []),
        fetchMe().catch(() => null),
      ]);
      setSettings(bundle);
      setHidePreview(preview);
      setDiscoverHints(hints);
      setBlocked(blockedRows);
      setEmailVerified(Boolean(me?.user?.emailVerified));
      setUserEmail(String(me?.user?.email || '').trim());
    } catch {
      /* keep prior */
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const privacy = settings?.privacySettings || {};
  const membership = settings?.membership || {};
  const account = settings?.account || {};

  const togglePrivacy = async (key, value) => {
    setBusy(true);
    try {
      const data = await patchPrivacySettings({ [key]: value });
      setSettings((prev) => ({
        ...prev,
        privacySettings: data?.privacySettings || { ...privacy, [key]: value },
      }));
    } catch (error) {
      showAppAlert('Could not save', error?.response?.data?.message || 'Try again');
    } finally {
      setBusy(false);
    }
  };

  const toggleDiscoverHints = async (value) => {
    setDiscoverHints(value);
    await setDiscoverHintsPref(value);
  };

  const toggleHidePreview = async (value) => {
    setHidePreview(value);
    await setHideAppPreviewPref(value);
    await togglePrivacy('hideAppPreview', value).catch(() => {});
  };

  const confirmPause = () => {
    const paused = Boolean(account.paused);
    showAppAlert(
      paused ? 'Resume profile?' : 'Pause profile?',
      paused
        ? 'You’ll appear in Discover again. Existing matches and chats stay as they are.'
        : 'Your profile will stop appearing to new people in Discover. Matches, chats and Elite stay intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: paused ? 'Resume' : 'Pause',
          onPress: async () => {
            try {
              const data = await patchPauseProfile(!paused);
              setSettings((prev) => ({ ...prev, account: data?.account || prev?.account }));
            } catch (error) {
              showAppAlert('Could not update', error?.response?.data?.message || 'Try again');
            }
          },
        },
      ],
    );
  };

  const confirmDelete = () => {
    navigation.navigate('DeleteAccount');
  };

  return (
    <InkScaffold title="Settings" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Section title="Account">
          <Row
            title="Phone / email"
            subtitle={[account.phone, account.email].filter(Boolean).join(' · ') || 'Not set'}
          />
          <Row
            title={emailVerified ? 'Email verified' : 'Verify your email'}
            subtitle={
              emailVerified
                ? userEmail || account.email || 'Confirmed'
                : 'Required to like profiles and unlock Matches'
            }
            onPress={
              emailVerified
                ? undefined
                : () =>
                    navigation.navigate('VerifyRequired', {
                      email: userEmail || account.email || undefined,
                    })
            }
          />
          <Row
            title="Elite"
            subtitle={
              membership.planName
                ? `${membership.planName}${membership.expiresAt ? ` · until ${new Date(membership.expiresAt).toDateString()}` : ''}`
                : 'Free'
            }
            onPress={() => navigation.navigate('Subscription')}
          />
          <Row
            title="Face verification"
            subtitle="Verify your profile photo"
            onPress={() => navigation.navigate('FaceVerify')}
          />
          <Row
            title="Log out"
            danger
            onPress={async () => {
              await logout();
              if (navigationRef.isReady()) {
                navigationRef.reset({ index: 0, routes: [{ name: 'Splash' }] });
              }
            }}
          />
        </Section>

        <Section title="Discovery preferences">
          <Row
            title="Gesture tutorial"
            subtitle="Show swipe and tap tips when you open Discover. Turn this off if you do not want to see them."
            right={
              <Switch
                value={discoverHints}
                onValueChange={toggleDiscoverHints}
                trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
                thumbColor={discoverHints ? ACCENT : '#f4f4f4'}
              />
            }
          />
          <Row
            title="Filters"
            subtitle="Age, distance, gender, intentions"
            onPress={() => navigation.navigate('Filters')}
          />
          <Row
            title={account.paused ? 'Resume profile' : 'Pause profile'}
            subtitle={
              account.paused
                ? 'You’re hidden from Discover'
                : 'Stop appearing to new people without losing matches'
            }
            onPress={confirmPause}
          />
        </Section>

        <Section title="Privacy">
          <Row
            title="Hide app preview"
            subtitle="White screen when switching apps"
            right={
              <Switch
                value={hidePreview}
                onValueChange={toggleHidePreview}
                disabled={busy}
                trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
                thumbColor={hidePreview ? ACCENT : '#f4f4f4'}
              />
            }
          />
          <Row
            title="Show last active"
            subtitle="Let matches see when you were online"
            right={
              <Switch
                value={privacy.showLastActive !== false}
                onValueChange={(value) => togglePrivacy('showLastActive', value)}
                disabled={busy}
                trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
                thumbColor={privacy.showLastActive !== false ? ACCENT : '#f4f4f4'}
              />
            }
          />
          <Row
            title="Profile sharing"
            subtitle="Allow others to open your share link"
            right={
              <Switch
                value={privacy.shareProfileEnabled !== false}
                onValueChange={(value) => togglePrivacy('shareProfileEnabled', value)}
                disabled={busy}
                trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
                thumbColor={privacy.shareProfileEnabled !== false ? ACCENT : '#f4f4f4'}
              />
            }
          />
          <Row
            title="Screenshot protection"
            subtitle={
              Platform.OS === 'android'
                ? 'Stronger FLAG_SECURE option (experimental)'
                : 'Limited on iOS — app preview still hides content'
            }
            right={
              <Switch
                value={Boolean(privacy.screenshotProtection)}
                onValueChange={(value) => togglePrivacy('screenshotProtection', value)}
                disabled={busy}
                trackColor={{ false: INK_LINE, true: 'rgba(0,171,187,0.45)' }}
                thumbColor={privacy.screenshotProtection ? ACCENT : '#f4f4f4'}
              />
            }
          />
        </Section>

        <Section title="Notifications">
          <Row
            title="Notification settings"
            subtitle="Likes, matches, messages, previews"
            onPress={() => navigation.navigate('NotificationPrefs')}
          />
          <Row
            title="Notification inbox"
            onPress={() => navigation.navigate('Notifications')}
          />
          <Row
            title="Device notification settings"
            onPress={() => Linking.openSettings().catch(() => {})}
          />
        </Section>

        <Section title="Elite & purchases">
          <Row
            title="Manage Elite"
            subtitle="Plus, Premium, Ultra"
            onPress={() => navigation.navigate('Subscription')}
          />
          <Row
            title="Restore purchases"
            subtitle="Refresh Elite from this account"
            onPress={() => navigation.navigate('Subscription')}
          />
        </Section>

        <Section title="Safety & support">
          <Row
            title="Blocked accounts"
            subtitle={
              blocked.length
                ? `${blocked.length} blocked`
                : 'No blocked accounts'
            }
            onPress={() => {
              if (!blocked.length) {
                showAppAlert('Blocked accounts', 'You haven’t blocked anyone yet.');
                return;
              }
              showAppAlert(
                'Blocked accounts',
                blocked.map((row) => row.name).join('\n'),
                [
                  ...blocked.slice(0, 3).map((row) => ({
                    text: `Unblock ${row.name}`,
                    onPress: async () => {
                      await unblockUser(row.userId);
                      load();
                    },
                  })),
                  { text: 'Close', style: 'cancel' },
                ],
              );
            }}
          />
          <Row
            title="Community guidelines"
            onPress={() =>
              Linking.openURL('https://handles.app/guidelines').catch(() =>
                showAppAlert('Coming soon', 'Guidelines will open here.'),
              )
            }
          />
          <Row
            title="Privacy policy"
            subtitle="How Handles collects, uses, and protects your data"
            onPress={() => navigation.navigate('LegalDocument', { doc: 'privacy' })}
          />
          <Row
            title="Terms & conditions"
            subtitle="The rules for using Handles"
            onPress={() => navigation.navigate('LegalDocument', { doc: 'terms' })}
          />
          <Row
            title="Contact support"
            subtitle="support@handlesapp.in"
            onPress={() =>
              Linking.openURL('mailto:support@handlesapp.in').catch(() => {})
            }
          />
        </Section>

        <Section title="Data & account">
          <Row
            title="Delete account"
            subtitle="Permanently close this Handles account"
            danger
            onPress={confirmDelete}
          />
        </Section>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  section: { marginBottom: 22 },
  sectionTitle: {
    fontSize: 12,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: INK_MUTED,
    fontWeight: '700',
    marginBottom: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  rowCopy: { flex: 1 },
  rowTitle: { color: INK, fontSize: 15, fontWeight: '600' },
  rowSub: { marginTop: 3, fontSize: 12, lineHeight: 17 },
  chevron: { color: INK_MUTED, fontSize: 22, lineHeight: 22 },
});

export default SettingsScreen;
