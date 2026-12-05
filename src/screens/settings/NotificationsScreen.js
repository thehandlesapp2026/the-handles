import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { listNotifications, markNotificationRead } from '../../services/accountService';
import { INK, INK_LINE, INK_MUTED } from '../../theme/brand';

const openRoute = (navigation, item) => {
  const route = item?.data?.route;
  const conversationId = item?.data?.conversationId;
  if (route === 'Subscription') navigation.navigate('Subscription');
  else if (route === 'FaceVerify') navigation.navigate('FaceVerify');
  else if ((route === 'Matches' || route === 'Chat') && conversationId) {
    navigation.getParent()?.navigate('Matches', {
      screen: 'Chat',
      params: { conversationId, threadId: conversationId },
    });
  } else if (route === 'Matches' || route === 'Chat') {
    navigation.getParent()?.navigate('Matches');
  } else if (route === 'Discover' || route === 'Likes') {
    navigation.getParent()?.navigate(route === 'Likes' ? 'Likes' : 'Discover');
  }
};

const NotificationsScreen = ({ navigation }) => {
  const [rows, setRows] = useState([]);

  const load = useCallback(async () => {
    try {
      setRows(await listNotifications());
    } catch (error) {
      setRows([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <InkScaffold title="Notifications" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        {rows.length === 0 ? (
          <AppText color={INK_MUTED}>No notifications yet.</AppText>
        ) : (
          rows.map((item) => (
            <Pressable
              key={item.id}
              style={styles.row}
              onPress={async () => {
                if (!item.read) {
                  await markNotificationRead(item.id).catch(() => {});
                  setRows((current) =>
                    current.map((row) => (row.id === item.id ? { ...row, read: true } : row)),
                  );
                }
                openRoute(navigation, item);
              }}
            >
              <AppText color={INK} style={{ fontWeight: item.read ? '500' : '700' }}>
                {item.title}
              </AppText>
              <AppText color={INK_MUTED} style={styles.body}>
                {item.body}
              </AppText>
            </Pressable>
          ))
        )}
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  list: { paddingBottom: 40 },
  row: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  body: { marginTop: 4, lineHeight: 20 },
});

export default NotificationsScreen;
