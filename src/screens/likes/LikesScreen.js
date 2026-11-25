import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import MatchConfirmModal from '../../components/dating/MatchConfirmModal';
import { CANVAS, INK, INK_MUTED, LINE, MUTED } from '../../theme/brand';
import { DEMO_LIKES } from '../../data/demoProfiles';

const LikesScreen = ({ navigation }) => {
  const [likes, setLikes] = useState(DEMO_LIKES);
  const [active, setActive] = useState(null);
  const [matchOpen, setMatchOpen] = useState(false);

  return (
    <InkScaffold
      title="Likes You"
      right={
        <Pressable onPress={() => navigation.navigate('Profile', { screen: 'Subscription' })}>
          <AppText variant="caption" color={INK}>
            Boost
          </AppText>
        </Pressable>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          People who{'\n'}liked you
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          See the photo or prompt they chose — then match or pass.
        </AppText>

        {likes.length === 0 ? (
          <AppText color={INK_MUTED}>No likes yet. Keep your profile fresh.</AppText>
        ) : (
          likes.map((like) => (
            <Pressable
              key={like.id}
              onPress={() => setActive(like)}
              style={styles.row}
            >
              <Image source={{ uri: like.photo || like.avatar }} style={styles.avatar} />
              <View style={styles.meta}>
                <AppText variant="subheading" color={INK}>
                  {like.name}
                </AppText>
                <AppText color={INK_MUTED} numberOfLines={2} style={styles.comment}>
                  {like.comment || like.likedPrompt || 'Liked your profile'}
                </AppText>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      {active ? (
        <View style={styles.sheet}>
          <AppText variant="heading" color={INK}>
            {active.name}
          </AppText>
          <AppText color={INK_MUTED} style={{ marginTop: 8, marginBottom: 20 }}>
            {active.comment || 'Liked something on your profile'}
          </AppText>
          <Pressable
            style={styles.primary}
            onPress={() => {
              setMatchOpen(true);
              setLikes((prev) => prev.filter((item) => item.id !== active.id));
            }}
          >
            <AppText variant="button" color={CANVAS} align="center">
              Match
            </AppText>
          </Pressable>
          <Pressable
            style={styles.secondary}
            onPress={() => {
              setLikes((prev) => prev.filter((item) => item.id !== active.id));
              setActive(null);
            }}
          >
            <AppText variant="button" color={INK} align="center">
              Pass
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <MatchConfirmModal
        visible={matchOpen}
        personName={active?.name}
        content={active?.likedContent}
        onCancel={() => {
          setMatchOpen(false);
          setActive(null);
        }}
        onMatch={() => {
          setMatchOpen(false);
          setActive(null);
          navigation.navigate('Matches');
        }}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  list: { paddingBottom: 120 },
  headline: { letterSpacing: -0.8, marginBottom: 10 },
  copy: { marginBottom: 28, lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
    gap: 14,
  },
  avatar: { width: 64, height: 80, borderRadius: 14 },
  meta: { flex: 1 },
  comment: { marginTop: 4, lineHeight: 20 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 24,
    backgroundColor: CANVAS,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(30,33,45,0.12)',
  },
  primary: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {
    minHeight: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(30,33,45,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
});

export default LikesScreen;
