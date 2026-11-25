export const DEMO_PROFILES = [
  {
    id: 'tessa',
    name: 'Tessa',
    age: 26,
    pronouns: 'she/her',
    active: 'Active today',
    verified: true,
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c17226555e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=1200&q=80',
    ],
    poll: {
      prompt: 'Choose our first date',
      options: [
        { id: 'p1', label: 'Coffee and a long walk' },
        { id: 'p2', label: 'Live music and street food' },
        { id: 'p3', label: 'Museum then dessert' },
      ],
    },
    voicePrompt: "I won't shut up about",
    prompts: [
      {
        prompt: 'How my Mother would describe me',
        answer: 'A soft-hearted hustler who always brings dessert.',
      },
      {
        prompt: "I'm weirdly attracted to",
        answer: "People who aren't on social media.",
      },
    ],
    basics: [
      { icon: 'age', label: '26' },
      { icon: 'height', label: `5'9"` },
      { icon: 'job', label: 'Artist' },
      { icon: 'education', label: 'Michigan State' },
      { icon: 'intention', label: 'Life partner' },
      { icon: 'relationship', label: 'Monogamy' },
    ],
  },
  {
    id: 'caroline',
    name: 'Caroline',
    age: 28,
    pronouns: 'she/her',
    active: 'Active recently',
    verified: true,
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=1200&q=80',
    ],
    poll: {
      prompt: 'Together we could',
      options: [
        { id: 'c1', label: 'Cook something ambitious' },
        { id: 'c2', label: 'Get lost in a bookstore' },
        { id: 'c3', label: 'Road trip with no itinerary' },
      ],
    },
    voicePrompt: "We'll instantly hit it off if",
    prompts: [
      {
        prompt: 'I geek out on',
        answer: 'Winners of the Westminster Dog Show',
      },
      {
        prompt: "I'm looking for",
        answer: 'Someone who likes running as much as they like french fries.',
      },
    ],
    basics: [
      { icon: 'age', label: '28' },
      { icon: 'height', label: `5'6"` },
      { icon: 'job', label: 'Product designer' },
      { icon: 'location', label: '2 km away' },
      { icon: 'intention', label: 'Long-term relationship' },
      { icon: 'relationship', label: 'Monogamy' },
    ],
  },
  {
    id: 'hugo',
    name: 'Hugo',
    age: 29,
    pronouns: 'he/him',
    active: 'Active today',
    verified: true,
    photos: [
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1200&q=80',
    ],
    poll: null,
    voicePrompt: null,
    prompts: [
      {
        prompt: "I'm in my element when",
        answer: "I'm teaching someone how to cook and they light up.",
      },
      {
        prompt: 'The dorkiest thing about me',
        answer: 'I rewatch rom-coms for the dialogue structure.',
      },
    ],
    basics: [
      { icon: 'age', label: '29' },
      { icon: 'height', label: `5'11"` },
      { icon: 'job', label: 'Architect' },
      { icon: 'education', label: 'Design school' },
      { icon: 'intention', label: 'Life partner' },
      { icon: 'relationship', label: 'Monogamy' },
    ],
  },
];

export const DEMO_LIKES = [
  {
    id: 'tia',
    name: 'Tia',
    comment: 'Oh the irony',
    photo:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=1000&q=80',
    likedContent: {
      prompt: "I'm weirdly attracted to",
      answer: "People who aren't on social media.",
    },
  },
  {
    id: 'jamie',
    name: 'Jamie',
    comment: 'How did you pull that off haha',
    photo:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1000&q=80',
    likedContent: {
      prompt: 'Liked your photo',
      answer: 'Your second profile photo',
    },
  },
  {
    id: 'raven',
    name: 'Raven',
    comment: 'This made my day',
    photo:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1000&q=80',
    likedContent: {
      prompt: 'I geek out on',
      answer: 'Late-night cooking experiments',
    },
  },
];

export const DEMO_STANDOUTS = [
  {
    id: 's1',
    name: 'Tessa',
    type: 'photo',
    prompt: "I won't shut up about",
    photo:
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1000&q=80',
    avatar:
      'https://images.unsplash.com/photo-1524504388940-b1c17226555e?auto=format&fit=crop&w=200&q=80',
    refreshLabel: 'Next refresh in 12:02',
  },
  {
    id: 's2',
    name: 'Caroline',
    type: 'prompt',
    prompt: 'I geek out on',
    answer: 'Winners of the Westminster Dog Show',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    refreshLabel: 'Next refresh in 12:02',
  },
];

export const DEMO_THREADS = [
  {
    id: 'david',
    name: 'David',
    preview: 'That answer was perfect',
    unread: 1,
    online: true,
    avatar:
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
    context: 'Liked your answer',
    messages: [
      { id: 'm1', from: 'them', text: 'Okay but that prompt was elite', at: '5:21 PM' },
      { id: 'm2', from: 'me', text: 'Ha — glad it landed', at: '5:22 PM' },
      { id: 'm3', from: 'them', text: 'Coffee this weekend?', at: '5:23 PM' },
    ],
  },
  {
    id: 'morgan',
    name: 'Morgan',
    preview: 'That Whataburger story made my night',
    unread: 0,
    online: false,
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    context: 'Liked your photo',
    messages: [
      { id: 'm1', from: 'them', text: 'That Whataburger story made my night', at: 'Yesterday' },
    ],
  },
];
