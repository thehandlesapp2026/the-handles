import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import SPLASH_MARK_XML from '../assets/branding/splashMarkXml';
import { HANDLES_H, BLOB_5, BLOB_6 } from '../assets/figma/svgs';
import HandlesLockup from '../components/onboarding/HandlesLockup';
import { LOADING_MARK_ASPECT, LOADING_MARK_SIZE } from '../components/AppLoader';
import { resolveSessionRoute } from '../services/authService';
import { getAccessToken } from '../services/apiClient';
import {
  WELCOME_BRAND,
  welcomeBrandTop,
  welcomeLockupTop,
  welcomeMarkLeft,
} from '../theme/brandLayout';

const TEAL = '#00ABBB';
const LIGHT = '#FFFFFF';
const { height: SCREEN_H, width: SCREEN_W } = Dimensions.get('window');

/** Same H size as in-app AppLoader (large). */
const MARK_BIG = LOADING_MARK_SIZE;
const MARK_ASPECT = LOADING_MARK_ASPECT;
const MARK_H = MARK_BIG * MARK_ASPECT;
const RING = MARK_BIG * 0.28;

/**
 * Because RN `scale` pivots from the view center, convert a desired
 * top-left for the *scaled* mark into the layout top-left of the unscaled view.
 */
const layoutOriginForScaledMark = (visualLeft, visualTop, scale) => ({
  left: visualLeft - (MARK_BIG * (1 - scale)) / 2,
  top: visualTop - (MARK_H * (1 - scale)) / 2,
});

/**
 * Figma splash → logo docks into Welcome “Handles” header (or Discover).
 * Mark stays visible until the header lockup is fully in place — no hide gap.
 */
const SplashScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const routed = useRef(false);
  const sessionPromise = useRef(null);
  const targetRef = useRef('welcome');

  const [phase, setPhase] = useState('teal');
  const [dest, setDest] = useState('welcome');
  const [showLockup, setShowLockup] = useState(false);

  const pulse = useRef(new Animated.Value(0)).current;
  const markOpacity = useRef(new Animated.Value(0)).current;
  const fly = useRef(new Animated.Value(0)).current;
  const blobs = useRef(new Animated.Value(0)).current;
  const lockupOpacity = useRef(new Animated.Value(0)).current;
  const markFade = useRef(new Animated.Value(1)).current;

  const dx = useRef(new Animated.Value(0)).current;
  const dy = useRef(new Animated.Value(0)).current;
  const endScale = useRef(new Animated.Value(WELCOME_BRAND.markW / MARK_BIG)).current;

  const centerLeft = (SCREEN_W - MARK_BIG) / 2;
  const centerTop = SCREEN_H * 0.5 - MARK_H / 2;

  const ends = useMemo(() => {
    const welcomeScale = WELCOME_BRAND.markW / MARK_BIG;
    // Fly the H onto the mark slot of the centered Welcome wordmark (slightly lower).
    const welcomeVisualLeft = welcomeMarkLeft(SCREEN_W);
    const welcomeVisualTop = welcomeBrandTop(insets.top);
    const welcomeOrigin = layoutOriginForScaledMark(
      welcomeVisualLeft,
      welcomeVisualTop,
      welcomeScale,
    );

    const mainScale = 38 / MARK_BIG;
    const mainVisualLeft = 16;
    const mainVisualTop = insets.top + 12;
    const mainOrigin = layoutOriginForScaledMark(
      mainVisualLeft,
      mainVisualTop,
      mainScale,
    );

    return {
      welcome: {
        left: welcomeOrigin.left,
        top: welcomeOrigin.top,
        scale: welcomeScale,
        // Same Y as flyer dock + Welcome header — no offset mismatch.
        lockupTop: welcomeLockupTop(insets.top),
      },
      main: {
        left: mainOrigin.left,
        top: mainOrigin.top,
        scale: mainScale,
        lockupTop: mainVisualTop,
      },
    };
  }, [insets.top]);

  useEffect(() => {
    sessionPromise.current = (async () => {
      const token = await getAccessToken();
      if (!token) {
        targetRef.current = 'welcome';
        return { kind: 'welcome' };
      }
      const route = await resolveSessionRoute();
      if (route && (route.soft || route.name === 'MainTabs')) {
        targetRef.current = 'main';
        return { kind: 'main', route };
      }
      targetRef.current = 'other';
      return { kind: 'other', route };
    })();
  }, []);

  const goNext = useCallback(async () => {
    if (routed.current) return;
    routed.current = true;

    const resolved = (await sessionPromise.current) || { kind: 'welcome' };

    if (resolved.kind === 'main') {
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'MainTabs',
            state: {
              index: 0,
              routes: [
                {
                  name: 'Discover',
                  state: {
                    index: 0,
                    routes: [{ name: 'DiscoverHome', params: { fromSplash: true } }],
                  },
                },
              ],
            },
          },
        ],
      });
      return;
    }

    if (resolved.kind === 'other' && resolved.route?.name) {
      navigation.reset({
        index: 0,
        routes: [{ name: resolved.route.name, state: resolved.route.state }],
      });
      return;
    }

    navigation.replace('Welcome', { fromSplash: true });
  }, [navigation]);

  useEffect(() => {
    let cancelled = false;

    Animated.timing(markOpacity, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const splashOutOnce = () =>
      new Promise((resolve) => {
        pulse.setValue(0);
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(({ finished }) => resolve(finished));
      });

    const run = async () => {
      await new Promise((r) => setTimeout(r, 220));
      if (cancelled) return;
      await splashOutOnce();
      if (cancelled) return;
      await new Promise((r) => setTimeout(r, 140));
      if (cancelled) return;
      await splashOutOnce();
      if (cancelled) return;
      await new Promise((r) => setTimeout(r, 160));
      if (cancelled) return;

      await sessionPromise.current;
      if (cancelled) return;

      const kind = targetRef.current === 'main' ? 'main' : 'welcome';
      const end = ends[kind];
      setDest(kind);

      // Welcome: keep teal loading pulses only — hand off centered H to Welcome
      // frames 1→4 (no slow fly-to-top dock).
      if (kind === 'welcome') {
        setPhase('light');
        await new Promise((r) => setTimeout(r, 120));
        if (!cancelled) goNext();
        return;
      }

      setPhase('light');
      const settleEasing = Easing.bezier(0.22, 0.61, 0.16, 1);

      dx.setValue(end.left - centerLeft);
      dy.setValue(end.top - centerTop);
      endScale.setValue(end.scale);

      await new Promise((resolve) => {
        Animated.parallel([
          Animated.timing(fly, {
            toValue: 1,
            duration: 1400,
            easing: settleEasing,
            useNativeDriver: true,
          }),
          Animated.timing(blobs, {
            toValue: 0,
            duration: 900,
            easing: settleEasing,
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => resolve(finished));
      });
      if (cancelled) return;

      await new Promise((r) => setTimeout(r, 120));
      if (cancelled) return;

      markFade.setValue(0);
      setShowLockup(true);
      lockupOpacity.setValue(0);
      await new Promise((resolve) => {
        Animated.timing(lockupOpacity, {
          toValue: 1,
          duration: 360,
          easing: settleEasing,
          useNativeDriver: true,
        }).start(({ finished }) => resolve(finished));
      });
      if (cancelled) return;

      await new Promise((r) => setTimeout(r, 180));
      if (!cancelled) goNext();
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [
    blobs,
    centerLeft,
    centerTop,
    dx,
    dy,
    endScale,
    ends,
    fly,
    goNext,
    lockupOpacity,
    markFade,
    markOpacity,
    pulse,
  ]);

  const translateX = Animated.multiply(fly, dx);
  const translateY = Animated.multiply(fly, dy);
  const animatedScale = Animated.add(
    Animated.multiply(fly, Animated.subtract(endScale, 1)),
    1,
  );

  const nodes = [
    { x: MARK_BIG * 0.33, y: MARK_H * 0.2 },
    { x: MARK_BIG * 0.69, y: MARK_H * 0.78 },
  ];

  const bg = phase === 'teal' ? TEAL : LIGHT;
  const bar = phase === 'teal' ? 'light-content' : 'dark-content';
  const settledTop = dest === 'main' ? ends.main.lockupTop : ends.welcome.lockupTop;

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <StatusBar barStyle={bar} backgroundColor={bg} />

      {dest === 'welcome' ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.blobTop, { opacity: blobs }]}
          >
            <SvgXml xml={BLOB_5} width={360} height={250} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[styles.blobBottom, { opacity: blobs }]}
          >
            <SvgXml xml={BLOB_6} width={300} height={220} />
          </Animated.View>
        </>
      ) : null}

      {showLockup ? (
        <Animated.View
          style={[
            styles.settled,
            {
              top: settledTop,
              left: dest === 'main' ? 16 : 0,
              right: dest === 'main' ? undefined : 0,
              alignItems: dest === 'main' ? 'flex-start' : 'center',
              opacity: lockupOpacity,
            },
          ]}
        >
          {/* H only here — “andles” joins on Welcome (landing), not during loading. */}
          <HandlesLockup
            size={dest === 'main' ? 'header' : 'hero'}
            hideWord={dest === 'welcome'}
          />
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.flyer,
          {
            left: centerLeft,
            top: centerTop,
            opacity: Animated.multiply(markOpacity, markFade),
            transform: [
              { translateX },
              { translateY },
              { scale: animatedScale },
            ],
          },
        ]}
      >
        {phase === 'teal'
          ? nodes.map((origin, index) => (
              <Animated.View
                key={`ring-${index}`}
                style={[
                  styles.ring,
                  {
                    left: origin.x - RING / 2,
                    top: origin.y - RING / 2,
                    opacity: pulse.interpolate({
                      inputRange: [0, 0.2, 0.65, 1],
                      outputRange: [0, 0.5, 0.18, 0],
                    }),
                    transform: [
                      {
                        scale: pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.4, 7.2],
                        }),
                      },
                    ],
                  },
                ]}
              />
            ))
          : null}

        <SvgXml
          xml={phase === 'teal' ? SPLASH_MARK_XML : HANDLES_H}
          width={MARK_BIG}
          height={MARK_H}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  blobTop: {
    position: 'absolute',
    top: -40,
    left: -70,
  },
  blobBottom: {
    position: 'absolute',
    bottom: -40,
    left: -180,
  },
  flyer: {
    position: 'absolute',
    width: MARK_BIG,
    height: MARK_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  settled: {
    position: 'absolute',
    zIndex: 2,
  },
});

export default SplashScreen;
