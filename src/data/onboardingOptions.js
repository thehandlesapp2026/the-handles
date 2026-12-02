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

export const LANGUAGE_OPTIONS = [
  { id: 'English', label: 'English', glyph: 'A' },
  { id: 'Hindi', label: 'Hindi', glyph: 'अ' },
  { id: 'Tamil', label: 'Tamil', glyph: 'அ' },
  { id: 'Telugu', label: 'Telugu', glyph: 'అ' },
  { id: 'Kannada', label: 'Kannada', glyph: 'ಅ' },
  { id: 'Malayalam', label: 'Malayalam', glyph: 'അ' },
  { id: 'Marathi', label: 'Marathi', glyph: 'म' },
  { id: 'Bengali', label: 'Bengali', glyph: 'অ' },
  { id: 'Gujarati', label: 'Gujarati', glyph: 'અ' },
  { id: 'Punjabi', label: 'Punjabi', glyph: 'ਅ' },
  { id: 'Urdu', label: 'Urdu', glyph: 'ا' },
  { id: 'Odia', label: 'Odia', glyph: 'ଅ' },
];

export const RELIGION_OPTIONS = [
  { id: 'Hindu', label: 'Hindu', glyph: 'ॐ' },
  { id: 'Muslim', label: 'Muslim', glyph: '☪' },
  { id: 'Christian', label: 'Christian', glyph: '✝' },
  { id: 'Spiritual', label: 'Spiritual', glyph: '✧' },
  { id: 'Atheist', label: 'Atheist', glyph: '∅' },
  { id: 'Other', label: 'Other', glyph: '◇' },
  { id: 'Prefer not to say', label: 'Prefer not to say', glyph: '–' },
];

/** Figma signup chips — “Others+” is the custom-add chip in the wizard. */
export const INTEREST_OPTIONS = [
  'Music',
  'Fitness',
  'Cooking',
  'Movies',
  'Reading',
  'Outdoor',
  'Photography',
];
