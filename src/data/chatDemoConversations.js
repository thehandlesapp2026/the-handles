const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const minsAgo = (m) => new Date(Date.now() - m * 60 * 1000).toISOString();

/**
 * Local demo chats for Matches / Chat UI testing (no API required).
 */
export const CHAT_DEMO_CONVERSATIONS = [
  {
    id: 'demo-chat-priya',
    name: 'Priya',
    preview: 'Coffee this weekend?',
    unread: 2,
    avatar:
      'https://images.unsplash.com/photo-1524504388940-b1c17226555e?auto=format&fit=crop&w=400&q=80',
    otherAvatar:
      'https://images.unsplash.com/photo-1524504388940-b1c17226555e?auto=format&fit=crop&w=400&q=80',
    otherUserId: 'demo-priya',
    isBot: false,
    faceVerified: true,
  },
  {
    id: 'demo-chat-arjun',
    name: 'Arjun',
    preview: 'Sent a voice message',
    unread: 0,
    avatar:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    otherAvatar:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    otherUserId: 'demo-arjun',
    isBot: false,
    faceVerified: true,
  },
  {
    id: 'demo-chat-meera',
    name: 'Meera',
    preview: 'That prompt was elite 😄',
    unread: 1,
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    otherAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    otherUserId: 'demo-meera',
    isBot: false,
    faceVerified: true,
  },
];

const DEMO_MESSAGES = {
  'demo-chat-priya': [
    {
      id: 'dp-1',
      text: 'Hey! Liked your beach walk prompt 🌊',
      mine: false,
      createdAt: hoursAgo(26),
      type: 'text',
    },
    {
      id: 'dp-2',
      text: 'Ha thanks — Chennai evenings are underrated.',
      mine: true,
      createdAt: hoursAgo(25),
      type: 'text',
    },
    {
      id: 'dp-3',
      text: 'True. Filter coffee > everything.',
      mine: false,
      createdAt: hoursAgo(24),
      type: 'text',
    },
    {
      id: 'dp-4',
      text: 'Coffee this weekend?',
      mine: false,
      createdAt: minsAgo(40),
      type: 'text',
    },
  ],
  'demo-chat-arjun': [
    {
      id: 'da-1',
      text: 'Your architecture photos are insane.',
      mine: false,
      createdAt: hoursAgo(8),
      type: 'text',
    },
    {
      id: 'da-2',
      text: 'Appreciate that — I chase light more than buildings.',
      mine: true,
      createdAt: hoursAgo(7),
      type: 'text',
    },
    {
      id: 'da-3',
      text: 'We should swap sketchbooks sometime.',
      mine: false,
      createdAt: hoursAgo(6),
      type: 'text',
    },
  ],
  'demo-chat-meera': [
    {
      id: 'dm-1',
      text: 'Okay but that prompt was elite 😄',
      mine: false,
      createdAt: hoursAgo(3),
      type: 'text',
    },
    {
      id: 'dm-2',
      text: 'Ha — glad it landed.',
      mine: true,
      createdAt: hoursAgo(2.5),
      type: 'text',
    },
    {
      id: 'dm-3',
      text: 'Indie playlist swap?',
      mine: false,
      createdAt: minsAgo(55),
      type: 'text',
    },
  ],
};

export const isDemoChatId = (id) => String(id || '').startsWith('demo-chat-');

export const getDemoConversation = (id) =>
  CHAT_DEMO_CONVERSATIONS.find((row) => String(row.id) === String(id)) || null;

export const getDemoMessages = (conversationId) => {
  const rows = DEMO_MESSAGES[String(conversationId)] || [];
  return rows.map((m) => ({ ...m }));
};
