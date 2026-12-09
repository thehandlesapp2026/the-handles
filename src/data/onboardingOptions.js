/**
 * Signup option catalogs.
 * Cities: only entries with verified landmark photos (wrong/missing images removed).
 */

const CITY_IMG = {
  Mumbai: require('../assets/cities/mumbai.jpg'),
  Delhi: require('../assets/cities/delhi.jpg'),
  Bengaluru: require('../assets/cities/bengaluru.jpg'),
  Chennai: require('../assets/cities/chennai.jpg'),
  Hyderabad: require('../assets/cities/hyderabad.jpg'),
  Kolkata: require('../assets/cities/kolkata.jpg'),
  Pune: require('../assets/cities/pune.jpg'),
  Ahmedabad: require('../assets/cities/ahmedabad.jpg'),
  Jaipur: require('../assets/cities/jaipur.jpg'),
  Kochi: require('../assets/cities/kochi.jpg'),
  Goa: require('../assets/cities/goa.jpg'),
  Chandigarh: require('../assets/cities/chandigarh.jpg'),
  Coimbatore: require('../assets/cities/coimbatore.jpg'),
  Madurai: require('../assets/cities/madurai.jpg'),
  Tiruchirappalli: require('../assets/cities/tiruchirappalli.jpg'),
  Salem: require('../assets/cities/salem.jpg'),
  Tirunelveli: require('../assets/cities/tirunelveli.jpg'),
  Vellore: require('../assets/cities/vellore.jpg'),
  Thanjavur: require('../assets/cities/thanjavur.jpg'),
  Nagercoil: require('../assets/cities/nagercoil.jpg'),
  Hosur: require('../assets/cities/hosur.jpg'),
  Tiruppur: require('../assets/cities/tiruppur.jpg'),
  Pondicherry: require('../assets/cities/pondicherry.jpg'),
  Lucknow: require('../assets/cities/lucknow.jpg'),
  Kanpur: require('../assets/cities/kanpur.jpg'),
  Varanasi: require('../assets/cities/varanasi.jpg'),
  Indore: require('../assets/cities/indore.jpg'),
  Nagpur: require('../assets/cities/nagpur.jpg'),
  Vadodara: require('../assets/cities/vadodara.jpg'),
  Visakhapatnam: require('../assets/cities/visakhapatnam.jpg'),
  Vijayawada: require('../assets/cities/vijayawada.jpg'),
  Mysuru: require('../assets/cities/mysuru.jpg'),
  Thiruvananthapuram: require('../assets/cities/thiruvananthapuram.jpg'),
  Kozhikode: require('../assets/cities/kozhikode.jpg'),
  Guwahati: require('../assets/cities/guwahati.jpg'),
  Patna: require('../assets/cities/patna.jpg'),
  Bhubaneswar: require('../assets/cities/bhubaneswar.jpg'),
  Shimla: require('../assets/cities/shimla.jpg'),
  Amritsar: require('../assets/cities/amritsar.jpg'),
  Jodhpur: require('../assets/cities/jodhpur.jpg'),
  Udaipur: require('../assets/cities/udaipur.jpg'),
  Agra: require('../assets/cities/agra.jpg'),
};

const city = (id, state, label = id) => ({
  id,
  label,
  state,
  image: CITY_IMG[id],
});

export const GENDER_OPTIONS = [
  { id: 'Woman', label: 'Women', icon: 'women' },
  { id: 'Man', label: 'Men', icon: 'men' },
  { id: 'Non-binary', label: 'Non-binary', icon: 'nonbinary' },
  { id: 'Prefer to self-describe', label: 'Self-describe', icon: 'self' },
];

export const MEET_OPTIONS = [
  { id: 'Women', label: 'Women', icon: 'women' },
  { id: 'Men', label: 'Men', icon: 'men' },
  { id: 'Non-binary people', label: 'Non-binary', icon: 'nonbinary' },
  { id: 'Everyone', label: 'Everyone', icon: 'everyone' },
];

export const PRONOUN_OPTIONS = [
  { id: 'She/her', label: 'She/her' },
  { id: 'He/him', label: 'He/him' },
  { id: 'They/them', label: 'They/them' },
  { id: 'She/they', label: 'She/they' },
  { id: 'He/they', label: 'He/they' },
  { id: 'Prefer not to say', label: 'Prefer not to say' },
];

export const SEXUALITY_OPTIONS = [
  { id: 'Straight', label: 'Straight' },
  { id: 'Gay', label: 'Gay' },
  { id: 'Lesbian', label: 'Lesbian' },
  { id: 'Bisexual', label: 'Bisexual' },
  { id: 'Pansexual', label: 'Pansexual' },
  { id: 'Queer', label: 'Queer' },
  { id: 'Asexual', label: 'Asexual' },
  { id: 'Prefer not to say', label: 'Prefer not to say' },
];

/** Only cities with verified landmark images. */
export const INDIA_CITIES = [
  city('Mumbai', 'Maharashtra'),
  city('Delhi', 'Delhi'),
  city('Bengaluru', 'Karnataka'),
  city('Chennai', 'Tamil Nadu'),
  city('Hyderabad', 'Telangana'),
  city('Kolkata', 'West Bengal'),
  city('Pune', 'Maharashtra'),
  city('Ahmedabad', 'Gujarat'),
  city('Jaipur', 'Rajasthan'),
  city('Kochi', 'Kerala'),
  city('Goa', 'Goa'),
  city('Chandigarh', 'Chandigarh'),
  city('Coimbatore', 'Tamil Nadu'),
  city('Madurai', 'Tamil Nadu'),
  city('Tiruchirappalli', 'Tamil Nadu', 'Trichy'),
  city('Salem', 'Tamil Nadu'),
  city('Tirunelveli', 'Tamil Nadu'),
  city('Vellore', 'Tamil Nadu'),
  city('Thanjavur', 'Tamil Nadu'),
  city('Nagercoil', 'Tamil Nadu'),
  city('Hosur', 'Tamil Nadu'),
  city('Tiruppur', 'Tamil Nadu'),
  city('Pondicherry', 'Puducherry'),
  city('Visakhapatnam', 'Andhra Pradesh', 'Vizag'),
  city('Vijayawada', 'Andhra Pradesh'),
  city('Mysuru', 'Karnataka'),
  city('Thiruvananthapuram', 'Kerala'),
  city('Kozhikode', 'Kerala'),
  city('Lucknow', 'Uttar Pradesh'),
  city('Kanpur', 'Uttar Pradesh'),
  city('Varanasi', 'Uttar Pradesh'),
  city('Agra', 'Uttar Pradesh'),
  city('Indore', 'Madhya Pradesh'),
  city('Nagpur', 'Maharashtra'),
  city('Vadodara', 'Gujarat'),
  city('Guwahati', 'Assam'),
  city('Patna', 'Bihar'),
  city('Bhubaneswar', 'Odisha'),
  city('Shimla', 'Himachal Pradesh'),
  city('Amritsar', 'Punjab'),
  city('Jodhpur', 'Rajasthan'),
  city('Udaipur', 'Rajasthan'),
];

/**
 * Script fonts ensure Kannada/Malayalam/etc. render correctly (Gabarito lacks Indic glyphs).
 * Glyph = first letter of the native language name (తెలుగు / ಕನ್ನಡ / മലയാളം).
 */
export const LANGUAGE_OPTIONS = [
  { id: 'English', label: 'English', glyph: 'A', glyphFont: undefined },
  { id: 'Hindi', label: 'Hindi', glyph: 'अ', glyphFont: 'NotoSansDevanagari-Regular' },
  { id: 'Tamil', label: 'Tamil', glyph: 'அ', glyphFont: 'NotoSansTamil-Regular' },
  { id: 'Telugu', label: 'Telugu', glyph: 'త', glyphFont: 'NotoSansTelugu-Regular' },
  { id: 'Kannada', label: 'Kannada', glyph: 'ಕ', glyphFont: 'NotoSansKannada-Regular' },
  { id: 'Malayalam', label: 'Malayalam', glyph: 'മ', glyphFont: 'NotoSansMalayalam-Regular' },
  { id: 'Marathi', label: 'Marathi', glyph: 'म', glyphFont: 'NotoSansDevanagari-Regular' },
  { id: 'Bengali', label: 'Bengali', glyph: 'অ', glyphFont: 'NotoSansBengali-Regular' },
  { id: 'Gujarati', label: 'Gujarati', glyph: 'અ', glyphFont: 'NotoSansGujarati-Regular' },
  { id: 'Punjabi', label: 'Punjabi', glyph: 'ਅ', glyphFont: 'NotoSansGurmukhi-Regular' },
  { id: 'Urdu', label: 'Urdu', glyph: 'ا', glyphFont: 'NotoNaskhArabic-Regular' },
  { id: 'Odia', label: 'Odia', glyph: 'ଅ', glyphFont: 'NotoSansOriya-Regular' },
];

export const RELIGION_OPTIONS = [
  { id: 'Hindu', label: 'Hindu', glyph: 'ॐ' },
  { id: 'Muslim', label: 'Muslim', glyph: '☪' },
  { id: 'Christian', label: 'Christian', glyph: '✝' },
  { id: 'Atheist', label: 'Atheist', glyph: '∅' },
  { id: 'Judaism', label: 'Judaism', glyph: '✡' },
  { id: 'Spiritual', label: 'Spiritual', glyph: '✧' },
  { id: 'Other', label: 'Other', glyph: '◇' },
  { id: 'Prefer not to say', label: 'Prefer not to say', glyph: '–' },
];

/** Full Handles interest catalog (category → options). */
export const INTEREST_CATEGORIES = [
  {
    id: 'music',
    label: 'Music & Entertainment',
    emoji: '🎵',
    options: [
      'Music', 'Singing', 'Dancing', 'Playing Instruments', 'Concerts', 'Live Music',
      'Karaoke', 'Hip-Hop', 'Classical Music', 'K-Pop', 'Bollywood Music', 'Tamil Music',
      'Indie Music', 'DJ & EDM', 'Podcasts',
    ],
  },
  {
    id: 'movies',
    label: 'Movies & TV',
    emoji: '🎬',
    options: [
      'Movies', 'Hollywood', 'Bollywood', 'Kollywood', 'Korean Dramas', 'Anime', 'Netflix',
      'Web Series', 'Documentaries', 'Comedy Shows', 'Horror Movies', 'Romantic Movies',
      'Thriller Movies', 'Reality Shows', 'Marvel & DC',
    ],
  },
  {
    id: 'sports',
    label: 'Sports & Fitness',
    emoji: '🏋️',
    options: [
      'Gym', 'Fitness', 'Yoga', 'Running', 'Walking', 'Cycling', 'Swimming', 'Cricket',
      'Football', 'Badminton', 'Basketball', 'Tennis', 'Volleyball', 'Hiking', 'Trekking',
      'Martial Arts', 'Zumba', 'Meditation', 'Pilates',
    ],
  },
  {
    id: 'food',
    label: 'Food & Drinks',
    emoji: '🍕',
    options: [
      'Cooking', 'Baking', 'Foodie', 'Street Food', 'Biryani', 'Desserts', 'Chocolate',
      'Ice Cream', 'Coffee', 'Tea', 'Bubble Tea', 'Pizza', 'Burgers', 'Fine Dining',
      'Trying New Restaurants', 'Café Hopping', 'Vegetarian Food', 'Non-Vegetarian Food',
      'Food Photography',
    ],
  },
  {
    id: 'travel',
    label: 'Travel & Adventure',
    emoji: '✈️',
    options: [
      'Travelling', 'Solo Travel', 'Road Trips', 'International Travel', 'Beach Vacations',
      'Mountain Trips', 'Backpacking', 'Camping', 'Adventure Sports', 'Scuba Diving',
      'Snorkelling', 'Nature Exploration', 'Exploring New Places', 'Wildlife Safari',
      'Photography Trips',
    ],
  },
  {
    id: 'arts',
    label: 'Arts & Creativity',
    emoji: '🎨',
    options: [
      'Photography', 'Videography', 'Painting', 'Drawing', 'Sketching', 'Graphic Design',
      'Fashion Design', 'Content Creation', 'Reels Creation', 'Blogging', 'Writing',
      'Poetry', 'Acting', 'Filmmaking', 'DIY Projects', 'Crafts',
    ],
  },
  {
    id: 'tech',
    label: 'Social Media & Technology',
    emoji: '📱',
    options: [
      'Instagram', 'YouTube', 'Reels', 'TikTok', 'Gaming', 'Mobile Gaming', 'PC Gaming',
      'Technology', 'AI & Gadgets', 'Coding', 'Startups', 'Entrepreneurship',
      'Digital Marketing', 'Affiliate Marketing', 'Social Media Trends',
    ],
  },
  {
    id: 'books',
    label: 'Books & Learning',
    emoji: '📚',
    options: [
      'Reading', 'Fiction', 'Non-Fiction', 'Novels', 'Self-Improvement', 'Personal Development',
      'Psychology', 'History', 'Philosophy', 'Learning Languages', 'Science', 'Business Books',
      'Audiobooks', 'Online Courses', 'General Knowledge',
    ],
  },
  {
    id: 'lifestyle',
    label: 'Lifestyle & Fashion',
    emoji: '👗',
    options: [
      'Fashion', 'Streetwear', 'Shopping', 'Sneakers', 'Luxury Brands', 'Skincare', 'Haircare',
      'Makeup', 'Beauty', 'Perfumes', 'Interior Design', 'Home Décor', 'Minimalism',
      'Luxury Lifestyle', 'Thrifting',
    ],
  },
  {
    id: 'gaming',
    label: 'Gaming & Entertainment',
    emoji: '🎮',
    options: [
      'PlayStation', 'Xbox', 'PC Gaming', 'Mobile Games', 'Esports', 'Board Games', 'Chess',
      'Puzzle Games', 'Online Multiplayer', 'Arcade Games', 'Carrom', 'Table Tennis',
    ],
  },
  {
    id: 'animals',
    label: 'Animals & Nature',
    emoji: '🐶',
    options: [
      'Dog Lover', 'Cat Lover', 'Pets', 'Animal Welfare', 'Gardening', 'Plants', 'Nature',
      'Bird Watching', 'Environmental Causes', 'Farming',
    ],
  },
  {
    id: 'social',
    label: 'Going Out & Socialising',
    emoji: '🥳',
    options: [
      'Partying', 'Nightlife', 'Clubbing', 'Café Hopping', 'Pub Nights', 'Shopping',
      'Road Trips', 'Brunch', 'Friends Hangouts', 'Social Events', 'Festivals', 'Live Events',
      'Exploring the City', 'Picnics', 'Date Nights',
    ],
  },
  {
    id: 'personality',
    label: 'Personality & Personal Interests',
    emoji: '❤️',
    options: [
      'Deep Conversations', 'Humour', 'Sarcasm', 'Intellectual Conversations', 'Self-Growth',
      'Spirituality', 'Mindfulness', 'Volunteering', 'Helping Others', 'Family Time',
      'Quality Time', 'Romantic Gestures', 'Trying New Things', 'Spontaneous Adventures',
      'Peaceful Lifestyle',
    ],
  },
  {
    id: 'relationships',
    label: 'Relationships & Experiences',
    emoji: '💑',
    options: [
      'Romantic Dates', 'Long Drives', 'Beach Walks', 'Sunset Watching', 'Stargazing',
      'Travelling Together', 'Cooking Together', 'Movie Nights', 'Late Night Conversations',
      'Exploring New Cafés', 'Trying New Experiences', 'Surprise Dates',
    ],
  },
  {
    id: 'cars',
    label: 'Cars & Vehicles',
    emoji: '🚗',
    options: [
      'Cars', 'Supercars', 'Bikes', 'Super Bikes', 'Car Modifications', 'Bike Rides',
      'Road Trips', 'Motorsports', 'Formula 1', 'Automobile Technology',
    ],
  },
  {
    id: 'weekend',
    label: 'Weekend Vibes',
    emoji: '🌙',
    options: ['Staying In', 'Going Out', 'Exploring'],
  },
  {
    id: 'entertainment',
    label: 'Entertainment',
    emoji: '😂',
    options: ['Memes', 'Stand-up Comedy', 'YouTube'],
  },
  {
    id: 'culture',
    label: 'Culture',
    emoji: '🎭',
    options: ['Festivals', 'Cultural Events', 'Art'],
  },
  {
    id: 'adventure',
    label: 'Adventure',
    emoji: '🪂',
    options: ['Skydiving', 'Trekking', 'Scuba Diving'],
  },
  {
    id: 'wellness',
    label: 'Wellness',
    emoji: '🧘',
    options: ['Meditation', 'Self-care', 'Yoga'],
  },
  {
    id: 'intellectual',
    label: 'Intellectual',
    emoji: '🧠',
    options: ['Debates', 'Science', 'Philosophy'],
  },
  {
    id: 'creativity',
    label: 'Creativity',
    emoji: '✨',
    options: ['Music Production', 'Editing', 'Design'],
  },
  {
    id: 'community',
    label: 'Community',
    emoji: '🤝',
    options: ['Volunteering', 'Animal Welfare', 'Social Causes'],
  },
];

/** Flat list kept for profile editors / fallbacks. */
export const INTEREST_OPTIONS = INTEREST_CATEGORIES.flatMap((c) => c.options).filter(
  (v, i, arr) => arr.indexOf(v) === i,
);
