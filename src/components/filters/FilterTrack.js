import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { BrandFont } from '../../theme/fonts';
import { ACCENT } from '../../theme/brand';

const TEAL = ACCENT;
const THUMB = 32;
const TRACK_H = 6;
const HIT_H = 52;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const valueFromX = (x, width, min, max) => {
  if (!width) return min;
  const t = clamp(x / width, 0, 1);
  return Math.round(min + t * (max - min));
};

const xFromValue = (value, width, min, max) => {
  if (!width || max === min) return 0;
  return ((value - min) / (max - min)) * width;
};

const useTrackMeasure = () => {
  const viewRef = useRef(null);
  const originX = useRef(0);
  const widthRef = useRef(0);
  const [width, setWidth] = useState(0);

  const measure = (cb) => {
    viewRef.current?.measureInWindow?.((x, _y, w) => {
      if (w) {
        originX.current = x;
        widthRef.current = w;
        setWidth(w);
      }
      cb?.();
    });
  };

  const xFromPage = (pageX) => pageX - originX.current;

  return { viewRef, widthRef, width, setWidth, originX, measure, xFromPage };
};

/** Single-thumb slider. */
export const FilterSlider = ({
  min = 0,
  max = 100,
  value = 0,
  onChange,
  suffix = '',
}) => {
  const track = useTrackMeasure();
  const dragging = useRef(false);
  const [live, setLive] = useState(value);
  const liveRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  onChangeRef.current = onChange;
  minRef.current = min;
  maxRef.current = max;

  useEffect(() => {
    if (!dragging.current) {
      setLive(value);
      liveRef.current = value;
    }
  }, [value]);

  const commit = (next) => {
    if (next === liveRef.current) return;
    liveRef.current = next;
    setLive(next);
    onChangeRef.current?.(next);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => {
        dragging.current = true;
        const pageX = e.nativeEvent.pageX;
        track.measure(() => {
          commit(valueFromX(track.xFromPage(pageX), track.widthRef.current, minRef.current, maxRef.current));
        });
        commit(valueFromX(track.xFromPage(pageX), track.widthRef.current, minRef.current, maxRef.current));
      },
      onPanResponderMove: (e) => {
        commit(valueFromX(track.xFromPage(e.nativeEvent.pageX), track.widthRef.current, minRef.current, maxRef.current));
      },
      onPanResponderRelease: () => {
        dragging.current = false;
      },
      onPanResponderTerminate: () => {
        dragging.current = false;
      },
    }),
  ).current;

  const shown = live;
  const x = xFromValue(shown, track.width, min, max);

  return (
    <View style={styles.wrap}>
      <View
        ref={track.viewRef}
        style={styles.hit}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          track.widthRef.current = w;
          track.setWidth(w);
          track.measure();
        }}
        {...pan.panHandlers}
      >
        <View style={styles.track} pointerEvents="none" />
        <View style={[styles.fill, { width: Math.max(THUMB / 2, x) }]} pointerEvents="none" />
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: clamp(x - THUMB / 2, 0, Math.max(0, track.width - THUMB)) }]}
        />
      </View>
      <AppText style={styles.value}>
        {shown}
        {suffix}
      </AppText>
    </View>
  );
};

/** Dual-thumb range slider. */
export const FilterRangeSlider = ({
  min = 18,
  max = 60,
  low = 18,
  high = 60,
  onChange,
}) => {
  const track = useTrackMeasure();
  const dragging = useRef(false);
  const active = useRef('high');
  const [live, setLive] = useState({ low, high });
  const liveRef = useRef({ low, high });
  const onChangeRef = useRef(onChange);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  onChangeRef.current = onChange;
  minRef.current = min;
  maxRef.current = max;

  useEffect(() => {
    if (!dragging.current) {
      const next = { low, high };
      liveRef.current = next;
      setLive(next);
    }
  }, [low, high]);

  const commit = (nextLow, nextHigh) => {
    const cur = liveRef.current;
    if (cur.low === nextLow && cur.high === nextHigh) return;
    const next = { low: nextLow, high: nextHigh };
    liveRef.current = next;
    setLive(next);
    onChangeRef.current?.(nextLow, nextHigh);
  };

  const applyPageX = (pageX) => {
    const next = valueFromX(track.xFromPage(pageX), track.widthRef.current, minRef.current, maxRef.current);
    const cur = liveRef.current;
    if (active.current === 'low') {
      commit(clamp(next, minRef.current, cur.high - 1), cur.high);
    } else {
      commit(cur.low, clamp(next, cur.low + 1, maxRef.current));
    }
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => {
        dragging.current = true;
        const pageX = e.nativeEvent.pageX;
        const pick = () => {
          const w = track.widthRef.current;
          const x = track.xFromPage(pageX);
          const lx = xFromValue(liveRef.current.low, w, minRef.current, maxRef.current);
          const hx = xFromValue(liveRef.current.high, w, minRef.current, maxRef.current);
          active.current = Math.abs(x - lx) <= Math.abs(x - hx) ? 'low' : 'high';
          applyPageX(pageX);
        };
        track.measure(pick);
        pick();
      },
      onPanResponderMove: (e) => applyPageX(e.nativeEvent.pageX),
      onPanResponderRelease: () => {
        dragging.current = false;
      },
      onPanResponderTerminate: () => {
        dragging.current = false;
      },
    }),
  ).current;

  const lx = xFromValue(live.low, track.width, min, max);
  const hx = xFromValue(live.high, track.width, min, max);

  return (
    <View style={styles.wrap}>
      <View
        ref={track.viewRef}
        style={styles.hit}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          track.widthRef.current = w;
          track.setWidth(w);
          track.measure();
        }}
        {...pan.panHandlers}
      >
        <View style={styles.track} pointerEvents="none" />
        <View
          pointerEvents="none"
          style={[
            styles.fill,
            {
              left: lx,
              width: Math.max(THUMB / 2, hx - lx),
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: clamp(lx - THUMB / 2, 0, Math.max(0, track.width - THUMB)) }]}
        />
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: clamp(hx - THUMB / 2, 0, Math.max(0, track.width - THUMB)) }]}
        />
      </View>
      <AppText style={styles.value}>
        {live.low}–{live.high}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    marginBottom: 4,
  },
  hit: {
    height: HIT_H,
    justifyContent: 'center',
  },
  track: {
    height: TRACK_H,
    borderRadius: TRACK_H,
    backgroundColor: '#E4E4E4',
  },
  fill: {
    position: 'absolute',
    left: 0,
    height: TRACK_H,
    borderRadius: TRACK_H,
    backgroundColor: TEAL,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: TEAL,
    top: (HIT_H - THUMB) / 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  value: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    color: TEAL,
    fontFamily: BrandFont.uiBold,
    letterSpacing: -0.2,
  },
});
