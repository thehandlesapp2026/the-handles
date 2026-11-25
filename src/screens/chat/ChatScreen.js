import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import { IconBack, IconMore, IconSend } from '../../components/icons/SvgIcon';
import { getMessages, sendMessage as apiSendMessage } from '../../services/chatService';
import {
  connectSocket,
  getSocket,
  joinConversation,
} from '../../services/socketService';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { DEMO_THREADS } from '../../data/demoProfiles';

const ChatScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const conversationId = route?.params?.threadId || route?.params?.conversationId;
  const title = route?.params?.name || 'Chat';
  const avatar = route?.params?.avatar;
  const myAvatar = route?.params?.myAvatar;
  const otherAvatar = route?.params?.otherAvatar || avatar;
  const isBot = Boolean(route?.params?.isBot);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [offlineDemo, setOfflineDemo] = useState(false);

  const appendMessage = useCallback((msg) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, []);

  useEffect(() => {
    let mounted = true;
    const boot = async () => {
      if (!conversationId) {
        // Fallback demo thread
        const demo = DEMO_THREADS[0];
        setMessages(demo.messages.map((m) => ({ ...m, mine: m.from === 'me' })));
        setOfflineDemo(true);
        setLoading(false);
        return;
      }
      try {
        const rows = await getMessages(conversationId);
        if (!mounted) return;
        setMessages(rows);
        await connectSocket();
        joinConversation(conversationId);
        const socket = getSocket();
        socket?.on('chat:message', (payload) => {
          if (String(payload?.conversationId) !== String(conversationId)) return;
          const m = payload.message;
          appendMessage({
            id: m.id,
            text: m.text,
            mine: Boolean(m.mine),
            createdAt: m.createdAt,
            fromBot: m.fromBot || m.type === 'bot',
          });
        });
        socket?.on('chat:typing', (payload) => {
          if (String(payload?.conversationId) === String(conversationId)) {
            setTyping(Boolean(payload.typing));
          }
        });
      } catch (error) {
        const demo = DEMO_THREADS.find((t) => t.id === conversationId) || DEMO_THREADS[0];
        setMessages(demo.messages.map((m) => ({ ...m, mine: m.from === 'me' })));
        setOfflineDemo(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    boot();
    return () => {
      mounted = false;
      const socket = getSocket();
      socket?.off('chat:message');
      socket?.off('chat:typing');
    };
  }, [appendMessage, conversationId]);

  const send = async () => {
    const value = text.trim();
    if (!value || sending) return;
    setText('');
    if (offlineDemo || !conversationId) {
      appendMessage({
        id: `local-${Date.now()}`,
        text: value,
        mine: true,
        createdAt: new Date().toISOString(),
      });
      return;
    }
    setSending(true);
    try {
      const message = await apiSendMessage(conversationId, value);
      appendMessage({
        id: message.id,
        text: message.text,
        mine: true,
        createdAt: message.createdAt,
      });
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (error?.response?.status === 402 || code === 'SUBSCRIPTION_REQUIRED') {
        navigation.navigate('Subscription');
        return;
      }
      appendMessage({
        id: `fail-${Date.now()}`,
        text: value,
        mine: true,
        createdAt: new Date().toISOString(),
        failed: true,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.side}>
          <IconBack color={INK} />
        </Pressable>
        <View style={styles.headerCenter}>
          {!isBot ? (
            <View style={styles.avatarPair}>
              {myAvatar ? (
                <Image source={{ uri: myAvatar }} style={styles.headerAvatar} />
              ) : (
                <View style={[styles.headerAvatar, styles.headerAvatarFallback]} />
              )}
              {otherAvatar ? (
                <Image
                  source={{ uri: otherAvatar }}
                  style={[styles.headerAvatar, styles.headerAvatarOverlap]}
                />
              ) : (
                <View
                  style={[styles.headerAvatar, styles.headerAvatarOverlap, styles.headerAvatarFallback]}
                />
              )}
            </View>
          ) : avatar ? (
            <Image source={{ uri: avatar }} style={styles.headerAvatar} />
          ) : null}
          <View>
            <AppText variant="subheading" color={INK} align="center">
              {title}
            </AppText>
            <AppText color={INK_MUTED} style={styles.presence}>
              {typing
                ? 'typing…'
                : isBot
                  ? 'Handles guide'
                  : offlineDemo
                    ? 'Demo chat'
                    : 'Both liked · text only'}
            </AppText>
          </View>
        </View>
        <Pressable hitSlop={10} style={styles.side}>
          <IconMore color={INK} />
        </Pressable>
      </View>

      {isBot || offlineDemo ? (
        <View style={styles.context}>
          <AppText variant="caption" color={INK_MUTED}>
            {isBot
              ? 'Tips, welcome notes, and product updates from Handles.'
              : 'Live chat syncs when the API + socket are reachable.'}
          </AppText>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.mine || item.from === 'me';
            return (
              <View style={[styles.row, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}>
                <View
                  style={[
                    styles.bubble,
                    mine ? styles.bubbleMine : styles.bubbleTheirs,
                    item.fromBot && styles.bubbleBot,
                  ]}
                >
                  <AppText color={mine ? CANVAS : INK}>{item.text}</AppText>
                </View>
              </View>
            );
          }}
        />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
      >
        <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message (text only)"
            placeholderTextColor={INK_MUTED}
            style={styles.input}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable
            onPress={send}
            style={[styles.send, { opacity: text.trim() ? 1 : 0.4 }]}
          >
            <IconSend color={CANVAS} size={18} />
          </Pressable>
        </View>
        <AppText color={INK_MUTED} style={styles.textOnlyNote}>
          Photos and documents are disabled. Chat is for matches only.
        </AppText>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CANVAS },
  header: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: { width: 40, alignItems: 'center' },
  headerCenter: { flex: 1, alignItems: 'center', gap: 6 },
  avatarPair: { flexDirection: 'row', alignItems: 'center' },
  headerAvatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: CANVAS },
  headerAvatarFallback: { backgroundColor: '#D7E2E4' },
  headerAvatarOverlap: { marginLeft: -10 },
  presence: { fontSize: 12, textAlign: 'center', marginTop: 2 },
  textOnlyNote: {
    textAlign: 'center',
    fontSize: 11,
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  context: {
    marginHorizontal: 16,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    backgroundColor: '#F3F7F8',
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 24 },
  row: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-end' },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMine: {
    backgroundColor: INK,
    borderBottomRightRadius: 6,
  },
  bubbleTheirs: {
    backgroundColor: '#F1F5F6',
    borderBottomLeftRadius: 6,
  },
  bubbleBot: {
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: INK_LINE,
    paddingHorizontal: 12,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: CANVAS,
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: INK_LINE,
    borderRadius: 22,
    paddingHorizontal: 14,
    color: INK,
    backgroundColor: '#F7FAFB',
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
  },
});

export default ChatScreen;
