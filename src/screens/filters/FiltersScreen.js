import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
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
import {
  INDIA_CITIES,
  LANGUAGE_OPTIONS,
  MEET_OPTIONS,
  RELIGION_OPTIONS,
  SEXUALITY_OPTIONS,
} from '../../data/onboardingOptions';
import { BrandFont } from '../../theme/fonts';
import { ACCENT } from '../../theme/brand';

const TEAL = ACCENT;
const BORDER = '#EAEAEA';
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

const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{height:100%;margin:0;padding:0;background:#f4fbfc} .leaflet-control-attribution{font-size:9px}</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var map = L.map('map',{zoomControl:true}).setView([20.5937,78.9629],5);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OSM'}).addTo(map);
var marker;
function pin(lat,lng,zoom){
  if(!lat||!lng) return;
  if(marker) marker.setLatLng([lat,lng]);
  else marker = L.marker([lat,lng]).addTo(map);
  map.setView([lat,lng], zoom||12);
}
function handle(ev){
  try{
    var d = JSON.parse(ev.data);
    if(d && d.lat && d.lng) pin(d.lat,d.lng,d.zoom||12);
  }catch(e){}
}
map.on('click', function(e){
  pin(e.latlng.lat,e.latlng.lng,13);
  if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({lat:e.latlng.lat,lng:e.latlng.lng}));
});
document.addEventListener('message', handle);
window.addEventListener('message', handle);
</script>
</body>
</html>`;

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
  const mapRef = useRef(null);
  const userIdRef = useRef('');

  useEffect(() => {
    (async () => {
      const profile = await getMyProfile().catch(() => null);
      userIdRef.current = String(profile?.userId || profile?.id || '');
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

  const pushPinToMap = (lat, lng) => {
    mapRef.current?.injectJavaScript(
      `pin(${Number(lat)},${Number(lng)},12); true;`,
    );
  };

  const applyCoords = async (lat, lng, { note } = {}) => {
    pushPinToMap(lat, lng);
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
      Geolocation.requestAuthorization?.('whenInUse');
      return true;
    }
    if (Platform.OS !== 'android') return true;
    const fine = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
    const coarse = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;
    const alreadyFine = await PermissionsAndroid.check(fine);
    const alreadyCoarse = await PermissionsAndroid.check(coarse);
    if (alreadyFine || alreadyCoarse) return true;
    const granted = await PermissionsAndroid.requestMultiple([fine, coarse]);
    return (
      granted[fine] === PermissionsAndroid.RESULTS.GRANTED ||
      granted[coarse] === PermissionsAndroid.RESULTS.GRANTED
    );
  };

  const selectFromGps = async () => {
    setLocating(true);
    setLocNote('Requesting location…');
    try {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        locationProvider: 'auto',
      });
      const ok = await ensureLocationPermission();
      if (!ok) {
        setLocNote('Location permission denied. Pick a city below.');
        return;
      }
      const position = await new Promise((resolve, reject) => {
        Geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 60000,
        });
      });
      await applyCoords(position.coords.latitude, position.coords.longitude, {
        note: 'Using your current location',
      });
    } catch (_) {
      setLocNote('GPS unavailable. Pick a city or tap the map.');
    } finally {
      setLocating(false);
    }
  };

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
            <AppText style={styles.hint}>Tap the map or pick a city the same way as signup.</AppText>
            <View style={styles.mapShell}>
              <WebView
                ref={mapRef}
                originWhitelist={['*']}
                source={{ html: MAP_HTML }}
                style={styles.map}
                javaScriptEnabled
                scrollEnabled={false}
                onMessage={(event) => {
                  try {
                    const data = JSON.parse(event.nativeEvent.data || '{}');
                    if (data.lat && data.lng) applyCoords(data.lat, data.lng);
                  } catch (_) {
                    /* ignore */
                  }
                }}
              />
            </View>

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
                <AppText style={styles.locateText}>Select your location</AppText>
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
