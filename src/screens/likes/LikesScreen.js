import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import MatchConfirmModal from '../../components/dating/MatchConfirmModal';
import { EmptyStateCard } from '../../components/EmptyStateArt';
import { IconRose } from '../../components/icons/SvgIcon';
import {
  activateBoost,
  likeProfile,
  listReceivedLikes,
} from '../../services/accountService';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, CANVAS, INK, INK_MUTED, LINE } from '../../theme/brand';

const LikesScreen = ({ navigation }) => {
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [boostNote, setBoostNote] = useState('');
  const [active, setActive] = useState(null);
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchedName, setMatchedName] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorText('');
    try {
      const rows = await listReceivedLikes();
      setLikes(Array.isArray(rows) ? rows : []);
    } catch (error) {
      const message = error?.response?.data?.message || 'Could not load likes.';
      // Never surface email-verify copy on this screen — empty art handles the state.
      if (!/email/i.test(String(message))) {
        setErrorText(message);
      } else {
        setErrorText('');
      }
      setLikes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const sortedLikes = useMemo(() => {
    const rank = (row) => {
      let score = 0;
      if (row.isTop || row.isPopular || row.isPremium) score += 100;
      if (row.isGreeting || row.kind === 'greeting') score += 40;
      score += Math.max(
        0,
        20 - Math.min(20, Date.now() - new Date(row.createdAt || 0).getTime() / 3.6e6),
      );
      return score;
    };
    return [...likes].sort((a, b) => rank(b) - rank(a));
  }, [likes]);

  const onMatch = async () => {
    if (!active?.userId || busy) return;
    setBusy(true);
    setErrorText('');
    try {
      const result = await likeProfile(active.userId);
      const name = active.name;
      setLikes((prev) => prev.filter((item) => item.id !== active.id));
      setActive(null);
      if (result?.matched) {
        setMatchedName(name);
        setMatchOpen(true);
      }
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'LIKES_EXHAUSTED') {
        navigation.navigate('Profile', { screen: 'Subscription' });
        return;
      }
      if (code === 'EMAIL_UNVERIFIED') {
        navigation.getParent()?.navigate('Discover', {
          screen: 'VerifyRequired',
          params: {},
        });
        return;
      }
      if (code === 'FACE_REQUIRED') {
        navigation.getParent()?.navigate('Discover', { screen: 'FaceVerify' });
        return;
      }
      setErrorText(error?.response?.data?.message || 'Could not match. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const onPass = () => {
    if (!active) return;
    setLikes((prev) => prev.filter((item) => item.id !== active.id));
    setActive(null);
  };

  return (
    <InkScaffold
      title="Likes You"
      right={
        <Pressable
          onPress={async () => {
            try {
              await activateBoost();
              setErrorText('');
              setBoostNote('Boost is on for 1 hour.');
            } catch (error) {
              const code = error?.response?.data?.data?.code;
              if (
                error?.response?.status === 402 ||
                code === 'SUBSCRIPTION_REQUIRED' ||
                code === 'BOOST_CREDITS_REQUIRED'
              ) {
                navigation.navigate('Profile', { screen: 'Subscription' });
                return;
              }
              setErrorText(
                error?.response?.data?.message || 'Could not start Boost.',
              );
            }
          }}
        >
          <AppText variant="caption" color={INK}>
            Boost
          </AppText>
        </Pressable>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        <AppText style={styles.headline}>
          People who{'\n'}liked you
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Top likes and greetings show first. Like them back to match — then you can chat.
        </AppText>

        {loading ? (
          <AppLoader size="medium" style={{ marginTop: 24 }} />
        ) : sortedLikes.length === 0 ? (
          <EmptyStateCard
            plain
            kind="likes"
            title="No likes yet"
            message="Liked people will list here. Keep your profile fresh."
          />
        ) : (
          sortedLikes.map((like, index) => {
            const isGreeting = Boolean(like.isGreeting || like.kind === 'greeting');
            const isTop = Boolean(
              like.isTop || like.isPopular || like.isPremium || index < 2,
            );
            return (
              <Pressable
                key={like.id}
                onPress={() => setActive(like)}
                style={[styles.row, isTop && styles.rowTop]}
              >
                <Image source={{ uri: like.photo || undefined }} style={styles.avatar} />
                <View style={styles.meta}>
                  <View style={styles.nameRow}>
                    <AppText style={styles.name}>{like.name}</AppText>
                    {isTop ? (
                      <View style={styles.topPill}>
                        <AppText style={styles.topPillText}>Top</AppText>
                      </View>
                    ) : null}
                    {isGreeting ? (
                      <View style={styles.greetPill}>
                        <IconRose color={ACCENT} size={14} />
                        <AppText style={styles.greetPillText}>Greeting</AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText color={INK_MUTED} numberOfLines={2} style={styles.comment}>
                    {isGreeting
                      ? like.comment || 'Sent you a greeting'
                      : like.comment || like.likedPrompt || 'Liked your profile'}
                  </AppText>
                </View>
              </Pressable>
            );
          })
        )}

        {boostNote ? (
          <AppText style={styles.boostNote}>{boostNote}</AppText>
        ) : null}
        {errorText ? <AppText style={styles.error}>{errorText}</AppText> : null}
      </ScrollView>

      {active ? (
        <View style={styles.sheet}>
          <AppText style={styles.sheetTitle}>{active.name}</AppText>
          <AppText color={INK_MUTED} style={{ marginTop: 8, marginBottom: 20 }}>
            {active.isGreeting || active.kind === 'greeting'
              ? active.comment || 'Sent you a greeting'
              : active.comment || 'Liked something on your profile'}
          </AppText>
          <Pressable
            style={[styles.primary, busy && { opacity: 0.7 }]}
            disabled={busy}
            onPress={onMatch}
          >
            <AppText variant="button" color={CANVAS} align="center">
              {busy ? 'Matching…' : 'Match'}
            </AppText>
          </Pressable>
          <Pressable style={styles.secondary} disabled={busy} onPress={onPass}>
            <AppText variant="button" color={INK} align="center">
              Pass
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <MatchConfirmModal
        visible={matchOpen}
        personName={matchedName}
        content={null}
        onCancel={() => {
          setMatchOpen(false);
          setMatchedName('');
        }}
        onMatch={() => {
          setMatchOpen(false);
          setMatchedName('');
          navigation.navigate('Matches');
        }}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  list: { paddingBottom: 120 },
  headline: {
    letterSpacing: -0.4,
    marginBottom: 10,
    fontSize: 34,
    lineHeight: 41,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    color: INK,
  },
  copy: { marginBottom: 20, lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
    gap: 14,
  },
  rowTop: {
    backgroundColor: 'rgba(0,171,187,0.06)',
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderBottomWidth: 0,
    marginBottom: 6,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#E8E8E8',
  },
  meta: { flex: 1, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  topPill: {
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  topPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  greetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,171,187,0.12)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  greetPillText: { color: ACCENT, fontSize: 11, fontWeight: '700' },
  comment: { fontSize: 13, lineHeight: 18 },
  boostNote: { color: ACCENT, marginTop: 16, fontWeight: '600' },
  error: { color: '#C0392B', marginTop: 16 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    paddingBottom: 28,
    backgroundColor: CANVAS,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: LINE,
    elevation: 12,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.uiBold,
  },
  primary: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  secondary: {
    minHeight: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LikesScreen;
