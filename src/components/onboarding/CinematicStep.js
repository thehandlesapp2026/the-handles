import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Geolocation from '@react-native-community/geolocation';
import AppLoader from '../AppLoader';
import AppText from '../AppText';
import SelectionGrid from './SelectionGrid';
import BirthdayPicker from './BirthdayPicker';
import HeightPicker from './HeightPicker';
import InterestPicker from './InterestPicker';
import { IconBack, IconEye, IconEyeOff } from '../icons/SvgIcon';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { ACCENT, CANVAS, INK } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import HandlesLockup from './HandlesLockup';
import { DEFAULT_COUNTRY, findCountryByDial } from '../../constants/countryDialCodes';

const SCREEN = '#FFFFFF';
const TEAL = '#00ABBB';
const PROGRESS_FILL = '#00717C';
const PROGRESS_RAIL = '#AFAFAF';
const FIELD_LINE = '#CECECE';
const PLACEHOLDER = '#CFCFCF';
const INK_DARK = '#1C1C1C';

const ProgressTrack = ({ progress = 0 }) => {
  const width = useRef(new Animated.Value(Math.max(0.08, progress))).current;

  useEffect(() => {
    Animated.timing(width, {
      toValue: Math.max(0.08, Math.min(1, progress)),
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, width]);

  return (
    <View style={styles.trackWrap} accessibilityRole="progressbar">
      <View style={styles.trackRail}>
        <Animated.View
          style={[
            styles.trackFill,
            {
              width: width.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
};

const haversineKm = (a, b) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/** Approximate city centers for nearest-city pick. */
const CITY_COORDS = {
  Mumbai: { lat: 19.076, lon: 72.8777 },
  Delhi: { lat: 28.6139, lon: 77.209 },
  Bengaluru: { lat: 12.9716, lon: 77.5946 },
  Chennai: { lat: 13.0827, lon: 80.2707 },
  Hyderabad: { lat: 17.385, lon: 78.4867 },
  Kolkata: { lat: 22.5726, lon: 88.3639 },
  Pune: { lat: 18.5204, lon: 73.8567 },
  Ahmedabad: { lat: 23.0225, lon: 72.5714 },
  Jaipur: { lat: 26.9124, lon: 75.7873 },
  Kochi: { lat: 9.9312, lon: 76.2673 },
  Goa: { lat: 15.2993, lon: 74.124 },
  Chandigarh: { lat: 30.7333, lon: 76.7794 },
  Coimbatore: { lat: 11.0168, lon: 76.9558 },
  Madurai: { lat: 9.9252, lon: 78.1198 },
  Tiruchirappalli: { lat: 10.7905, lon: 78.7047 },
  Salem: { lat: 11.6643, lon: 78.146 },
  Tirunelveli: { lat: 8.7139, lon: 77.7567 },
  Erode: { lat: 11.341, lon: 77.7172 },
  Vellore: { lat: 12.9165, lon: 79.1325 },
  Thoothukudi: { lat: 8.7642, lon: 78.1348 },
  Thanjavur: { lat: 10.787, lon: 79.1378 },
  Nagercoil: { lat: 8.1833, lon: 77.4119 },
  Hosur: { lat: 12.7409, lon: 77.8253 },
  Tiruppur: { lat: 11.1085, lon: 77.3411 },
  Pondicherry: { lat: 11.9416, lon: 79.8083 },
  Lucknow: { lat: 26.8467, lon: 80.9462 },
  Kanpur: { lat: 26.4499, lon: 80.3319 },
  Varanasi: { lat: 25.3176, lon: 82.9739 },
  Indore: { lat: 22.7196, lon: 75.8577 },
  Bhopal: { lat: 23.2599, lon: 77.4126 },
  Nagpur: { lat: 21.1458, lon: 79.0882 },
  Surat: { lat: 21.1702, lon: 72.8311 },
  Vadodara: { lat: 22.3072, lon: 73.1812 },
  Visakhapatnam: { lat: 17.6868, lon: 83.2185 },
  Vijayawada: { lat: 16.5062, lon: 80.648 },
  Mysuru: { lat: 12.2958, lon: 76.6394 },
  Mangaluru: { lat: 12.9141, lon: 74.856 },
  Thiruvananthapuram: { lat: 8.5241, lon: 76.9366 },
  Kozhikode: { lat: 11.2588, lon: 75.7804 },
  Guwahati: { lat: 26.1445, lon: 91.7362 },
  Patna: { lat: 25.5941, lon: 85.1376 },
  Bhubaneswar: { lat: 20.2961, lon: 85.8245 },
  Ranchi: { lat: 23.3441, lon: 85.3096 },
  Raipur: { lat: 21.2514, lon: 81.6296 },
  Dehradun: { lat: 30.3165, lon: 78.0322 },
  Shimla: { lat: 31.1048, lon: 77.1734 },
  Amritsar: { lat: 31.634, lon: 74.8723 },
  Ludhiana: { lat: 30.901, lon: 75.8573 },
  Jodhpur: { lat: 26.2389, lon: 73.0243 },
  Udaipur: { lat: 24.5854, lon: 73.7125 },
  Agra: { lat: 27.1767, lon: 78.0081 },
};

/** White-theme signup step — glyph grids, symbol cards, unboxed lists. */
const CinematicStep = ({
  title,
  subtitle,
  fieldLabel,
  stepIndex = 0,
  stepCount = 0,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  multiline = false,
  secureTextEntry = false,
  choices,
  selectedChoice,
  onSelectChoice,
  multiSelect = false,
  interestMode = false,
  selectedChoices = [],
  onToggleChoice,
  allowCustomChoice = false,
  customChoiceLabel = 'Others+',
  onAddCustomChoice,
  gridOptions,
  gridMulti = false,
  gridColumns = 2,
  gridCompact = false,
  gridRows = false,
  selectedGrid,
  onSelectGrid,
  extraAfterGrid = null,
  preferNotLabel,
  onPreferNot,
  cityMode = false,
  dateValue,
  onChangeDate,
  heightMode = false,
  heightValue,
  onChangeHeight,
  phoneMode = false,
  dialCode = DEFAULT_COUNTRY.dial,
  onChangeDialCode,
  onOpenCountryPicker,
  onBack,
  onContinue,
  onSkip,
  skipLabel = 'Skip',
  continueLabel = 'Continue',
  canContinue = true,
  loading = false,
  footer = null,
}) => {
  const insets = useSafeAreaInsets();
  const keyboardH = useKeyboardHeight();
  const enter = useRef(new Animated.Value(0)).current;
  const progress = stepCount > 0 ? (stepIndex + 1) / stepCount : 0;
  const [cityQuery, setCityQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locNote, setLocNote] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [dialDraft, setDialDraft] = useState(String(dialCode || DEFAULT_COUNTRY.dial));
  const [addingCustom, setAddingCustom] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [inputFocused, setInputFocused] = useState(false);

  useEffect(() => {
    setDialDraft(String(dialCode || DEFAULT_COUNTRY.dial));
  }, [dialCode]);

  const activeCountry = useMemo(() => findCountryByDial(dialDraft), [dialDraft]);

  useEffect(() => {
    setPasswordVisible(false);
  }, [title]);

  useEffect(() => {
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, title]);

  useEffect(() => {
    setLocNote('');
    if (cityMode && typeof selectedGrid === 'string' && selectedGrid) {
      setCityQuery(selectedGrid);
    } else if (cityMode) {
      setCityQuery('');
    }
  }, [title, cityMode, selectedGrid]);

  const translateY = enter.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  const filteredCities = useMemo(() => {
    if (!cityMode || !gridOptions) return gridOptions;
    const q = cityQuery.trim().toLowerCase();
    if (!q) return gridOptions;
    return gridOptions.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        String(c.state || '')
          .toLowerCase()
          .includes(q) ||
        String(c.id || '')
          .toLowerCase()
          .includes(q),
    );
  }, [cityMode, cityQuery, gridOptions]);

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

    const result = await PermissionsAndroid.requestMultiple([fine, coarse]);
    return (
      result[fine] === PermissionsAndroid.RESULTS.GRANTED ||
      result[coarse] === PermissionsAndroid.RESULTS.GRANTED
    );
  };

  const pickNearest = (here, labelHint = '') => {
    const hint = String(labelHint || '').toLowerCase();
    if (hint) {
      const byName = gridOptions.find((c) => {
        const label = c.label.toLowerCase();
        const id = String(c.id || '').toLowerCase();
        return (
          hint.includes(label) ||
          label.includes(hint) ||
          hint.includes(id) ||
          id.includes(hint) ||
          (id === 'visakhapatnam' && hint.includes('vizag')) ||
          (id === 'tiruchirappalli' && (hint.includes('trichy') || hint.includes('tiruchi'))) ||
          (id === 'pondicherry' && hint.includes('puducherry'))
        );
      });
      if (byName) {
        onSelectGrid?.(byName);
        setCityQuery(byName.label);
        setLocNote(`Selected ${byName.label} from your GPS location`);
        return;
      }
    }

    let best = null;
    let bestDist = Infinity;
    gridOptions.forEach((option) => {
      const coords = CITY_COORDS[option.id];
      if (!coords) return;
      const dist = haversineKm(here, coords);
      if (dist < bestDist) {
        bestDist = dist;
        best = option;
      }
    });
    if (best) {
      onSelectGrid?.(best);
      setCityQuery(best.label);
      setLocNote(`Selected ${best.label} (≈${Math.round(bestDist)} km away)`);
      return;
    }
    if (hint) {
      const pretty = hint.replace(/\b\w/g, (m) => m.toUpperCase());
      onSelectGrid?.({ id: pretty, label: pretty, state: '' });
      setCityQuery(pretty);
      setLocNote(`Using GPS city: ${pretty}`);
      return;
    }
    setLocNote('Could not match a nearby city. Type your city name.');
  };

  const applyCityText = (text) => {
    setCityQuery(text);
    setLocNote('');
    const name = text.trim();
    if (!name) {
      onSelectGrid?.({ id: '', label: '', state: '' });
      return;
    }
    const existing = gridOptions?.find(
      (c) => c.label.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      onSelectGrid?.(existing);
      return;
    }
    onSelectGrid?.({ id: name, label: name, state: '' });
  };

  const readPosition = (options) =>
    new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(resolve, reject, options);
    });

  const selectNearestCity = async () => {
    if (!gridOptions?.length) return;
    setLocating(true);
    setLocNote('Requesting location permission…');
    try {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        locationProvider: 'auto',
      });

      await new Promise((resolve) => {
        Geolocation.requestAuthorization(
          () => resolve(true),
          () => resolve(false),
        );
      });

      const ok = await ensureLocationPermission();
      if (!ok) {
        setLocNote('Location permission denied. Allow location in Settings, or enter a city.');
        return;
      }

      // Network/coarse first (works indoors), then GPS fine.
      setLocNote('Getting your location…');
      let position;
      try {
        position = await readPosition({
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 60000,
        });
      } catch (_) {
        setLocNote('Refining with GPS…');
        position = await readPosition({
          enableHighAccuracy: true,
          timeout: 25000,
          maximumAge: 0,
        });
      }

      const here = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
      };

      let placeHint = '';
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${here.lat}&lon=${here.lon}`,
          { headers: { 'User-Agent': 'HandlesApp/1.0' } },
        );
        const place = await response.json();
        placeHint =
          place?.address?.city ||
          place?.address?.town ||
          place?.address?.village ||
          place?.address?.county ||
          place?.address?.state_district ||
          place?.name ||
          '';
      } catch (_) {
        // Reverse geocode is best-effort; haversine still works.
      }

      pickNearest(here, placeHint);
    } catch (error) {
      const code = error?.code;
      if (code === 1) {
        setLocNote('Location permission denied. Allow location for Handles, then try again.');
      } else if (code === 2) {
        setLocNote('Turn on Location / GPS in phone settings, then try again.');
      } else if (code === 3) {
        setLocNote('Location timed out. Turn on Location, go outdoors, or type your city.');
      } else {
        setLocNote(error?.message || 'GPS unavailable. Enter your city name.');
      }
    } finally {
      setLocating(false);
    }
  };

  const bottomPad =
    Math.max(insets.bottom, 12) +
    (keyboardH > 0 ? Math.max(0, keyboardH - insets.bottom) : 0);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={SCREEN} />

      <View style={[styles.shell, { paddingBottom: bottomPad }]}>
        <View style={styles.topBar}>
          <Pressable onPress={onBack} hitSlop={12} style={[styles.sideSlot, styles.sideStart]}>
            <IconBack color="#424242" size={24} />
          </Pressable>
          <View style={styles.brandLockup} pointerEvents="none">
            <HandlesLockup size="signup" />
          </View>
          {onSkip ? (
            <Pressable
              onPress={onSkip}
              hitSlop={10}
              style={[styles.sideSlot, styles.sideEnd, styles.sideSlotWide]}
            >
              <AppText style={styles.skip} numberOfLines={1}>
                {skipLabel}
              </AppText>
            </Pressable>
          ) : (
            <View style={styles.sideSlot} />
          )}
        </View>
        {stepCount > 0 ? (
          <View style={styles.progressRow}>
            <ProgressTrack progress={progress} />
            <AppText style={styles.percent}>{`${Math.round(progress * 100)}%`}</AppText>
          </View>
        ) : null}

        <ScrollView
          style={styles.body}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollBody}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <Animated.View style={{ opacity: enter, transform: [{ translateY }] }}>
            <AppText
              align="center"
              style={[styles.title, subtitle ? styles.titleWithSubtitle : null]}
            >
              {title}
            </AppText>
            {subtitle ? (
              <AppText align="center" style={styles.subtitle}>
                {subtitle}
              </AppText>
            ) : null}

            {cityMode ? (
              <View style={styles.cityTools}>
                <View style={styles.fieldShell}>
                  <View style={styles.fieldBox}>
                    <TextInput
                      value={cityQuery}
                      onChangeText={applyCityText}
                      placeholder="Chennai"
                      placeholderTextColor={PLACEHOLDER}
                      autoCapitalize="words"
                      returnKeyType="done"
                      selectionColor={TEAL}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.fieldNotch} pointerEvents="none">
                    <AppText style={styles.fieldLabel}>City</AppText>
                  </View>
                </View>
                <Pressable
                  onPress={selectNearestCity}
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
                {locNote ? (
                  <AppText align="center" style={styles.locNote}>
                    {locNote}
                  </AppText>
                ) : null}
              </View>
            ) : null}

            {dateValue !== undefined ? (
              <BirthdayPicker value={dateValue} onChange={onChangeDate} />
            ) : gridOptions ? (
              <View>
                <SelectionGrid
                  options={cityMode ? filteredCities || [] : gridOptions}
                  selected={selectedGrid}
                  multi={gridMulti}
                  columns={gridColumns}
                  compact={gridCompact}
                  rows={gridRows}
                  onSelect={(option) => {
                    if (cityMode) {
                      setCityQuery(option.label);
                      setLocNote('');
                    }
                    onSelectGrid?.(option);
                  }}
                />
                {extraAfterGrid}
                {preferNotLabel ? (
                  <Pressable
                    onPress={onPreferNot}
                    style={styles.preferNotBtn}
                    hitSlop={8}
                  >
                    <AppText
                      align="center"
                      style={[
                        styles.preferNotText,
                        selectedGrid === preferNotLabel && styles.preferNotTextActive,
                      ]}
                    >
                      {preferNotLabel}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            ) : choices && multiSelect && interestMode ? (
              <InterestPicker
                selected={selectedChoices}
                onToggle={onToggleChoice}
                allowCustom={allowCustomChoice}
                onAddCustom={onAddCustomChoice}
              />
            ) : choices && multiSelect ? (
              <View style={styles.chips}>
                {[
                  ...choices,
                  ...selectedChoices.filter((c) => !choices.includes(c)),
                ].map((choice) => {
                  const active = selectedChoices.includes(choice);
                  return (
                    <Pressable
                      key={choice}
                      onPress={() => onToggleChoice?.(choice)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <AppText
                        color={active ? CANVAS : INK}
                        style={styles.chipText}
                      >
                        {choice}
                      </AppText>
                    </Pressable>
                  );
                })}
                {allowCustomChoice ? (
                  addingCustom ? (
                    <View style={styles.chipAddField}>
                      <TextInput
                        value={customDraft}
                        onChangeText={setCustomDraft}
                        placeholder="Your talent"
                        placeholderTextColor={PLACEHOLDER}
                        autoFocus
                        maxLength={24}
                        selectionColor={TEAL}
                        style={styles.chipAddInput}
                        onSubmitEditing={() => {
                          const next = customDraft.trim();
                          if (!next) return;
                          onAddCustomChoice?.(next);
                          setCustomDraft('');
                          setAddingCustom(false);
                        }}
                      />
                      <Pressable
                        onPress={() => {
                          const next = customDraft.trim();
                          if (next) onAddCustomChoice?.(next);
                          setCustomDraft('');
                          setAddingCustom(false);
                        }}
                        style={styles.chipAddConfirm}
                      >
                        <AppText style={styles.chipAddConfirmText}>Add</AppText>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => setAddingCustom(true)}
                      style={styles.chipAdd}
                    >
                      <AppText style={styles.chipAddText}>{customChoiceLabel}</AppText>
                    </Pressable>
                  )
                ) : null}
              </View>
            ) : choices ? (
              <View style={styles.listWrap}>
                <View style={styles.list}>
                  {choices.map((choice, i) => {
                    const active = selectedChoice === choice;
                    return (
                      <Pressable
                        key={choice}
                        onPress={() => onSelectChoice?.(choice)}
                        style={[
                          styles.listRow,
                          i === choices.length - 1 && styles.listRowLast,
                        ]}
                      >
                        <AppText
                          color={INK}
                          style={[styles.listText, active && styles.listTextActive]}
                        >
                          {choice}
                        </AppText>
                        <View
                          style={[styles.radio, active && styles.radioActive]}
                        >
                          {active ? <View style={styles.radioDot} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : heightMode ? (
              <HeightPicker value={heightValue} onChange={onChangeHeight} />
            ) : phoneMode ? (
              <View style={styles.phoneFieldShell}>
                <View style={styles.phoneFieldBox}>
                  <Pressable
                    onPress={() => onOpenCountryPicker?.()}
                    style={styles.phoneCountry}
                    accessibilityRole="button"
                    accessibilityLabel="Choose country code"
                  >
                    <AppText style={styles.flagEmoji}>{activeCountry.flag}</AppText>
                    <AppText style={styles.phoneDial}>
                      {`(${dialDraft || activeCountry.dial})`}
                    </AppText>
                    <AppText style={styles.phoneCaret}>▾</AppText>
                  </Pressable>
                  <TextInput
                    value={value}
                    onChangeText={(text) => {
                      const maxLen = activeCountry.code === 'IN' ? 10 : 15;
                      onChangeText?.(text.replace(/\D/g, '').slice(0, maxLen));
                    }}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    placeholder={placeholder || '123456789'}
                    placeholderTextColor={PLACEHOLDER}
                    keyboardType="phone-pad"
                    autoCapitalize="none"
                    autoFocus
                    maxLength={activeCountry.code === 'IN' ? 10 : 15}
                    selectionColor={TEAL}
                    style={styles.phoneInput}
                  />
                </View>
                <View style={styles.phoneNotch} pointerEvents="none">
                  <AppText style={styles.phoneLabel}>
                    {fieldLabel || 'Mobile Number'}
                  </AppText>
                </View>
              </View>
            ) : (
              <View style={styles.fieldShell}>
                <View
                  style={[
                    styles.fieldBox,
                    multiline && styles.fieldBoxMulti,
                    secureTextEntry && styles.fieldBoxSecure,
                  ]}
                >
                  <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    placeholder={placeholder}
                    placeholderTextColor={PLACEHOLDER}
                    keyboardType={keyboardType}
                    autoCapitalize={autoCapitalize}
                    autoFocus
                    multiline={multiline}
                    secureTextEntry={secureTextEntry && !passwordVisible}
                    selectionColor={TEAL}
                    style={[styles.input, multiline && styles.inputMulti]}
                  />
                  {secureTextEntry ? (
                    <Pressable
                      onPress={() => setPasswordVisible((v) => !v)}
                      hitSlop={10}
                      style={styles.eyeBtn}
                      accessibilityRole="button"
                      accessibilityLabel={
                        passwordVisible ? 'Hide password' : 'Show password'
                      }
                    >
                      {passwordVisible ? (
                        <IconEyeOff color="#5F5F5F" size={22} />
                      ) : (
                        <IconEye color="#5F5F5F" size={22} />
                      )}
                    </Pressable>
                  ) : null}
                </View>
                {fieldLabel ? (
                  <View style={styles.fieldNotch} pointerEvents="none">
                    <AppText style={styles.fieldLabel}>{fieldLabel}</AppText>
                  </View>
                ) : null}
              </View>
            )}
          </Animated.View>
        </ScrollView>

        <Pressable
          disabled={!canContinue || loading}
          onPress={onContinue}
          style={({ pressed }) => [
            styles.cta,
            canContinue && !loading ? styles.ctaFilled : styles.ctaOutline,
            { opacity: pressed && canContinue ? 0.88 : 1 },
          ]}
        >
          <AppText
            align="center"
            style={[
              styles.ctaText,
              canContinue && !loading ? styles.ctaTextFilled : styles.ctaTextOutline,
            ]}
          >
            {loading ? 'Saving…' : continueLabel}
          </AppText>
        </Pressable>
        {inputFocused || keyboardH > 0 ? null : footer}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SCREEN },
  shell: { flex: 1, backgroundColor: SCREEN, paddingHorizontal: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    minHeight: 60,
  },
  sideSlot: {
    minWidth: 44,
    height: 40,
    justifyContent: 'center',
  },
  sideSlotWide: {
    minWidth: 72,
    paddingLeft: 8,
  },
  sideStart: {
    alignItems: 'flex-start',
  },
  sideEnd: {
    alignItems: 'flex-end',
  },
  brandLockup: {
    position: 'absolute',
    left: 56,
    right: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: {
    color: '#424242',
    fontSize: 16,
    lineHeight: 20,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    letterSpacing: -0.06 * 16,
    flexShrink: 0,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 8,
  },
  percent: {
    color: '#424242',
    fontSize: 12,
    lineHeight: 14,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    minWidth: 28,
    textAlign: 'right',
    textTransform: 'capitalize',
  },
  trackWrap: {
    flex: 1,
  },
  trackRail: {
    height: 6,
    borderRadius: 6,
    backgroundColor: PROGRESS_RAIL,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: PROGRESS_FILL,
  },
  body: { flex: 1 },
  scrollBody: { flexGrow: 1, paddingBottom: 20, paddingTop: 28 },
  preferNotBtn: {
    marginTop: 18,
    marginBottom: 8,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  preferNotText: {
    color: '#5F5F5F',
    fontSize: 16,
    lineHeight: 20,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
  },
  preferNotTextActive: {
    color: TEAL,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  title: {
    letterSpacing: -0.4,
    marginBottom: 28,
    fontSize: 34,
    lineHeight: 41,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    color: INK_DARK,
    textAlign: 'center',
  },
  titleWithSubtitle: {
    marginBottom: 12,
  },
  subtitle: {
    marginBottom: 36,
    fontSize: 16,
    lineHeight: 19,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    color: '#5F5F5F',
    letterSpacing: -0.06 * 16,
    textAlign: 'center',
  },
  cityTools: {
    marginBottom: 18,
    gap: 10,
  },
  locateBtn: {
    minHeight: 48,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2FBFC',
  },
  locateText: {
    color: TEAL,
    fontSize: 15,
    fontWeight: '600',
  },
  locNote: {
    color: '#5F5F5F',
    fontSize: 13,
  },
  fieldShell: {
    marginTop: 4,
  },
  fieldBox: {
    borderWidth: 1.6,
    borderColor: FIELD_LINE,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 16,
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  fieldBoxMulti: {
    minHeight: 120,
  },
  fieldNotch: {
    position: 'absolute',
    top: -10,
    left: 28,
    backgroundColor: SCREEN,
    paddingHorizontal: 8,
  },
  fieldLabel: {
    color: '#A1A1A1',
    fontSize: 16,
    fontFamily: BrandFont.label,
    fontWeight: '500',
    lineHeight: 24,
  },
  input: {
    paddingVertical: 0,
    fontSize: 20,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    color: INK_DARK,
    letterSpacing: -0.06 * 20,
  },
  phoneFieldShell: {
    marginTop: 8,
    position: 'relative',
  },
  phoneFieldBox: {
    borderWidth: 1.6,
    borderColor: FIELD_LINE,
    borderRadius: 20,
    minHeight: 72,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  phoneCountry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingRight: 4,
  },
  phoneDial: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: BrandFont.ui,
    fontWeight: '500',
    color: INK_DARK,
  },
  phoneCaret: {
    fontSize: 12,
    color: '#1C1C1C',
    marginTop: 1,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: 20,
    lineHeight: 24,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '400',
    color: INK_DARK,
    letterSpacing: -0.06 * 20,
  },
  phoneNotch: {
    position: 'absolute',
    top: -10,
    left: 24,
    backgroundColor: SCREEN,
    paddingHorizontal: 8,
  },
  phoneLabel: {
    color: '#A1A1A1',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: BrandFont.label,
    fontWeight: '500',
  },
  inputMulti: {
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 16,
    lineHeight: 22,
  },
  listWrap: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 4,
  },
  list: {
    marginTop: 6,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#D0D0D0',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D0D0D0',
  },
  listRowLast: {},
  listText: {
    fontSize: 18,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    letterSpacing: -0.2,
    flex: 1,
    paddingRight: 16,
    color: INK_DARK,
    textAlign: 'left',
  },
  listTextActive: {
    fontWeight: '600',
    color: INK_DARK,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#B0B0B0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  radioActive: {
    borderColor: TEAL,
    backgroundColor: 'transparent',
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: TEAL,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#F1F5F6',
  },
  chipActive: {
    backgroundColor: ACCENT,
  },
  chipAdd: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#F1F5F6',
  },
  chipAddText: {
    color: INK_DARK,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    fontSize: 15,
  },
  chipAddField: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 160,
    maxWidth: '100%',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: TEAL,
    backgroundColor: '#FFFFFF',
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
    gap: 6,
  },
  chipAddInput: {
    flex: 1,
    minWidth: 90,
    fontSize: 15,
    fontWeight: '600',
    color: INK_DARK,
    paddingVertical: 8,
  },
  chipAddConfirm: {
    backgroundColor: TEAL,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipAddConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  flagEmoji: {
    fontSize: 18,
    lineHeight: 22,
  },
  fieldBoxSecure: {
    paddingRight: 48,
    position: 'relative',
  },
  eyeBtn: {
    position: 'absolute',
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  chipText: {
    fontWeight: '600',
    fontSize: 15,
  },
  cta: {
    height: 59,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  ctaFilled: {
    backgroundColor: INK_DARK,
  },
  ctaOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C7C7C7',
  },
  ctaText: {
    fontSize: 18,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    lineHeight: 22,
    textTransform: 'capitalize',
  },
  ctaTextFilled: {
    color: '#FFFFFF',
  },
  ctaTextOutline: {
    color: INK_DARK,
  },
});

export default CinematicStep;
