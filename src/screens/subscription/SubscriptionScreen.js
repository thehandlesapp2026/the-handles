import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';
import {
  createRazorpayOrder,
  getSubscriptionMe,
  purchasePlan,
} from '../../services/accountService';

const FALLBACK_PLANS = [
  {
    id: 'pro',
    name: 'Handles Pro',
    price: 499,
    period: 'per month',
    badge: 'Starter',
    tagline: 'Keep liking and chatting after free likes run out.',
    perks: [
      'Unlimited likes while subscribed',
      'Chat with mutual matches',
      'See who liked you',
      'Standard Discover ranking',
      'Cancel anytime',
    ],
  },
  {
    id: 'premium',
    name: 'Handles Premium',
    price: 999,
    period: 'per month',
    badge: 'Most popular',
    tagline: 'Priority likes and smarter matching for serious dating.',
    perks: [
      'Everything in Handles Pro',
      'Priority likes in Discover',
      'Advanced filters that stick',
      'See likes before they expire',
      'Faster match notifications',
    ],
  },
  {
    id: 'platinum',
    name: 'Handles Platinum',
    price: 1499,
    period: 'per month',
    badge: 'Best value',
    tagline: 'Maximum visibility and control for people ready to meet.',
    perks: [
      'Everything in Handles Premium',
      'Top placement in Discover',
      'Undo last pass',
      'Incognito browsing',
      'Priority support',
    ],
  },
];

const PlanCard = ({ plan, active, index, onPress }) => {
  const enter = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 420,
      delay: index * 90,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, index]);

  useEffect(() => {
    Animated.spring(scale, {
      toValue: active ? 1.02 : 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [active, scale]);

  return (
    <Animated.View
      style={{
        opacity: enter,
        transform: [
          {
            translateY: enter.interpolate({
              inputRange: [0, 1],
              outputRange: [28, 0],
            }),
          },
          { scale },
        ],
      }}
    >
      <Pressable
        onPress={onPress}
        style={[styles.card, active && styles.cardActive]}
      >
        <View style={styles.cardTop}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <View style={styles.nameRow}>
              <AppText style={styles.planName}>{plan.name}</AppText>
              {plan.badge ? (
                <View style={[styles.badge, active && styles.badgeOn]}>
                  <AppText style={styles.badgeText}>{plan.badge}</AppText>
                </View>
              ) : null}
            </View>
            {plan.tagline ? (
              <AppText color={INK_MUTED} style={styles.tagline}>
                {plan.tagline}
              </AppText>
            ) : null}
          </View>
          <View style={[styles.radio, active && styles.radioOn]}>
            {active ? <View style={styles.radioDot} /> : null}
          </View>
        </View>

        <AppText style={styles.price}>
          ₹{plan.price}
          <AppText style={styles.period}>  {plan.period}</AppText>
        </AppText>

        <View style={styles.perkList}>
          {plan.perks.map((perk) => (
            <View key={perk} style={styles.perkRow}>
              <View style={styles.perkTick}>
                <AppText style={styles.perkTickText}>✓</AppText>
              </View>
              <AppText color={INK_MUTED} style={styles.perk}>
                {perk}
              </AppText>
            </View>
          ))}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const SubscriptionScreen = ({ navigation, route }) => {
  const [selected, setSelected] = useState('premium');
  const [loading, setLoading] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [activePlan, setActivePlan] = useState(null);
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });

  useEffect(() => {
    getSubscriptionMe()
      .then((data) => {
        setRazorpayConfigured(Boolean(data?.razorpayConfigured));
        setActivePlan(data?.subscription || null);
        if (data?.plans?.length) {
          setPlans(
            data.plans.map((plan) => {
              const fallback = FALLBACK_PLANS.find((row) => row.id === plan.id) || {};
              return {
                id: plan.id,
                name: plan.name,
                price: plan.price,
                period: 'per month',
                badge: plan.badge || fallback.badge || '',
                tagline: plan.tagline || fallback.tagline || '',
                perks: Array.isArray(plan.perks) && plan.perks.length ? plan.perks : fallback.perks || [],
              };
            }),
          );
          if (!data.plans.some((plan) => plan.id === selected)) {
            setSelected(data.plans[1]?.id || data.plans[0]?.id || 'premium');
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (route.params?.paid) {
      setSuccess({
        visible: true,
        title: 'Payment successful',
        message: 'Your Handles plan is active. Unlimited likes are unlocked.',
      });
      getSubscriptionMe()
        .then((data) => setActivePlan(data?.subscription || null))
        .catch(() => {});
      navigation.setParams?.({ paid: undefined });
    }
  }, [navigation, route.params?.paid]);

  const selectedPlan = plans.find((plan) => plan.id === selected) || plans[0];

  const pay = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    setErrorText('');
    try {
      if (razorpayConfigured) {
        const order = await createRazorpayOrder(selectedPlan.id);
        navigation.navigate('RazorpayCheckout', {
          order,
          planId: selectedPlan.id,
        });
        return;
      }
      await purchasePlan(selectedPlan.id);
      setSuccess({
        visible: true,
        title: 'Plan activated',
        message: `${selectedPlan.name} is ready. Enjoy unlimited likes.`,
      });
      const data = await getSubscriptionMe().catch(() => null);
      setActivePlan(data?.subscription || null);
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(selectedPlan.id);
          setSuccess({
            visible: true,
            title: 'Plan activated',
            message: 'Dev checkout used — Razorpay keys can be added later.',
          });
          return;
        } catch (inner) {
          setErrorText(inner?.response?.data?.message || 'Purchase failed.');
          return;
        }
      }
      setErrorText(error?.response?.data?.message || 'Purchase failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <InkScaffold title="Handles+" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          Choose your{'\n'}Handles plan
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Free likes: 50 for women · 10 for men. Upgrade for unlimited likes, match chat, and more
          visibility.
        </AppText>

        {activePlan?.eligible ? (
          <View style={styles.activeBanner}>
            <AppText style={styles.activeTitle}>
              Active · {activePlan.planName || 'Subscription'}
            </AppText>
            <AppText color={INK_MUTED} style={styles.activeCopy}>
              Valid through {activePlan.expiresAt ? new Date(activePlan.expiresAt).toDateString() : '—'}
            </AppText>
          </View>
        ) : null}

        {plans.map((plan, index) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            index={index}
            active={selected === plan.id}
            onPress={() => setSelected(plan.id)}
          />
        ))}

        {errorText ? (
          <AppText align="center" style={styles.errorInline}>
            {errorText}
          </AppText>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.cta, { opacity: pressed || loading ? 0.85 : 1 }]}
          onPress={pay}
          disabled={loading}
        >
          <AppText variant="button" color={CANVAS} align="center">
            {loading
              ? 'Please wait…'
              : razorpayConfigured
                ? `Pay with Razorpay · ${selectedPlan?.name || 'Plan'}`
                : `Continue with ${selectedPlan?.name || 'Plan'}`}
          </AppText>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} style={styles.restore}>
          <AppText align="center" color={INK_MUTED}>
            Not now
          </AppText>
        </Pressable>
      </ScrollView>

      <SuccessMoment
        visible={success.visible}
        title={success.title}
        message={success.message}
        onDone={() => setSuccess({ visible: false, title: '', message: '' })}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 36 },
  headline: { letterSpacing: -1, marginTop: 8, marginBottom: 12 },
  copy: { lineHeight: 22, marginBottom: 22, maxWidth: 360 },
  activeBanner: {
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(0,171,187,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.25)',
  },
  activeTitle: { color: ACCENT, fontWeight: '700', fontSize: 14 },
  activeCopy: { marginTop: 4, fontSize: 13 },
  card: {
    marginBottom: 14,
    padding: 18,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(30,33,45,0.1)',
    shadowColor: '#1E212D',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  cardActive: {
    borderColor: ACCENT,
    backgroundColor: 'rgba(0,171,187,0.06)',
    shadowColor: ACCENT,
    shadowOpacity: 0.16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  planName: { color: INK, fontSize: 18, fontWeight: '700' },
  badge: {
    backgroundColor: 'rgba(30,33,45,0.08)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeOn: { backgroundColor: ACCENT },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  tagline: { marginTop: 6, lineHeight: 18, fontSize: 13 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(30,33,45,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioOn: { borderColor: ACCENT },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ACCENT,
  },
  price: {
    color: INK,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 12,
  },
  period: { color: INK_MUTED, fontSize: 13, fontWeight: '500' },
  perkList: { gap: 8 },
  perkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  perkTick: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,171,187,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  perkTickText: { color: ACCENT, fontSize: 11, fontWeight: '700' },
  perk: { flex: 1, lineHeight: 20, fontSize: 13 },
  errorInline: { color: '#E4574C', marginTop: 8, marginBottom: 4, fontSize: 13 },
  cta: {
    marginTop: 20,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restore: { marginTop: 18, paddingVertical: 8 },
});

export default SubscriptionScreen;
