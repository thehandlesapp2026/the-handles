import React, { useCallback, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { CANVAS, INK, INK_LINE, INK_MUTED, ACCENT } from '../../theme/brand';
import { fetchMe } from '../../services/authService';
import { getMyProfile } from '../../services/profileService';

const emptySlots = [null, null, null, null, null, null];

const MeScreen = ({ navigation }) => {
  const [mode, setMode] = useState('Edit');
  const [faceVerified, setFaceVerified] = useState(false);
  const [photos, setPhotos] = useState(emptySlots);
  const [basics, setBasics] = useState([]);

  useFocusEffect(
    useCallback(() => {
      fetchMe()
        .then((data) => setFaceVerified(Boolean(data?.user?.faceVerified)))
        .catch(() => {});
      getMyProfile()
        .then((profile) => {
          const list = Array.isArray(profile?.photos) ? profile.photos : [];
          const next = [...emptySlots];
          list.slice(0, 6).forEach((uri, i) => {
            next[i] = uri;
          });
          setPhotos(next);
          const bits = [];
          if (profile?.city) bits.push(profile.city);
          if (profile?.occupation) bits.push(profile.occupation);
          if (profile?.height) bits.push(profile.height);
          if (profile?.intention) bits.push(profile.intention);
          setBasics(bits);
        })
        .catch(() => {});
    }, []),
  );

  return (
    <InkScaffold
      title="Your profile"
      right={
        <Pressable onPress={() => navigation.navigate('Settings')}>
          <AppText variant="caption" color={INK}>
            Settings
          </AppText>
        </Pressable>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          Make it{'\n'}unforgettable
        </AppText>
        <Pressable onPress={() => navigation.navigate('FaceVerify')}>
          <AppText color={faceVerified ? ACCENT : INK_MUTED} style={styles.verified}>
            {faceVerified ? 'Face verified' : 'Face verification not completed'}
          </AppText>
        </Pressable>

        <View style={styles.toggle}>
          {['Edit', 'View'].map((item) => (
            <Pressable key={item} onPress={() => setMode(item)} style={styles.toggleItem}>
              <AppText color={mode === item ? INK : INK_MUTED}>{item}</AppText>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={() => navigation.navigate('PhotoUpload')} style={styles.uploadCue}>
          <AppText color={ACCENT} style={styles.uploadCueText}>
            Upload your Image / show faces
          </AppText>
        </Pressable>

        <View style={styles.grid}>
          {photos.map((uri, index) => (
            <Pressable
              key={`photo-${index}`}
              onPress={() => navigation.navigate('PhotoUpload')}
              style={styles.tile}
            >
              {uri ? (
                <Image source={{ uri }} style={styles.tileImage} />
              ) : (
                <AppText color={INK_MUTED} align="center">
                  +
                </AppText>
              )}
            </Pressable>
          ))}
        </View>

        <AppText variant="label" color={INK_MUTED} style={styles.section}>
          Looking for
        </AppText>
        <Pressable style={styles.lineItem}>
          <AppText variant="prompt" color={INK}>
            Someone who likes running as much as french fries.
          </AppText>
        </Pressable>

        <AppText variant="label" color={INK_MUTED} style={styles.section}>
          Basics
        </AppText>
        {(basics.length ? basics : ['Add your basics']).map((item) => (
          <View key={item} style={styles.basicRow}>
            <AppText color={INK}>{item}</AppText>
          </View>
        ))}

        <Pressable
          style={styles.cta}
          onPress={() => navigation.navigate('Subscription')}
        >
          <AppText variant="button" color={CANVAS} align="center">
            Explore Handles+
          </AppText>
        </Pressable>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  headline: { letterSpacing: -0.8, marginBottom: 8 },
  verified: { fontWeight: '700', marginBottom: 18 },
  toggle: { flexDirection: 'row', gap: 22, marginBottom: 12 },
  toggleItem: { paddingBottom: 6 },
  uploadCue: { marginBottom: 14 },
  uploadCueText: { fontWeight: '700', fontSize: 14 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '31%',
    aspectRatio: 0.78,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tileImage: { width: '100%', height: '100%' },
  section: { marginTop: 28, marginBottom: 10 },
  lineItem: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  basicRow: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  cta: {
    marginTop: 28,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default MeScreen;
