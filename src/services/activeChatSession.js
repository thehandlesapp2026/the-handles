/** Tracks the conversation currently open so we can suppress its push noise. */
let activeConversationId = null;

export const setActiveConversationId = (conversationId) => {
  activeConversationId = conversationId ? String(conversationId) : null;
};

export const clearActiveConversationId = (conversationId) => {
  if (!conversationId || String(conversationId) === activeConversationId) {
    activeConversationId = null;
  }
};

export const getActiveConversationId = () => activeConversationId;

export const isViewingConversation = (conversationId) => {
  if (!conversationId || !activeConversationId) return false;
  return String(conversationId) === String(activeConversationId);
};
