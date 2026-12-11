import apiClient from './apiClient';

const unreadListeners = new Set();

export const listConversations = async () => {
  const { data } = await apiClient.get('/chat/conversations');
  return data?.data?.conversations || [];
};

export const unreadFromConversations = (rows) =>
  (Array.isArray(rows) ? rows : []).reduce((sum, thread) => sum + (Number(thread?.unread) || 0), 0);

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
  return data?.data;
};
