import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import {
  CalendarDays,
  Check,
  Circle,
  CircleCheck,
  MapPin,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
} from 'lucide-react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import AppLoader from '../../components/AppLoader';
import {
  DEFAULT_FILTERS,
  loadFilterForm,
  saveDiscoverFilters,
} from '../../services/discoverFilters';
import { getMyProfile } from '../../services/profileService';
import { API_ORIGIN } from '../../services/apiClient';
import {
  INDIA_CITIES,
  LANGUAGE_OPTIONS,
  MEET_OPTIONS,
  RELIGION_OPTIONS,
  SEXUALITY_OPTIONS,
} from '../../data/onboardingOptions';
import { BrandFont } from '../../theme/fonts';
import { ACCENT } from '../../theme/brand';
import FilterLocationMap from '../../components/filters/FilterLocationMap';

const TEAL = ACCENT;
const BORDER = '#EAEAEA';
const MUMBAI = { lat: 19.076, lng: 72.8777, city: 'Mumbai', zoom: 12 };
const LOCATION_RATIONALE = {
  title: 'Allow location',
  message:
    'Handles needs your location to center the map and show people near you. You can still browse Mumbai if you decline.',
  buttonPositive: 'Allow',
  buttonNegative: 'Not now',
};
const TEXT = '#242424';
const MUTED = '#858585';
const ICON = 20;
const STROKE = 1.8;

const DISTANCES = [10, 25, 50, 100, 150, 200];
const AGE_PRESETS = [
  { label: '18–25', min: 18, max: 25 },
  { label: '22–35', min: 22, max: 35 },
  { label: '25–40', min: 25, max: 40 },
  { label: '30–50', min: 30, max: 50 },
  { label: '18–55', min: 18, max: 55 },
];
const HOPING_TO_MEET = [
  { id: 'preferred', label: 'My preference' },
  ...MEET_OPTIONS,
];
const INTENTIONS = [
  'Any',
  'Life partner',
  'Long-term relationship',
  'Short - term',
  'Figuring it out',
  'New friends',
];
const LIFESTYLE = ['Any', 'Yes', 'Sometimes', 'No', 'Prefer not to say'];
const ANY = { id: 'Any', label: 'Any' };

const fingerprint = (filters) =>
  JSON.stringify({
    distanceKm: Number(filters?.distanceKm) || 0,
    ageMin: Number(filters?.ageMin) || 0,
    ageMax: Number(filters?.ageMax) || 0,
    gender: filters?.gender || '',
    hopingToMeet: Array.isArray(filters?.hopingToMeet)
      ? [...filters.hopingToMeet].sort()
      : [],
    intention: filters?.intention || '',
    drinking: filters?.drinking || '',
    smoking: filters?.smoking || '',
    religion: filters?.religion || '',
    sexuality: filters?.sexuality || '',
    languages: Array.isArray(filters?.languages) ? [...filters.languages].sort() : [],
    city: String(filters?.city || '').trim(),
    education: String(filters?.education || '').trim(),
    occupation: String(filters?.occupation || '').trim(),
  });

const ChipRow = ({ options, value, onChange, multi = false }) => (
  <View style={styles.rowWrap}>
    {options.map((item) => {
      const id = typeof item === 'string' ? item : item.id;
      const label = typeof item === 'string' ? item : item.label;
      const active = multi
        ? Array.isArray(value) && value.includes(id)
        : value === id;
      return (
        <Pressable
          key={id}
          onPress={() => {
            if (!multi) {
              onChange(id);
              return;
            }
            const set = new Set(Array.isArray(value) ? value : []);
            if (set.has(id)) set.delete(id);
            else set.add(id);
            onChange([...set]);
          }}
          style={[styles.chip, active && styles.chipOn]}
        >
          <AppText style={[styles.chipText, active && styles.chipTextOn]}>{label}</AppText>
        </Pressable>
      );
    })}
  </View>
);

const SectionLabel = ({ icon: Icon, children }) => (
  <View style={styles.sectionHead}>
    {Icon ? <Icon size={ICON} color={TEAL} strokeWidth={STROKE} /> : null}
    <AppText style={styles.sectionLabel}>{children}</AppText>
  </View>
);

const cityMatchesQuery = (city, query) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  return (
    city.label.toLowerCase().includes(q) ||
    String(city.state || '').toLowerCase().includes(q) ||
    String(city.id || '').toLowerCase().includes(q)
  );
};

const matchCityName = (hint) => {
  const q = String(hint || '').toLowerCase();
  if (!q) return null;
  return (
    INDIA_CITIES.find((c) => {
      const label = c.label.toLowerCase();
      const id = String(c.id || '').toLowerCase();
      return (
        q.includes(label) ||
        label.includes(q) ||
        q.includes(id) ||
        id.includes(q)
      );
    }) || null
  );
};

const resolvePhotoUrl = (raw) => {
  if (raw && typeof raw === 'object') {
    raw = raw.url || raw.uri || raw.path || '';
  }
  const url = String(raw || '').trim();
  if (!url) return '';
  if (/^(https?:|data:|file:|content:)/i.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  if (url.startsWith('/')) return `${String(API_ORIGIN || '').replace(/\/$/, '')}${url}`;
  return url;
};

const cityFromNominatim = (address = {}) =>
  address.city ||
  address.town ||
  address.village ||
  address.county ||
  address.state_district ||
  address.state ||
  '';

const FiltersScreen = ({ navigation, route }) => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [saving, setSaving] = useState(false);
  const [customKm, setCustomKm] = useState('');
  const [kmError, setKmError] = useState('');
  const [formError, setFormError] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locNote, setLocNote] = useState('');
  const snapshotRef = useRef(fingerprint(DEFAULT_FILTERS));
  const userIdRef = useRef('');
  const askedThisFocusRef = useRef(false);
  const gpsOkRef = useRef(false);
  const selectFromGpsRef = useRef(async () => {});
  const [mePhoto, setMePhoto] = useState('');
  const [mapCoord, setMapCoord] = useState({ lat: MUMBAI.lat, lng: MUMBAI.lng });
  const [mapZoom, setMapZoom] = useState(MUMBAI.zoom);

  useEffect(() => {
    (async () => {
      const profile = await getMyProfile().catch(() => null);
      userIdRef.current = String(profile?.userId || profile?.id || '');
      const photo =
        (Array.isArray(profile?.photos) && profile.photos.find(Boolean)) ||
        profile?.photo ||
        profile?.avatar ||
        '';
      setMePhoto(resolvePhotoUrl(photo));
      const next = await loadFilterForm(profile);
      setFilters(next);
      setCityQuery(next.city || '');
      snapshotRef.current = fingerprint(next);
      if (!DISTANCES.includes(next.distanceKm)) {
        setCustomKm(String(next.distanceKm || ''));
      }
    })();
  }, []);

  const patch = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const selectCity = (name) => {
    const next = String(name || '').trim();
    setCityQuery(next);
    setLocNote('');
    patch('city', next);
  };

  const pushPinToMap = (lat, lng, zoom = 12) => {
    setMapCoord({ lat: Number(lat), lng: Number(lng) });
    if (zoom) setMapZoom(Number(zoom) || 12);
  };

  const showMumbaiDefault = (note) => {
    pushPinToMap(MUMBAI.lat, MUMBAI.lng, MUMBAI.zoom);
    setFilters((prev) => {
      if (String(prev.city || '').trim()) return prev;
      setCityQuery(MUMBAI.city);
      return { ...prev, city: MUMBAI.city };
    });
    if (note) setLocNote(note);
  };

  const promptEnableInSettings = () => {
    Alert.alert(
      'Turn on location',
      'Location is off for Handles. Enable it in Settings to use your current place, or keep Mumbai as the default.',
      [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ],
    );
  };

  const applyCoords = async (lat, lng, { note, zoom = 14 } = {}) => {
    pushPinToMap(lat, lng, zoom);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': 'HandlesApp/1.0' } },
      );
      const place = await response.json();
      const hint = cityFromNominatim(place?.address) || place?.name || '';
      const matched = matchCityName(hint);
      const name = matched?.label || hint;
      if (name) {
        selectCity(name);
        setLocNote(note || `Selected ${name}`);
      } else {
        setLocNote('Could not match a city. Type or pick one below.');
      }
    } catch (_) {
      setLocNote('Could not read that pin. Type or pick a city.');
    }
  };

  const ensureLocationPermission = async () => {
    if (Platform.OS === 'ios') {
      try {
        const status = await Geolocation.requestAuthorization?.('whenInUse');
        const ok =
          status == null ||
          status === 'granted' ||
          status === 'authorized' ||
          status === 'authorizedWhenInUse' ||
          status === 'authorizedAlways';
        return { granted: Boolean(ok), blocked: status === 'denied' || status === 'restricted' };
      } catch (_) {
        return { granted: true, blocked: false };
      }
    }
    if (Platform.OS !== 'android') return { granted: true, blocked: false };
    const fine = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
    const coarse = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;
    const alreadyFine = await PermissionsAndroid.check(fine);
    const alreadyCoarse = await PermissionsAndroid.check(coarse);
    if (alreadyFine || alreadyCoarse) return { granted: true, blocked: false };

    const fineResult = await PermissionsAndroid.request(fine, LOCATION_RATIONALE);
    if (fineResult === PermissionsAndroid.RESULTS.GRANTED) {
      return { granted: true, blocked: false };
    }
    const coarseResult = await PermissionsAndroid.request(coarse, LOCATION_RATIONALE);
    if (coarseResult === PermissionsAndroid.RESULTS.GRANTED) {
      return { granted: true, blocked: false };
    }
    const blocked =
      fineResult === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
      coarseResult === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
    return { granted: false, blocked };
  };

  const selectFromGps = async ({ openSettingsIfBlocked = true } = {}) => {
    showMumbaiDefault();
    setLocating(true);
    setLocNote('Allow location to use where you are…');
    try {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        locationProvider: 'auto',
      });
      const { granted, blocked } = await ensureLocationPermission();
      if (!granted) {
        gpsOkRef.current = false;
        showMumbaiDefault(
          blocked
            ? 'Location is off. Showing Mumbai. Enable it in Settings to use your place.'
            : 'Location not allowed. Showing Mumbai until you allow it.',
        );
        if (blocked && openSettingsIfBlocked) promptEnableInSettings();
        return;
      }
      const position = await new Promise((resolve, reject) => {
        Geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 60000,
        });
      });
      gpsOkRef.current = true;
      await applyCoords(position.coords.latitude, position.coords.longitude, {
        note: 'Using your live location on the map',
        zoom: 15,
      });
    } catch (_) {
      gpsOkRef.current = false;
      showMumbaiDefault('Could not read GPS. Showing Mumbai. You can tap the map or pick a city.');
    } finally {
      setLocating(false);
    }
  };
  selectFromGpsRef.current = selectFromGps;

  useFocusEffect(
    useCallback(() => {
      askedThisFocusRef.current = false;
      const kick = () => {
        if (askedThisFocusRef.current) return;
        askedThisFocusRef.current = true;
        selectFromGpsRef.current({ openSettingsIfBlocked: true });
      };
      kick();
    }, []),
  );

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim();
    const rows = INDIA_CITIES.filter((c) => cityMatchesQuery(c, q));
    return (q ? rows : INDIA_CITIES).slice(0, 18);
  }, [cityQuery]);

  const ageLabel =
    AGE_PRESETS.find((row) => row.min === filters.ageMin && row.max === filters.ageMax)?.label ||
    `${filters.ageMin}–${filters.ageMax}`;

  const parsedCustomKm = useMemo(() => {
    const raw = String(customKm).trim();
    if (!raw) return null;
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n)) return { error: 'Enter a number between 1 and 500 km.' };
    if (n < 1 || n > 500) return { error: 'Distance must be between 1 and 500 km.' };
    return { km: n };
  }, [customKm]);

  const resolvedDistance = parsedCustomKm?.km || filters.distanceKm;

  const commitCustomKm = () => {
    if (!String(customKm).trim()) {
      setKmError('');
      return filters.distanceKm;
    }
    if (parsedCustomKm?.error) {
      setKmError(parsedCustomKm.error);
      return null;
    }
    const km = parsedCustomKm.km;
    patch('distanceKm', km);
    setCustomKm(String(km));
    setKmError('');
    return km;
  };

  const reset = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
    setCustomKm('');
    setKmError('');
    setFormError('');
    setCityQuery('');
    setLocNote('');
  }, []);

  const apply = async () => {
    if (saving) return;
    const km = commitCustomKm();
    if (km == null) return;
    const nextDraft = { ...filters, distanceKm: km };
    if (fingerprint(nextDraft) === snapshotRef.current) {
      navigation.goBack();
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const next = await saveDiscoverFilters(nextDraft, userIdRef.current);
      snapshotRef.current = fingerprint(next);
      route.params?.onApply?.(next);
      navigation.goBack();
    } catch (error) {
      setFormError(error?.response?.data?.message || 'Could not save filters. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const presetDistance = DISTANCES.includes(filters.distanceKm) && !String(customKm).trim();

  return (
    <InkScaffold
      title="Filters"
      onBack={() => navigation.goBack()}
      right={
        <Pressable onPress={reset} hitSlop={12} accessibilityLabel="Reset filters">
          <RotateCcw size={ICON} color={MUTED} strokeWidth={STROKE} />
        </Pressable>
      }
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.intro}>
            <SlidersHorizontal size={ICON} color={TEAL} strokeWidth={STROKE} />
            <View style={styles.introCopy}>
              <AppText style={styles.headline}>Your preferences</AppText>
              <AppText style={styles.copy}>
                Match the same details people share when they register. Apply to refresh Discover.
              </AppText>
            </View>
          </View>

          <View style={styles.card}>
            <SectionLabel icon={MapPin}>Distance · {resolvedDistance} km</SectionLabel>
            <View style={styles.distanceGrid}>
              {DISTANCES.map((km) => {
                const active = presetDistance && filters.distanceKm === km;
                return (
                  <Pressable
                    key={km}
                    onPress={() => {
                      patch('distanceKm', km);
                      setCustomKm('');
                      setKmError('');
                    }}
                    style={[styles.distanceChip, active && styles.distanceChipOn]}
                  >
                    <AppText style={[styles.distanceText, active && styles.distanceTextOn]}>
                      {km} km
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.customHead}>
              <Ruler size={ICON} color={TEAL} strokeWidth={STROKE} />
              <AppText style={styles.customLabel}>Custom distance (1–500 km)</AppText>
            </View>
            <TextInput
              value={customKm}
              onChangeText={(text) => {
                const digits = String(text).replace(/[^\d]/g, '');
                setCustomKm(digits);
                setKmError('');
              }}
              onBlur={commitCustomKm}
              onSubmitEditing={commitCustomKm}
              keyboardType="number-pad"
              placeholder="e.g. 80"
              placeholderTextColor={MUTED}
              style={[styles.input, kmError ? styles.inputError : null]}
            />
            {kmError ? <AppText style={styles.error}>{kmError}</AppText> : null}

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Location</AppText>
            <AppText style={styles.hint}>
              Your current location is shown on the map. Use the button below to refresh it, or pick a city.
            </AppText>
            <FilterLocationMap
              lat={mapCoord.lat}
              lng={mapCoord.lng}
              zoom={mapZoom}
              photo={mePhoto}
            />

            <View style={styles.fieldShell}>
              <View style={styles.fieldBox}>
                <TextInput
                  value={cityQuery}
                  onChangeText={(text) => {
                    setCityQuery(text);
                    patch('city', text.trim());
                    setLocNote('');
                  }}
                  placeholder="Chennai"
                  placeholderTextColor={MUTED}
                  autoCapitalize="words"
                  style={styles.cityInput}
                />
              </View>
              <View style={styles.fieldNotch} pointerEvents="none">
                <AppText style={styles.fieldLabel}>City</AppText>
              </View>
            </View>

            <Pressable
              onPress={selectFromGps}
              disabled={locating}
              style={({ pressed }) => [
                styles.locateBtn,
                { opacity: pressed || locating ? 0.75 : 1 },
              ]}
            >
              {locating ? (
                <AppLoader size="small" style={{ padding: 0 }} />
              ) : (
                <AppText style={styles.locateText}>Use Current Location</AppText>
              )}
            </Pressable>
            {locNote ? <AppText style={styles.locNote}>{locNote}</AppText> : null}

            <View style={styles.rowWrap}>
              <Pressable
                onPress={() => selectCity('')}
                style={[styles.chip, !filters.city && styles.chipOn]}
              >
                <AppText style={[styles.chipText, !filters.city && styles.chipTextOn]}>
                  Any city
                </AppText>
              </Pressable>
              {filteredCities.map((city) => {
                const active =
                  String(filters.city).toLowerCase() === city.label.toLowerCase() ||
                  String(filters.city).toLowerCase() === city.id.toLowerCase();
                return (
                  <Pressable
                    key={city.id}
                    onPress={() => selectCity(city.label)}
                    style={[styles.chip, active && styles.chipOn]}
                  >
                    <AppText style={[styles.chipText, active && styles.chipTextOn]}>
                      {city.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <SectionLabel icon={CalendarDays}>Age range · {ageLabel}</SectionLabel>
            {AGE_PRESETS.map((row) => {
              const active = filters.ageMin === row.min && filters.ageMax === row.max;
              return (
                <Pressable
                  key={row.label}
                  onPress={() =>
                    setFilters((prev) => ({ ...prev, ageMin: row.min, ageMax: row.max }))
                  }
                  style={styles.listRow}
                >
                  <AppText style={[styles.rowLabel, active && styles.rowLabelOn]}>
                    {row.label}
                  </AppText>
                  {active ? (
                    <CircleCheck size={22} color={TEAL} strokeWidth={STROKE} />
                  ) : (
                    <Circle size={22} color={MUTED} strokeWidth={STROKE} />
                  )}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.card}>
            <AppText style={styles.sectionLabel}>Hoping to meet</AppText>
            <AppText style={styles.hint}>
              Defaults to who you said you want to date. Change this only if you want to narrow Discover.
            </AppText>
            <ChipRow
              options={HOPING_TO_MEET}
              value={
                filters.hopingToMeet?.length
                  ? filters.hopingToMeet
                  : filters.gender && filters.gender !== 'preferred'
                    ? [filters.gender]
                    : ['preferred']
              }
              onChange={(next) => {
                const list = Array.isArray(next) ? next : [next];
                const picked = list.includes('Everyone')
                  ? ['Everyone']
                  : list.includes('preferred') && list[list.length - 1] === 'preferred'
                    ? ['preferred']
                    : list.filter((id) => id !== 'preferred' && id !== 'Everyone');
                patch('hopingToMeet', picked[0] === 'preferred' ? [] : picked);
                patch(
                  'gender',
                  !picked.length || picked[0] === 'preferred'
                    ? 'preferred'
                    : picked[0] === 'Everyone'
                      ? 'Everyone'
                      : picked.length === 1
                        ? picked[0]
                        : 'preferred',
                );
              }}
              multi
            />
          </View>

          <View style={styles.card}>
            <AppText style={styles.sectionLabel}>Relationship intentions</AppText>
            <ChipRow
              options={INTENTIONS}
              value={filters.intention}
              onChange={(v) => patch('intention', v)}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Drinking</AppText>
            <ChipRow
              options={LIFESTYLE}
              value={filters.drinking}
              onChange={(v) => patch('drinking', v)}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Smoking</AppText>
            <ChipRow
              options={LIFESTYLE}
              value={filters.smoking}
              onChange={(v) => patch('smoking', v)}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Religion</AppText>
            <ChipRow
              options={[ANY, ...RELIGION_OPTIONS]}
              value={filters.religion}
              onChange={(v) => patch('religion', v)}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Sexual orientation</AppText>
            <ChipRow
              options={[ANY, ...SEXUALITY_OPTIONS]}
              value={filters.sexuality}
              onChange={(v) => patch('sexuality', v)}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Languages</AppText>
            <AppText style={styles.hint}>Leave empty for any language.</AppText>
            <ChipRow
              options={LANGUAGE_OPTIONS}
              value={filters.languages}
              onChange={(v) => patch('languages', v)}
              multi
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Work</AppText>
            <TextInput
              value={filters.occupation}
              onChangeText={(v) => patch('occupation', v)}
              placeholder="Any job"
              placeholderTextColor={MUTED}
              style={styles.input}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>College</AppText>
            <TextInput
              value={filters.education}
              onChangeText={(v) => patch('education', v)}
              placeholder="Any college"
              placeholderTextColor={MUTED}
              style={styles.input}
            />
          </View>

          {formError ? <AppText style={styles.error}>{formError}</AppText> : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [
              styles.cta,
              { opacity: pressed || saving ? 0.88 : 1 },
            ]}
            onPress={apply}
            disabled={saving}
          >
            <Check size={20} color="#FFFFFF" strokeWidth={2} />
            <AppText style={styles.ctaText}>
              {saving ? 'Saving…' : 'Apply Filters'}
            </AppText>
          </Pressable>
          <AppText style={styles.footerHint}>
            {resolvedDistance} km · {ageLabel}
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 20 },
  intro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 20,
    marginTop: 4,
  },
  introCopy: { flex: 1 },
  headline: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    color: TEXT,
    fontFamily: BrandFont.ui,
    letterSpacing: -0.4,
  },
  copy: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: MUTED,
    letterSpacing: 0.3,
    fontFamily: BrandFont.ui,
    textTransform: 'uppercase',
  },
  sectionGap: { marginTop: 18 },
  hint: {
    marginTop: 8,
    marginBottom: 6,
    fontSize: 13,
    color: MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  distanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  distanceChip: {
    width: '31%',
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceChipOn: {
    backgroundColor: TEAL,
    borderColor: TEAL,
  },
  distanceText: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT,
    fontFamily: BrandFont.ui,
  },
  distanceTextOn: { color: '#FFFFFF' },
  customHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
  },
  customLabel: {
    fontSize: 14,
    color: TEXT,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
  },
  chipOn: { backgroundColor: TEAL, borderColor: TEAL },
  chipText: {
    color: TEXT,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  chipTextOn: { color: '#FFFFFF' },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: TEXT,
    backgroundColor: '#FFFFFF',
    fontFamily: BrandFont.uiRegular,
  },
  inputError: { borderColor: '#E4574C' },
  error: {
    marginTop: 8,
    fontSize: 13,
    color: '#E4574C',
    fontFamily: BrandFont.uiRegular,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  rowLabel: {
    fontSize: 16,
    color: TEXT,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  rowLabelOn: { color: TEAL },
  footer: {
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  cta: {
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  footerHint: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 13,
    color: MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  mapShell: {
    height: 210,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BORDER,
    marginTop: 8,
    backgroundColor: '#F4FBFC',
  },
  map: { flex: 1, backgroundColor: 'transparent' },
  fieldShell: { marginTop: 14, position: 'relative' },
  fieldBox: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  cityInput: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: TEXT,
    fontFamily: BrandFont.uiRegular,
  },
  fieldNotch: {
    position: 'absolute',
    left: 14,
    top: -8,
    paddingHorizontal: 6,
    backgroundColor: '#FFFFFF',
  },
  fieldLabel: {
    fontSize: 12,
    color: MUTED,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  locateBtn: {
    marginTop: 12,
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locateText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  locNote: {
    marginTop: 8,
    fontSize: 13,
    color: MUTED,
    textAlign: 'center',
    fontFamily: BrandFont.uiRegular,
  },
});

export default FiltersScreen;
