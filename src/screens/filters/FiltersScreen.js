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
import Geolocation from '@react-native-community/geolocation';
import {
  CalendarDays,
  Check,
  MapPin,
  RotateCcw,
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
import { getMyProfile, patchDiscoverySettings, updateMyProfile } from '../../services/profileService';
import { API_ORIGIN } from '../../services/apiClient';
import { coordsForCity } from '../../data/indiaCityCoords';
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
import { FilterRangeSlider, FilterSlider } from '../../components/filters/FilterTrack';

const TEAL = ACCENT;
const BORDER = '#EAEAEA';
const LOCATION_RATIONALE = {
  title: 'Allow location',
  message:
    'Handles needs your location to center the map and show people near you.',
  buttonPositive: 'Allow',
  buttonNegative: 'Not now',
};
const TEXT = '#242424';
const MUTED = '#858585';
const ICON = 20;
const STROKE = 1.8;

const DISTANCE_MIN = 0;
const DISTANCE_MAX = 100;
const AGE_MIN = 18;
const AGE_MAX = 60;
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
    originLat: filters?.originLat == null || filters?.originLat === '' ? null : Number(filters.originLat),
    originLng: filters?.originLng == null || filters?.originLng === '' ? null : Number(filters.originLng),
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
  const [formError, setFormError] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locNote, setLocNote] = useState('');
  const snapshotRef = useRef(fingerprint(DEFAULT_FILTERS));
  const userIdRef = useRef('');
  const gpsOkRef = useRef(false);
  const selectFromGpsRef = useRef(async () => {});
  const [mePhoto, setMePhoto] = useState('');
  const [mapCoord, setMapCoord] = useState(null);
  const [mapZoom, setMapZoom] = useState(12);
  const mePlaceRef = useRef({ city: '', lat: null, lng: null });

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
      const lat = Number(profile?.lat);
      const lng = Number(profile?.lng);
      mePlaceRef.current = {
        city: String(profile?.city || '').trim(),
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
      };
      const km = Math.min(DISTANCE_MAX, Math.max(DISTANCE_MIN, Number(next.distanceKm) || 0));
      const ageMin = Math.min(AGE_MAX - 1, Math.max(AGE_MIN, Number(next.ageMin) || AGE_MIN));
      const ageMax = Math.min(AGE_MAX, Math.max(ageMin + 1, Number(next.ageMax) || AGE_MAX));
      const clamped = { ...next, distanceKm: km, ageMin, ageMax };
      setFilters(clamped);
      setCityQuery(clamped.city || '');
      snapshotRef.current = fingerprint(clamped);
      const pin =
        Number.isFinite(Number(next.originLat)) && Number.isFinite(Number(next.originLng))
          ? { lat: Number(next.originLat), lng: Number(next.originLng) }
          : coordsForCity(next.city) ||
            (Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null) ||
            coordsForCity(profile?.city);
      if (pin) pushPinToMap(pin.lat, pin.lng, next.city ? 12 : 14);
      const already = await hasLocationAlready();
      if (already) {
        await selectFromGpsRef.current({ openSettingsIfBlocked: false, quiet: true });
      }
    })();
  }, []);

  const patch = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const selectCity = (name) => {
    const next = String(name || '').trim();
    setCityQuery(next);
    setLocNote('');
    const pin = coordsForCity(next);
    setFilters((prev) => ({
      ...prev,
      city: next,
      originLat: pin ? pin.lat : next ? prev.originLat : gpsOkRef.current ? prev.originLat : null,
      originLng: pin ? pin.lng : next ? prev.originLng : gpsOkRef.current ? prev.originLng : null,
    }));
    if (pin) pushPinToMap(pin.lat, pin.lng, 12);
  };

  const pushPinToMap = (lat, lng, zoom = 12) => {
    setMapCoord({ lat: Number(lat), lng: Number(lng) });
    if (zoom) setMapZoom(Number(zoom) || 12);
  };

  const promptEnableInSettings = () => {
    Alert.alert(
      'Turn on location',
      'Location is off for Handles. Enable it in Settings to use your current place, or pick a city instead.',
      [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ],
    );
  };

  const applyCoords = async (lat, lng, { note, zoom = 14 } = {}) => {
    pushPinToMap(lat, lng, zoom);
    setFilters((prev) => ({ ...prev, originLat: Number(lat), originLng: Number(lng) }));
    updateMyProfile({ lat: Number(lat), lng: Number(lng) }).catch(() => {});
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
        setCityQuery(name);
        setFilters((prev) => ({
          ...prev,
          city: name,
          originLat: Number(lat),
          originLng: Number(lng),
        }));
        setLocNote(note || `Selected ${name}`);
      } else {
        setLocNote(note || 'Location updated. Type or pick a city if you want a city filter.');
      }
    } catch (_) {
      setLocNote(note || 'Location updated. Type or pick a city if you want a city filter.');
    }
  };

  const hasLocationAlready = async () => {
    if (Platform.OS === 'android') {
      const fine = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      const coarse = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      );
      return Boolean(fine || coarse);
    }
    try {
      const status = await Geolocation.requestAuthorization?.('whenInUse');
      if (status == null) return true;
      return (
        status === 'granted' ||
        status === 'authorized' ||
        status === 'authorizedWhenInUse' ||
        status === 'authorizedAlways'
      );
    } catch (_) {
      return false;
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

  const selectFromGps = async ({ openSettingsIfBlocked = true, quiet = false } = {}) => {
    if (!quiet) {
      setLocating(true);
      setLocNote('Finding your current location…');
    }
    try {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        locationProvider: 'auto',
      });
      const { granted, blocked } = await ensureLocationPermission();
      if (!granted) {
        gpsOkRef.current = false;
        if (quiet) return;
        setLocNote(
          blocked
            ? 'Location is off. Enable it in Settings, or pick a city below.'
            : 'Location not allowed. Pick a city below, or allow location to use where you are.',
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
      if (!quiet) {
        setLocNote('Could not read GPS. Check that location is on, or pick a city.');
      }
    } finally {
      if (!quiet) setLocating(false);
    }
  };
  selectFromGpsRef.current = selectFromGps;

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim();
    if (!q) return [];
    return INDIA_CITIES.filter((c) => cityMatchesQuery(c, q)).slice(0, 12);
  }, [cityQuery]);

  const ageLabel = `${filters.ageMin}–${filters.ageMax}`;
  const resolvedDistance = Math.min(
    DISTANCE_MAX,
    Math.max(DISTANCE_MIN, Number(filters.distanceKm) || 0),
  );

  const reset = useCallback(() => {
    gpsOkRef.current = false;
    setFilters({
      ...DEFAULT_FILTERS,
      distanceKm: 100,
      ageMin: AGE_MIN,
      ageMax: AGE_MAX,
    });
    setFormError('');
    setCityQuery('');
    setLocNote('');
    const place = mePlaceRef.current;
    const pin =
      (Number.isFinite(place.lat) && Number.isFinite(place.lng)
        ? { lat: place.lat, lng: place.lng }
        : null) || coordsForCity(place.city);
    if (pin) pushPinToMap(pin.lat, pin.lng, 12);
    else setMapCoord(null);
  }, []);

  const apply = async () => {
    if (saving) return;
    const km = Math.min(DISTANCE_MAX, Math.max(DISTANCE_MIN, Number(filters.distanceKm) || 0));
    const ageMin = Math.min(AGE_MAX - 1, Math.max(AGE_MIN, Number(filters.ageMin) || AGE_MIN));
    const ageMax = Math.min(AGE_MAX, Math.max(ageMin + 1, Number(filters.ageMax) || AGE_MAX));
    const nextDraft = { ...filters, distanceKm: km || 1, ageMin, ageMax };
    setSaving(true);
    setFormError('');
    try {
      const next = await saveDiscoverFilters(nextDraft, userIdRef.current);
      await patchDiscoverySettings({
        ageMin: next.ageMin,
        ageMax: next.ageMax,
        ageDealbreaker: next.ageDealbreaker,
        distanceKm: next.distanceKm,
        gender: next.gender,
        hopingToMeet: next.hopingToMeet,
        intention: next.intention,
        drinking: next.drinking,
        smoking: next.smoking,
        religion: next.religion,
        sexuality: next.sexuality,
        languages: next.languages,
        city: next.city,
        education: next.education,
        occupation: next.occupation,
        originLat: next.originLat,
        originLng: next.originLng,
      }).catch(() => {});
      snapshotRef.current = fingerprint(next);
      route.params?.onApply?.(next);
      navigation.goBack();
    } catch (error) {
      setFormError(error?.response?.data?.message || 'Could not save filters. Try again.');
    } finally {
      setSaving(false);
    }
  };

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
          nestedScrollEnabled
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
            <FilterSlider
              min={DISTANCE_MIN}
              max={DISTANCE_MAX}
              value={resolvedDistance}
              suffix=" km"
              onChange={(km) => patch('distanceKm', km)}
            />

            <AppText style={[styles.sectionLabel, styles.sectionGap]}>Location</AppText>
            <AppText style={styles.hint}>
              Your current location is shown on the map. Use the button below to refresh it, or pick a city.
            </AppText>
            {mapCoord ? (
              <FilterLocationMap
                lat={mapCoord.lat}
                lng={mapCoord.lng}
                zoom={mapZoom}
                photo={mePhoto}
              />
            ) : (
              <AppText style={styles.hint}>
                Use current location or pick a city to show it on the map.
              </AppText>
            )}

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
            <FilterRangeSlider
              min={AGE_MIN}
              max={AGE_MAX}
              low={Math.min(AGE_MAX - 1, Math.max(AGE_MIN, Number(filters.ageMin) || AGE_MIN))}
              high={Math.min(
                AGE_MAX,
                Math.max(
                  (Number(filters.ageMin) || AGE_MIN) + 1,
                  Number(filters.ageMax) || AGE_MAX,
                ),
              )}
              onChange={(ageMin, ageMax) =>
                setFilters((prev) => ({ ...prev, ageMin, ageMax }))
              }
            />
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
                  ? filters.hopingToMeet[0]
                  : filters.gender && filters.gender !== 'preferred'
                    ? filters.gender
                    : 'preferred'
              }
              onChange={(picked) => {
                const id = String(picked || 'preferred');
                setFilters((prev) => ({
                  ...prev,
                  hopingToMeet: id === 'preferred' ? [] : [id],
                  gender: id === 'preferred' ? 'preferred' : id,
                }));
              }}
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
