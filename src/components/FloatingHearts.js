import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { IconHeart } from './icons/SvgIcon';

const HEART_RED = '#FF2D55';

const HEARTS = [
  { size: 28, x: -36, delay: 0, drift: -18, duration: 980 },
  { size: 42, x: 8, delay: 60, drift: 10, duration: 1100 },
  { size: 22, x: 40, delay: 120, drift: 28, duration: 900 },
  { size: 34, x: -10, delay: 180, drift: -8, duration: 1050 },
  { size: 18, x: 52, delay: 220, drift: 36, duration: 860 },
  { size: 26, x: -48, delay: 90, drift: -30, duration: 1000 },
  { size: 20, x: 28, delay: 150, drift: 16, duration: 920 },
];

/**
 * Rising semi-transparent hearts (Figma like animation).
 * Use overlay to render above modals/sheets.
 */
const FloatingHearts = ({ active, onDone, overlay = false }) => {
  const anims = useMemo(
    () =>
      HEARTS.map(() => ({
        t: new Animated.Value(0),
      })),
    [],
  );
  const doneRef = useRef(false);

  useEffect(() => {
    if (!active) {
      anims.forEach((row) => row.t.setValue(0));
      doneRef.current = false;
      return undefined;
    }

    doneRef.current = false;
    const runners = HEARTS.map((cfg, i) =>
      Animated.sequence([
        Animated.delay(cfg.delay),
        Animated.timing(anims[i].t, {
          toValue: 1,
          duration: cfg.duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );

    Animated.parallel(runners).start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
    });

    return undefined;
  }, [active, anims, onDone]);

  const content = !active ? null : (
    <View pointerEvents="none" style={overlay ? styles.modalHost : styles.host}>
      {HEARTS.map((cfg, i) => {
        const t = anims[i].t;
        return (
          <Animated.View
            key={`fh-${i}`}
            style={[
              styles.heart,
              {
                left: '50%',
                marginLeft: cfg.x,
                opacity: t.interpolate({
                  inputRange: [0, 0.15, 0.7, 1],
                  outputRange: [0, 0.95, 0.55, 0],
                }),
                transform: [
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -240],
                    }),
                  },
                  {
                    translateX: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, cfg.drift],
                    }),
                  },
                  {
                    scale: t.interpolate({
                      inputRange: [0, 0.3, 1],
                      outputRange: [0.35, 1.1, 0.8],
                    }),
                  },
                  {
                    rotate: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['-12deg', `${cfg.drift > 0 ? 14 : -16}deg`],
                    }),
                  },
                ],
              },
            ]}
          >
            <IconHeart color={HEART_RED} size={cfg.size} filled />
          </Animated.View>
        );
      })}
    </View>
  );

  if (overlay) {
    return (
      <Modal
        visible={Boolean(active)}
        transparent
        animationType="none"
        statusBarTranslucent
        presentationStyle="overFullScreen"
      >
        {content}
      </Modal>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 120,
    zIndex: 50,
  },
  modalHost: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: {
    position: 'absolute',
    bottom: '28%',
  },
});

export default FloatingHearts;
