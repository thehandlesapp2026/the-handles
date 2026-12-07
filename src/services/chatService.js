import apiClient from './apiClient';

export const listConversations = async () => {
  const { data } = await apiClient.get('/chat/conversations');
  return data?.data?.conversations || [];
};

export const getMessages = async (conversationId) => {
  const { data } = await apiClient.get(`/chat/conversations/${conversationId}/messages`);
  return data?.data || { messages: [] };
};

export const sendMessage = async (conversationId, text) => {
  const { data } = await apiClient.post(`/chat/conversations/${conversationId}/messages`, {
    text,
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
