import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { CANVAS, INK, INK_MUTED, LINE, MUTED } from '../../theme/brand';
import { DEMO_STANDOUTS } from '../../data/demoProfiles';

const StandoutsScreen = () => {
  const [roses, setRoses] = useState(3);
  const [sent, setSent] = useState(null);

  return (
    <InkScaffold
      title="Standouts"
      right={
        <AppText variant="caption" color={INK}>
          Roses {roses}
        </AppText>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          Most your{'\n'}type
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Outstanding content, refreshed daily. Send a Rose to stand out.
        </AppText>

        {DEMO_STANDOUTS.map((item) => (
          <View key={item.id} style={styles.block}>
            <AppText variant="label" color={INK_MUTED}>
              {item.prompt}
            </AppText>
            {item.type === 'photo' ? (
              <Image source={{ uri: item.photo }} style={styles.photo} />
            ) : (
              <AppText variant="prompt" color={INK} style={styles.answer}>
                {item.answer}
              </AppText>
            )}
            <View style={styles.footer}>
              <View style={styles.person}>
                <Image source={{ uri: item.avatar }} style={styles.avatar} />
                <AppText color={INK}>{item.name}</AppText>
              </View>
              <Pressable
                disabled={roses <= 0 || sent === item.id}
                onPress={() => {
                  setRoses((v) => Math.max(0, v - 1));
                  setSent(item.id);
                }}
                style={styles.roseBtn}
              >
                <AppText color={INK}>
                  {sent === item.id ? 'Sent' : 'Send Rose'}
                </AppText>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  list: { paddingBottom: 40 },
  headline: { letterSpacing: -0.8, marginBottom: 10 },
  copy: { marginBottom: 28, lineHeight: 22 },
  block: {
    paddingVertical: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
  },
  photo: {
    width: '100%',
    height: 280,
    borderRadius: 18,
    marginTop: 14,
  },
  answer: { marginTop: 14, lineHeight: 34 },
  footer: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 28, height: 28, borderRadius: 14 },
  roseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(249,254,255,0.3)',
  },
});

export default StandoutsScreen;
