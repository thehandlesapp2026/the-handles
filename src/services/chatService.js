import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from './apiClient';

const HIDDEN_CHATS_KEY = 'hingeapp.hiddenConversations';

const readHiddenIds = async () => {
  try {
    const raw = await AsyncStorage.getItem(HIDDEN_CHATS_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

const writeHiddenIds = async (ids) => {
  await AsyncStorage.setItem(HIDDEN_CHATS_KEY, JSON.stringify([...new Set(ids.map(String))]));
};

export const hideConversationLocal = async (conversationId) => {
  const ids = await readHiddenIds();
  ids.push(String(conversationId));
  await writeHiddenIds(ids);
};

const unreadListeners = new Set();

export const listConversations = async () => {
  const { data } = await apiClient.get('/chat/conversations');
  const rows = data?.data?.conversations || [];
  const hidden = new Set(await readHiddenIds());
  return rows.filter((thread) => !hidden.has(String(thread.id)));
};

const isGuideThread = (thread) =>
  Boolean(thread?.isBot || thread?.fromBot || thread?.type === 'bot');

/** Tab badge: real matches only — Guide tips must not look like unread chats. */
export const unreadFromConversations = (rows) =>
  (Array.isArray(rows) ? rows : []).reduce((sum, thread) => {
    if (isGuideThread(thread)) return sum;
    return sum + (Number(thread?.unread) || 0);
  }, 0);

export const subscribeUnreadChatCount = (fn) => {
  unreadListeners.add(fn);
  return () => unreadListeners.delete(fn);
};

export const notifyUnreadChatCount = (count) => {
  const next = Math.max(0, Number(count) || 0);
  unreadListeners.forEach((fn) => fn(next));
  return next;
};

export const refreshUnreadChatCount = async () => {
  try {
    const rows = await listConversations();
    return notifyUnreadChatCount(unreadFromConversations(rows));
  } catch {
    return null;
  }
};

export const getMessages = async (conversationId) => {
  const { data } = await apiClient.get(`/chat/conversations/${conversationId}/messages`);
  return data?.data || { messages: [] };
};

export const sendMessage = async (conversationId, text) => {
  const { data } = await apiClient.post(`/chat/conversations/${conversationId}/messages`, {
    text,
    type: 'text',
  });
  return data?.data?.message;
};

export const sendVoiceMessage = async (
  conversationId,
  { audioBase64, audioDuration, audioFormat = 'm4a' },
) => {
  const { data } = await apiClient.post(`/chat/conversations/${conversationId}/messages`, {
    type: 'voice',
    audioBase64,
    audioDuration,
    audioFormat,
    text: 'Voice message',
  });
  return data?.data?.message;
};

export const startConversation = async (userId) => {
  const { data } = await apiClient.post('/chat/conversations', { userId });
  return data?.data?.conversation;
};

export const unmatchConversation = async (conversationId) => {
  const { data } = await apiClient.post(`/chat/conversations/${conversationId}/unmatch`);
  await hideConversationLocal(conversationId);
  return data?.data;
};

export const hideConversation = async (conversationId) => {
  await hideConversationLocal(conversationId);
  try {
    const { data } = await apiClient.post(`/chat/conversations/${conversationId}/hide`);
    return data?.data;
  } catch {
    return { conversationId };
  }
};

export const clearConversation = async (conversationId) => {
  const { data } = await apiClient.post(`/chat/conversations/${conversationId}/clear`);
  return data?.data;
};

export const deleteMessages = async (conversationId, messageIds) => {
  const { data } = await apiClient.post(`/chat/conversations/${conversationId}/messages/delete`, {
    messageIds,
  });
  return data?.data;
};
