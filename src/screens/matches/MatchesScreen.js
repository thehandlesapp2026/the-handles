import React, { useCallback, useState } from 'react';
import {
  AppState,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import { EmptyStateCard } from '../../components/EmptyStateArt';
import {
  listConversations,
  notifyUnreadChatCount,
  unreadFromConversations,
} from '../../services/chatService';
import { connectSocket } from '../../services/socketService';
import { SvgXml } from 'react-native-svg';
import { HANDLES_H } from '../../assets/figma/svgs';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, INK, INK_LINE, INK_MUTED } from '../../theme/brand';

const MatchesScreen = ({ navigation }) => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      await connectSocket().catch(() => null);
      let rows = [];
      try {
        rows = await listConversations();
      } catch {
        rows = [];
      }
      const apiRows = Array.isArray(rows) ? rows : [];
      const seen = new Set();
      const unique = apiRows.filter((t) => {
        const id = String(t.id || '');
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      });
      setConversations(unique);
      notifyUnreadChatCount(unreadFromConversations(unique));
    } catch (error) {
      setConversations([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const tick = setInterval(() => {
        if (!AppState.currentState || AppState.currentState === 'active') load();
      }, 2000);
      return () => clearInterval(tick);
    }, [load]),
  );

  return (
    <InkScaffold title="Chats">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={ACCENT}
          />
        }
      >
        <AppText style={styles.headline}>Conversations</AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Chat with your matches. New messages appear in the thread as they arrive.
        </AppText>

        {loading ? (
          <View style={styles.loaderWrap}>
            <AppLoader size="large" />
          </View>
        ) : conversations.length === 0 ? (
          <EmptyStateCard
            plain
            kind="chat"
            title="No chats yet"
            message="Like people you vibe with — when you match, your conversations show up here."
            ctaLabel="Discover people"
            onCta={() => navigation.getParent()?.navigate('Discover')}
          />
        ) : (
          conversations.map((thread) => (
            <Pressable
              key={thread.id}
              onPress={() =>
                navigation.navigate('Chat', {
                  threadId: thread.id,
                  conversationId: thread.id,
                  name: thread.name,
                  avatar: thread.avatar,
                  otherAvatar: thread.otherAvatar || thread.avatar,
                  myAvatar: thread.myAvatar,
                  otherUserId: thread.otherUserId,
                  isBot: thread.isBot,
                })
              }
              style={styles.row}
            >
              <View>
                {thread.isBot ? (
                  <View style={[styles.avatar, styles.botAvatar]}>
                    <SvgXml xml={HANDLES_H} width={34} height={36} />
                  </View>
                ) : thread.avatar ? (
                  <Image source={{ uri: thread.avatar }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <AppText color={INK} style={styles.avatarLetter}>
                      {(thread.name || 'H').slice(0, 1)}
                    </AppText>
                  </View>
                )}
                {thread.isBot ? <View style={styles.botDot} /> : null}
              </View>
              <View style={styles.meta}>
                <View style={styles.top}>
                  <AppText variant="subheading" color={INK}>
                    {thread.name}
                    {thread.isBot ? ' · Guide' : ''}
                  </AppText>
                  {thread.unread ? (
                    <View style={styles.badge}>
                      <AppText color="#fff" style={styles.badgeText}>
                        {thread.unread}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <AppText color={INK_MUTED} numberOfLines={1}>
                  {thread.preview || 'Say hello'}
                </AppText>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingBottom: 40 },
  headline: {
    letterSpacing: -0.4,
    marginBottom: 10,
    fontSize: 34,
    lineHeight: 41,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    color: INK,
  },
  copy: {
    marginBottom: 28,
    lineHeight: 22,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
  },
  loaderWrap: {
    minHeight: 280,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  row: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarFallback: {
    backgroundColor: 'rgba(0,171,187,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botAvatar: {
    backgroundColor: 'rgba(0,171,187,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontWeight: '700', fontSize: 18 },
  botDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: ACCENT,
    borderWidth: 2,
    borderColor: '#fff',
  },
  meta: { flex: 1, justifyContent: 'center' },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    alignItems: 'center',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
});

export default MatchesScreen;
