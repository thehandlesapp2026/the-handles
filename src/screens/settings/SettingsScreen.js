import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { INK, INK_MUTED, LINE } from '../../theme/brand';
import { logout } from '../../services/authService';

const SECTIONS = [
  {
    title: 'Account',
    items: ['Edit phone / email', 'Subscription', 'Face verification', 'Restore purchases'],
  },
  {
    title: 'Privacy & safety',
    items: ['Privacy settings', 'Blocked users', 'Pause account', 'Delete account'],
  },
  {
    title: 'Preferences',
    items: ['Notifications', 'Help & support', 'Terms', 'Privacy policy'],
  },
];

const SettingsScreen = ({ navigation }) => (
  <InkScaffold title="Settings" onBack={() => navigation.goBack()}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="label" color={INK_MUTED}>
            {section.title}
          </AppText>
          {section.items.map((item) => (
            <Pressable
              key={item}
              style={styles.item}
              onPress={() => {
                if (item === 'Subscription') navigation.navigate('Subscription');
                if (item === 'Face verification') navigation.navigate('FaceVerify');
                if (item === 'Notifications') navigation.navigate('Notifications');
              }}
            >
              <AppText color={INK}>{item}</AppText>
            </Pressable>
          ))}
        </View>
      ))}

      <Pressable
        style={styles.logout}
        onPress={async () => {
          await logout();
          navigation.getParent()?.getParent()?.reset({
            index: 0,
            routes: [{ name: 'Welcome' }],
          });
        }}
      >
        <AppText align="center" color="#F07178">
          Log out
        </AppText>
      </Pressable>
    </ScrollView>
  </InkScaffold>
);

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  section: { marginBottom: 28 },
  item: {
    marginTop: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
  },
  logout: {
    marginTop: 12,
    paddingVertical: 16,
  },
});

export default SettingsScreen;
