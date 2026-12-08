import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import ProfileShowcase from '../../components/dating/ProfileShowcase';
import VoiceMessageBubble from '../../components/chat/VoiceMessageBubble';
import AudioWaveform from '../../components/chat/AudioWaveform';
import {
  IconBack,
  IconClose,
  IconMic,
  IconMore,
  IconPlay,
  IconSend,
  IconTrash,
  IconVerified,
} from '../../components/icons/SvgIcon';
import {
  getMessages,
  sendMessage as apiSendMessage,
  sendVoiceMessage as apiSendVoice,
  unmatchConversation,
} from '../../services/chatService';
import { getDiscoverProfile } from '../../services/accountService';
import { blockUser } from '../../services/profileService';
import {
  connectSocket,
  getSocket,
  joinConversation,
} from '../../services/socketService';
import {
  cancelRecording,
  cleanupAudioSession,
  fileUriToDataUrl,
  formatClock,
  startRecording,
  stopRecording,
} from '../../services/chatAudioSession';
import {
  getDemoMessages,
  isDemoChatId,
} from '../../data/chatDemoConversations';
import { getDiscoverDemoProfile } from '../../data/discoverDemoProfiles';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const TABS = [
  { id: 'chat', label: 'Chat' },
  { id: 'profile', label: 'Profile' },
];

const dayKey = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const formatDayLabel = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return 'Today';
  if (dayKey(d) === dayKey(yesterday)) return 'Yesterday';
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
};

const formatMessageTime = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
};

const normalizeMessage = (m) => ({
  id: m.id,
  text: m.text,
  mine: Boolean(m.mine),
  createdAt: m.createdAt,
  fromBot: m.fromBot || m.type === 'bot',
  type: m.type || 'text',
  audioUrl: m.audioUrl || '',
  audioDuration: Number(m.audioDuration) || 0,
  audioFormat: m.audioFormat || '',
  read: Boolean(m.read),
  failed: Boolean(m.failed),
});

const ChatScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const conversationId = route?.params?.threadId || route?.params?.conversationId;
  const title = route?.params?.name || 'Chat';
  const avatar = route?.params?.avatar;
  const myAvatar = route?.params?.myAvatar;
  const otherAvatar = route?.params?.otherAvatar || avatar;
  const isBot = Boolean(route?.params?.isBot);

  const [tab, setTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [matchContext, setMatchContext] = useState(null);
  const [otherUserId, setOtherUserId] = useState(route?.params?.otherUserId || null);
  const [faceVerified, setFaceVerified] = useState(false);
  const [otherProfile, setOtherProfile] = useState(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  /** idle | recording | preview */
  const [voiceMode, setVoiceMode] = useState('idle');
  const [recordMs, setRecordMs] = useState(0);
  const [recordMeter, setRecordMeter] = useState(-40);
  const [previewPath, setPreviewPath] = useState('');
  const [previewMs, setPreviewMs] = useState(0);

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
        setMessages([]);
        setLoadError('No conversation selected.');
        setLoading(false);
        return;
      }

      // Local dummy chats — no API / socket needed.
      if (isDemoChatId(conversationId)) {
        if (!mounted) return;
        setMessages(getDemoMessages(conversationId).map(normalizeMessage));
        setFaceVerified(true);
        setLoadError('');
        setLoading(false);
        return;
      }

      try {
        const payload = await getMessages(conversationId);
        if (!mounted) return;
        const rows = Array.isArray(payload?.messages)
          ? payload.messages
          : Array.isArray(payload)
            ? payload
            : [];
        setMessages(rows.map(normalizeMessage));
        setMatchContext(payload?.matchContext || null);
        if (payload?.otherUserId) setOtherUserId(payload.otherUserId);
        setFaceVerified(Boolean(payload?.faceVerified || payload?.matchContext?.faceVerified));
        setLoadError('');
        await connectSocket();
        joinConversation(conversationId);
        const socket = getSocket();
        socket?.on('chat:message', (body) => {
          if (String(body?.conversationId) !== String(conversationId)) return;
          appendMessage(normalizeMessage(body.message || {}));
        });
        socket?.on('chat:typing', (body) => {
          if (String(body?.conversationId) === String(conversationId)) {
            setTyping(Boolean(body.typing));
          }
        });
      } catch (error) {
        if (!mounted) return;
        setMessages([]);
        setLoadError('Could not load messages. Pull back and try again.');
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
      cleanupAudioSession();
    };
  }, [appendMessage, conversationId]);

  useEffect(() => {
    if (tab !== 'profile' || isBot || !otherUserId) return undefined;
    let mounted = true;
    setProfileLoading(true);
    const demo = getDiscoverDemoProfile(otherUserId);
    if (demo) {
      setOtherProfile(demo);
      setProfileLoading(false);
      return undefined;
    }
    getDiscoverProfile(otherUserId)
      .then((profile) => {
        if (mounted) setOtherProfile(profile);
      })
      .catch(() => {
        if (mounted) setOtherProfile(null);
      })
      .finally(() => {
        if (mounted) setProfileLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isBot, otherUserId, tab]);

  const listData = useMemo(() => {
    const rows = [];
    let lastDay = '';
    messages.forEach((item) => {
      const key = dayKey(item.createdAt);
      if (key && key !== lastDay) {
        rows.push({
          id: `day-${key}`,
          kind: 'day',
          label: formatDayLabel(item.createdAt),
        });
        lastDay = key;
      }
      rows.push({ ...item, kind: 'message' });
    });
    return rows;
  }, [messages]);

  const send = async () => {
    const value = text.trim();
    if (!value || sending || !conversationId) return;
    setText('');
    setSending(true);
    try {
      if (isDemoChatId(conversationId)) {
        appendMessage(
          normalizeMessage({
            id: `demo-out-${Date.now()}`,
            text: value,
            mine: true,
            createdAt: new Date().toISOString(),
            type: 'text',
          }),
        );
        return;
      }
      const message = await apiSendMessage(conversationId, value);
      appendMessage(normalizeMessage({ ...message, mine: true }));
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (error?.response?.status === 402 || code === 'SUBSCRIPTION_REQUIRED') {
        navigation.navigate('Subscription');
        return;
      }
      appendMessage(
        normalizeMessage({
          id: `fail-${Date.now()}`,
          text: value,
          mine: true,
          createdAt: new Date().toISOString(),
          failed: true,
          type: 'text',
        }),
      );
    } finally {
      setSending(false);
    }
  };

  const resetVoice = async () => {
    await cancelRecording();
    setVoiceMode('idle');
    setRecordMs(0);
    setRecordMeter(-40);
    setPreviewPath('');
    setPreviewMs(0);
  };

  const onMicPress = async () => {
    if (sending || voiceMode !== 'idle') return;
    try {
      setVoiceMode('recording');
      setRecordMs(0);
      await startRecording(({ position, metering }) => {
        // nitro reports ms; ignore bad first ticks / NaN
        const ms = Number(position);
        if (Number.isFinite(ms) && ms >= 0) setRecordMs(ms);
        setRecordMeter(metering);
      });
    } catch (error) {
      setVoiceMode('idle');
      Alert.alert(
        'Microphone unavailable',
        error?.code === 'MIC_DENIED'
          ? 'Allow microphone access in Settings to send voice notes.'
          : error?.message || 'Could not start recording.',
      );
    }
  };

  const onStopRecording = async () => {
    try {
      const path = await stopRecording();
      setPreviewPath(path);
      setPreviewMs(recordMs);
      setVoiceMode('preview');
    } catch (error) {
      await resetVoice();
      Alert.alert('Recording failed', error?.message || 'Try again.');
    }
  };

  const onSendVoice = async () => {
    if (!previewPath || sending || !conversationId) return;
    setSending(true);
    try {
      const dataUrl = await fileUriToDataUrl(previewPath);
      const duration = Math.max(0.5, previewMs / 1000);
      if (isDemoChatId(conversationId)) {
        appendMessage(
          normalizeMessage({
            id: `demo-voice-${Date.now()}`,
            text: 'Voice message',
            mine: true,
            createdAt: new Date().toISOString(),
            type: 'voice',
            audioUrl: dataUrl,
            audioDuration: duration,
            audioFormat: 'm4a',
          }),
        );
        await resetVoice();
        return;
      }
      const message = await apiSendVoice(conversationId, {
        audioBase64: dataUrl,
        audioDuration: duration,
        audioFormat: 'm4a',
      });
      appendMessage(normalizeMessage({ ...message, mine: true }));
      await resetVoice();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (error?.response?.status === 402 || code === 'SUBSCRIPTION_REQUIRED') {
        navigation.navigate('Subscription');
        return;
      }
      Alert.alert(
        'Voice not sent',
        error?.response?.data?.message || error?.message || 'Try again.',
      );
    } finally {
      setSending(false);
    }
  };

  const onUnmatch = () => {
    setMenuOpen(false);
    Alert.alert(
      'Unmatch?',
      `You’ll lose this conversation with ${title}. This can’t be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unmatch',
          style: 'destructive',
          onPress: async () => {
            try {
              if (isDemoChatId(conversationId)) {
                navigation.goBack();
                return;
              }
              await unmatchConversation(conversationId);
              navigation.goBack();
            } catch (error) {
              Alert.alert(
                'Could not unmatch',
                error?.response?.data?.message || 'Try again.',
              );
            }
          },
        },
      ],
    );
  };

  const onBlock = () => {
    setMenuOpen(false);
    if (!otherUserId) {
      Alert.alert('Unavailable', 'This person can’t be blocked right now.');
      return;
    }
    Alert.alert(
      'Block this person?',
      'They won’t appear in Discover and can’t message you.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockUser(otherUserId);
              try {
                await unmatchConversation(conversationId);
              } catch {
                /* conversation may already be gone */
              }
              Alert.alert('Blocked', 'This person was blocked.');
              navigation.goBack();
            } catch (error) {
              Alert.alert(
                'Could not block',
                error?.response?.data?.message || 'Try again.',
              );
            }
          },
        },
      ],
    );
  };

  const onReport = () => {
    setMenuOpen(false);
    Alert.alert(
      'Report this conversation?',
      'Our safety team will review this chat and profile.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Report submitted', 'Thanks — our team will review this.');
          },
        },
      ],
    );
  };

  const likedPhoto = matchContext?.myLike?.photoUrl;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.side}>
          <IconBack color={INK} />
        </Pressable>
        <View style={styles.headerCenter}>
          {otherAvatar || avatar ? (
            <Image
              source={{ uri: otherAvatar || avatar }}
              style={styles.headerAvatar}
            />
          ) : (
            <View style={[styles.headerAvatar, styles.headerAvatarFallback]} />
          )}
          <View style={styles.nameRow}>
            <AppText style={styles.headerName} numberOfLines={1}>
              {title}
            </AppText>
            {faceVerified ? <IconVerified color={ACCENT} size={16} /> : null}
          </View>
        </View>
        {!isBot ? (
          <Pressable hitSlop={10} style={styles.side} onPress={() => setMenuOpen(true)}>
            <IconMore color={INK} />
          </Pressable>
        ) : (
          <View style={styles.side} />
        )}
      </View>

      {!isBot ? (
        <View style={styles.tabs}>
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                style={styles.tabItem}
              >
                <AppText style={[styles.tabLabel, active && styles.tabLabelOn]}>
                  {item.label}
                </AppText>
                {active ? <View style={styles.tabUnderline} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {tab === 'profile' && !isBot ? (
        <ScrollView
          style={styles.profileScroll}
          contentContainerStyle={styles.profileContent}
          showsVerticalScrollIndicator={false}
        >
          {profileLoading ? (
            <View style={styles.loading}>
              <AppLoader size="large" />
            </View>
          ) : otherProfile ? (
            <ProfileShowcase
              profile={otherProfile}
              matchPercent={otherProfile.matchPercent}
              showHeart={false}
              pagePad={20}
            />
          ) : (
            <AppText color={INK_MUTED} align="center" style={{ marginTop: 40 }}>
              Couldn’t load this profile.
            </AppText>
          )}
        </ScrollView>
      ) : (
        <>
          {loading ? (
            <View style={styles.loading}>
              <AppLoader size="medium" />
            </View>
          ) : loadError && messages.length === 0 ? (
            <View style={styles.loading}>
              <AppText color={INK_MUTED} align="center">
                {loadError}
              </AppText>
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={listData}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              onContentSizeChange={() =>
                listRef.current?.scrollToEnd({ animated: false })
              }
              ListHeaderComponent={
                !isBot && likedPhoto ? (
                  <View style={styles.likeContext}>
                    <Image source={{ uri: likedPhoto }} style={styles.likePhoto} />
                    <View style={styles.likePill}>
                      <AppText style={styles.likePillText}>
                        You liked {title}'s photo
                        {matchContext?.myLike?.comment
                          ? ` · “${matchContext.myLike.comment}”`
                          : ''}
                      </AppText>
                    </View>
                  </View>
                ) : null
              }
              ListEmptyComponent={
                !loading ? (
                  <View style={styles.emptyChat}>
                    <AppText style={styles.emptyChatText}>
                      {isBot
                        ? 'Tips and updates from Handles will appear here.'
                        : `Start the chat with ${title}`}
                    </AppText>
                  </View>
                ) : null
              }
              renderItem={({ item }) => {
                if (item.kind === 'day') {
                  return (
                    <View style={styles.dayWrap}>
                      <AppText style={styles.dayLabel}>{item.label}</AppText>
                    </View>
                  );
                }
                const mine = item.mine || item.from === 'me';
                const isVoice = item.type === 'voice';
                return (
                  <View
                    style={[
                      styles.row,
                      { justifyContent: mine ? 'flex-end' : 'flex-start' },
                    ]}
                  >
                    <View
                      style={[
                        styles.bubbleCol,
                        mine ? styles.bubbleColMine : styles.bubbleColTheirs,
                      ]}
                    >
                      <View
                        style={[
                          styles.bubble,
                          mine ? styles.bubbleMine : styles.bubbleTheirs,
                          (item.fromBot || item.type === 'bot') && styles.bubbleBot,
                          item.failed && styles.bubbleFailed,
                          isVoice && styles.bubbleVoice,
                        ]}
                      >
                        {isVoice ? (
                          <VoiceMessageBubble message={item} mine={mine} />
                        ) : (
                          <AppText color={mine ? CANVAS : INK}>{item.text}</AppText>
                        )}
                      </View>
                      <AppText
                        style={[
                          styles.stamp,
                          mine ? styles.stampMine : styles.stampTheirs,
                        ]}
                      >
                        {formatMessageTime(item.createdAt)}
                        {mine && item.read ? ' · Read' : ''}
                        {item.failed ? ' · Failed' : ''}
                      </AppText>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {typing ? (
            <AppText style={styles.typing}>{title} is typing…</AppText>
          ) : null}

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={8}
          >
            {voiceMode === 'recording' ? (
              <View
                style={[
                  styles.composer,
                  styles.voiceBar,
                  { paddingBottom: Math.max(insets.bottom, 10) },
                ]}
              >
                <Pressable
                  onPress={resetVoice}
                  style={styles.voiceSideBtn}
                  accessibilityLabel="Cancel recording"
                >
                  <IconClose color="#C0392B" size={18} />
                </Pressable>
                <View style={styles.voiceCenter}>
                  <View style={styles.recDot} />
                  <AudioWaveform
                    seed="recording"
                    progress={1}
                    metering={recordMeter}
                    width={120}
                    height={24}
                    color={ACCENT}
                  />
                  <AppText style={styles.voiceTimer}>{formatClock(recordMs)}</AppText>
                </View>
                <Pressable
                  onPress={onStopRecording}
                  style={styles.send}
                  accessibilityLabel="Stop recording"
                >
                  <View style={styles.stopSquare} />
                </Pressable>
              </View>
            ) : voiceMode === 'preview' ? (
              <View
                style={[
                  styles.composer,
                  styles.voiceBar,
                  { paddingBottom: Math.max(insets.bottom, 10) },
                ]}
              >
                <Pressable
                  onPress={resetVoice}
                  style={styles.voiceSideBtn}
                  accessibilityLabel="Delete recording"
                >
                  <IconTrash color="#C0392B" size={18} />
                </Pressable>
                <View style={styles.voiceCenter}>
                  <View style={styles.previewPlay}>
                    <IconPlay color={CANVAS} size={12} />
                  </View>
                  <AudioWaveform
                    seed={previewPath || 'preview'}
                    progress={1}
                    width={120}
                    height={24}
                  />
                  <AppText style={styles.voiceTimer}>{formatClock(previewMs)}</AppText>
                </View>
                <Pressable
                  onPress={onSendVoice}
                  style={[styles.send, { opacity: sending ? 0.5 : 1 }]}
                  disabled={sending}
                  accessibilityLabel="Send voice message"
                >
                  <IconSend color={CANVAS} size={18} />
                </Pressable>
              </View>
            ) : (
              <View
                style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}
              >
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Send a message"
                  placeholderTextColor={INK_MUTED}
                  style={styles.input}
                  onSubmitEditing={send}
                  returnKeyType="send"
                />
                {text.trim() ? (
                  <Pressable
                    onPress={send}
                    style={[styles.send, { opacity: sending ? 0.5 : 1 }]}
                    disabled={sending}
                  >
                    <IconSend color={CANVAS} size={18} />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={onMicPress}
                    style={styles.micBtn}
                    disabled={sending}
                    accessibilityLabel="Record voice message"
                  >
                    <IconMic color={ACCENT} size={22} />
                  </Pressable>
                )}
              </View>
            )}
          </KeyboardAvoidingView>
        </>
      )}

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
          <View style={[styles.menuCard, { marginTop: insets.top + 52 }]}>
            <Pressable style={styles.menuItem} onPress={onUnmatch}>
              <AppText style={styles.menuDanger}>Unmatch</AppText>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={onBlock}>
              <AppText style={styles.menuDanger}>Block</AppText>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={onReport}>
              <AppText style={styles.menuDanger}>Report</AppText>
            </Pressable>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuOpen(false);
                Alert.alert(
                  'Notifications',
                  'Manage chat alerts from Profile → Settings → Notifications.',
                );
              }}
            >
              <AppText style={styles.menuText}>Notification settings</AppText>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={() => setMenuOpen(false)}>
              <AppText style={styles.menuText}>Cancel</AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CANVAS },
  header: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: { width: 40, alignItems: 'center' },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D7E2E4',
  },
  headerAvatarFallback: { backgroundColor: '#D7E2E4' },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '90%',
  },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
    marginBottom: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  tabLabel: {
    fontSize: 15,
    color: INK_MUTED,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  tabLabelOn: { color: INK },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    width: 36,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: INK,
  },
  profileScroll: { flex: 1 },
  profileContent: { paddingHorizontal: 20, paddingBottom: 40 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 24, flexGrow: 1 },
  likeContext: {
    alignItems: 'center',
    marginBottom: 18,
  },
  likePhoto: {
    width: 168,
    height: 168,
    borderRadius: 18,
    backgroundColor: '#E8E8E8',
  },
  likePill: {
    marginTop: -14,
    backgroundColor: '#F4E9EA',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxWidth: '90%',
  },
  likePillText: {
    color: INK,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: BrandFont.ui,
  },
  emptyChat: {
    paddingTop: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyChatText: {
    color: INK_MUTED,
    fontSize: 15,
    textAlign: 'center',
    fontFamily: BrandFont.uiRegular,
  },
  dayWrap: {
    alignItems: 'center',
    marginVertical: 12,
  },
  dayLabel: {
    color: INK_MUTED,
    fontSize: 12,
    fontFamily: BrandFont.uiRegular,
  },
  row: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-end' },
  bubbleCol: { maxWidth: '82%' },
  bubbleColMine: { alignItems: 'flex-end' },
  bubbleColTheirs: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '100%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMine: {
    backgroundColor: ACCENT,
    borderBottomRightRadius: 6,
  },
  bubbleTheirs: {
    backgroundColor: '#F1F5F6',
    borderBottomLeftRadius: 6,
  },
  bubbleBot: {
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  bubbleVoice: {
    width: 206,
    minWidth: 206,
    maxWidth: 206,
    paddingVertical: 12,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  bubbleFailed: {
    opacity: 0.7,
  },
  stamp: {
    marginTop: 4,
    fontSize: 11,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  stampMine: { alignSelf: 'flex-end' },
  stampTheirs: { alignSelf: 'flex-start' },
  typing: {
    paddingHorizontal: 18,
    paddingBottom: 4,
    color: INK_MUTED,
    fontSize: 12,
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
  voiceBar: {
    minHeight: 64,
  },
  voiceSideBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F6',
  },
  voiceCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E4574C',
  },
  voiceTimer: {
    color: INK,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    minWidth: 36,
  },
  stopSquare: {
    width: 14,
    height: 14,
    borderRadius: 3,
    backgroundColor: CANVAS,
  },
  previewPlay: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: INK_LINE,
    borderRadius: 22,
    paddingHorizontal: 16,
    color: INK,
    backgroundColor: '#F7FAFB',
    fontFamily: BrandFont.uiRegular,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
  },
  micBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,171,187,0.12)',
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
  },
  menuCard: {
    width: 220,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  menuDanger: {
    color: '#C0392B',
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  menuText: {
    color: INK,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
});

export default ChatScreen;
