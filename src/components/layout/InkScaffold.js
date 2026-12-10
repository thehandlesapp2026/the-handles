import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../AppText';
import { IconBack } from '../icons/SvgIcon';
import { CANVAS, INK, INK_MUTED } from '../../theme/brand';

/** White shell for main app screens — matches signup / landing theme. */
const InkScaffold = ({
  children,
  title,
  subtitle,
  onBack,
  right,
  animate = true,
  edges = true,
}) => {
  const insets = useSafeAreaInsets();
  const enter = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (!animate) return undefined;
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [animate, enter, title]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={CANVAS} />

      <View style={[styles.body, edges && { paddingBottom: insets.bottom }]}>
        {(title || onBack || right) && (
          <View style={styles.header}>
            {onBack ? (
              <Pressable onPress={onBack} hitSlop={12} style={[styles.side, styles.sideLeft]}>
                <IconBack color={INK} />
              </Pressable>
            ) : (
              <View style={[styles.side, styles.sideLeft]} />
            )}
            <AppText
              variant="subheading"
              color={INK}
              align="center"
              style={styles.headerTitle}
            >
              {title || ''}
            </AppText>
            <View style={[styles.side, styles.sideRight]}>{right}</View>
          </View>
        )}

        <Animated.View
          style={[
            styles.content,
            {
              opacity: enter,
              transform: [
                {
                  translateY: enter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [18, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {subtitle ? (
            <AppText color={INK_MUTED} style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
          {children}
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CANVAS },
  body: { flex: 1, backgroundColor: CANVAS },
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: { minHeight: 40, justifyContent: 'center' },
  sideLeft: { width: 56 },
  sideRight: { alignItems: 'flex-end', flexShrink: 0 },
  headerTitle: { flex: 1, letterSpacing: -0.3 },
  content: { flex: 1, paddingHorizontal: 24 },
  subtitle: { marginBottom: 18, lineHeight: 22 },
});

export default InkScaffold;
