import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import MatchConfirmModal from '../../components/dating/MatchConfirmModal';
import { likeProfile, listReceivedLikes } from '../../services/accountService';
import { BrandFont } from '../../theme/fonts';
import { ACCENT, CANVAS, INK, INK_MUTED, LINE } from '../../theme/brand';

const LikesScreen = ({ navigation }) => {
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [active, setActive] = useState(null);
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchedName, setMatchedName] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorText('');
    try {
      const rows = await listReceivedLikes();
      setLikes(rows);
    } catch (error) {
      setErrorText(error?.response?.data?.message || 'Could not load likes.');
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
        <Pressable onPress={() => navigation.navigate('Profile', { screen: 'Subscription' })}>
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
          Like them back to match — then you can chat.
        </AppText>

        {loading ? (
          <ActivityIndicator color={ACCENT} style={{ marginTop: 24 }} />
        ) : likes.length === 0 ? (
          <AppText color={INK_MUTED}>No likes yet. Keep your profile fresh.</AppText>
        ) : (
          likes.map((like) => (
            <Pressable
              key={like.id}
              onPress={() => setActive(like)}
              style={styles.row}
            >
              <Image source={{ uri: like.photo || undefined }} style={styles.avatar} />
              <View style={styles.meta}>
                <AppText style={styles.name}>{like.name}</AppText>
                <AppText color={INK_MUTED} numberOfLines={2} style={styles.comment}>
                  {like.comment || like.likedPrompt || 'Liked your profile'}
                </AppText>
              </View>
            </Pressable>
          ))
        )}

        {errorText ? (
          <AppText style={styles.error}>{errorText}</AppText>
        ) : null}
      </ScrollView>

      {active ? (
        <View style={styles.sheet}>
          <AppText style={styles.sheetTitle}>{active.name}</AppText>
          <AppText color={INK_MUTED} style={{ marginTop: 8, marginBottom: 20 }}>
            {active.comment || 'Liked something on your profile'}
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
  copy: { marginBottom: 28, lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
    gap: 14,
  },
  avatar: { width: 64, height: 80, borderRadius: 14, backgroundColor: '#E8EEF0' },
  meta: { flex: 1 },
  name: {
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    fontSize: 18,
    color: INK,
  },
  comment: { marginTop: 4, lineHeight: 20 },
  error: { color: '#E4574C', marginTop: 16 },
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
  sheetTitle: {
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    fontSize: 24,
    color: INK,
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
