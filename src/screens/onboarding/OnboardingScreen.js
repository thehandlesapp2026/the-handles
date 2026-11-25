import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AppText from '../../components/AppText';
import AppButton from '../../components/AppButton';

const logo = require('../../assets/branding/logo.png');
const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'welcome',
    title: 'Designed for real connections',
    body: 'Browse profiles with intention, not endless swipes.',
  },
  {
    key: 'prompts',
    title: 'Like what matters',
    body: 'Respond to photos and prompts that actually spark conversation.',
  },
  {
    key: 'match',
    title: 'Match and talk',
    body: 'When interest is mutual, start a conversation that feels natural.',
  },
];

const OnboardingScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);

  const goNext = () => {
    if (index < SLIDES.length - 1) {
      const next = index + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
      return;
    }
    navigation.replace('Welcome');
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 16,
        },
      ]}
    >
      <Image source={logo} style={styles.logo} resizeMode="contain" />
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
          setIndex(nextIndex);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <AppText variant="title" align="center" style={styles.slideTitle}>
              {item.title}
            </AppText>
            <AppText
              variant="body"
              color={theme.colors.textSecondary}
              align="center"
            >
              {item.body}
            </AppText>
          </View>
        )}
      />

      <View style={styles.dots}>
        {SLIDES.map((slide, slideIndex) => (
          <View
            key={slide.key}
            style={[
              styles.dot,
              {
                backgroundColor:
                  slideIndex === index
                    ? theme.colors.primary
                    : theme.colors.border,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <AppButton
          title={index === SLIDES.length - 1 ? 'Get started' : 'Continue'}
          onPress={goNext}
        />
        <AppButton
          title="Skip"
          variant="secondary"
          onPress={() => navigation.replace('Welcome')}
          style={styles.skip}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignSelf: 'center',
    marginBottom: 8,
  },
  slide: {
    paddingHorizontal: 28,
    justifyContent: 'center',
  },
  slideTitle: {
    marginBottom: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  actions: {
    paddingHorizontal: 20,
  },
  skip: {
    marginTop: 12,
  },
});

export default OnboardingScreen;
