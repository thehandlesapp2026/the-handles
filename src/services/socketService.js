import { io } from 'socket.io-client';
import { getAccessToken, API_ORIGIN } from './apiClient';

const SOCKET_URL = API_ORIGIN;

let socket = null;

export const connectSocket = async () => {
  const token = await getAccessToken();
  if (!token) return null;
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 8,
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinConversation = (conversationId) => {
  socket?.emit('chat:join', { conversationId });
};

export default {
  connectSocket,
  getSocket,
  disconnectSocket,
  joinConversation,
};
