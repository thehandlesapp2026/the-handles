import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import {
  createRazorpayOrder,
  getSubscriptionMe,
  purchasePlan,
} from '../../services/accountService';

const FALLBACK_SUBS = [
  {
    id: 'plus_weekly',
    kind: 'subscription',
    name: 'Handles+',
    price: 399,
    period: 'per week',
    badge: 'Flexible',
    tagline: 'Unlimited likes for a week — cancel anytime.',
    perks: [
      'Unlimited likes',
      'See who liked you',
      'Chat with mutual matches',
      'Advanced preference filters',
    ],
  },
  {
    id: 'plus_monthly',
    kind: 'subscription',
    name: 'Handles+',
    price: 999,
    period: 'per month',
    badge: 'Most popular',
    tagline: 'Best balance of price and features for serious dating.',
    perks: [
      'Everything in weekly',
      'Priority likes in Discover',
      'Filters that stick',
      'Faster match notifications',
    ],
  },
  {
    id: 'plus_yearly',
    kind: 'subscription',
    name: 'Handles+',
    price: 4999,
    period: 'per year',
    badge: 'Best value',
    tagline: 'Save more with a full year of Handles+.',
    perks: [
      'Everything in monthly',
      'Lowest price per month',
      'Top Discover placement',
      'Priority support',
    ],
  },
];

const FALLBACK_BOOSTS = [
  {
    id: 'boost_2',
    kind: 'boost',
    name: '2 Boosts',
    price: 299,
    period: 'one-time',
    badge: '',
    tagline: 'Stand out for 1 hour each — great for peak evenings.',
    perks: ['2 profile Boosts', '1 hour of extra visibility each', 'Use anytime'],
    boostCount: 2,
  },
  {
    id: 'boost_5',
    kind: 'boost',
    name: '5 Boosts',
    price: 599,
    period: 'one-time',
    badge: 'Best deal',
    tagline: 'More Boosts at a lower price per boost.',
    perks: ['5 profile Boosts', '1 hour of extra visibility each', 'Use anytime'],
    boostCount: 5,
  },
];

const mergeCatalog = (apiPlans = []) => {
  const byId = new Map(apiPlans.map((plan) => [plan.id, plan]));
  const mapRow = (fallback) => {
    const plan = byId.get(fallback.id) || {};
    return {
      ...fallback,
      name: plan.name || fallback.name,
      price: plan.price ?? fallback.price,
      period: plan.period || fallback.period,
      badge: plan.badge || fallback.badge || '',
      tagline: plan.tagline || fallback.tagline || '',
      perks:
        Array.isArray(plan.perks) && plan.perks.length ? plan.perks : fallback.perks || [],
      kind: plan.kind || fallback.kind,
      boostCount: plan.boostCount ?? fallback.boostCount,
    };
  };
  const hasApi = apiPlans.length > 0;
  const subs = hasApi
    ? apiPlans
        .filter((p) => p.kind === 'subscription' || String(p.id).startsWith('plus_'))
        .map((plan) => {
          const fallback =
            FALLBACK_SUBS.find((row) => row.id === plan.id) || FALLBACK_SUBS[1];
          return mapRow({ ...fallback, ...plan, kind: 'subscription' });
        })
    : FALLBACK_SUBS;
  const boosts = hasApi
    ? apiPlans
        .filter((p) => p.kind === 'boost' || String(p.id).startsWith('boost_'))
        .map((plan) => {
          const fallback =
            FALLBACK_BOOSTS.find((row) => row.id === plan.id) || FALLBACK_BOOSTS[0];
          return mapRow({ ...fallback, ...plan, kind: 'boost' });
        })
    : FALLBACK_BOOSTS;
  return {
    subscriptions: subs.length ? subs : FALLBACK_SUBS,
    boosts: boosts.length ? boosts : FALLBACK_BOOSTS,
  };
};

const PlanCard = ({ plan, index, active, onPress }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 420,
      delay: index * 70,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim, index]);

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [16, 0],
            }),
          },
        ],
      }}
    >
      <Pressable
        onPress={onPress}
        style={[styles.card, active && styles.cardActive]}
      >
        <View style={styles.cardTop}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <View style={styles.nameRow}>
              <AppText style={styles.planName}>{plan.name}</AppText>
              {plan.badge ? (
                <View style={[styles.badge, active && styles.badgeOn]}>
                  <AppText style={[styles.badgeText, active && styles.badgeTextOn]}>
                    {plan.badge}
                  </AppText>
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
          {(plan.perks || []).map((perk) => (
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
  const [selected, setSelected] = useState('plus_monthly');
  const [loading, setLoading] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [subscriptions, setSubscriptions] = useState(FALLBACK_SUBS);
  const [boosts, setBoosts] = useState(FALLBACK_BOOSTS);
  const [activePlan, setActivePlan] = useState(null);
  const [boostInfo, setBoostInfo] = useState({ active: false, credits: 0 });
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });

  const catalog = useMemo(
    () => [...subscriptions, ...boosts],
    [boosts, subscriptions],
  );
  const selectedPlan = catalog.find((plan) => plan.id === selected) || subscriptions[0];

  useEffect(() => {
    getSubscriptionMe()
      .then((data) => {
        setRazorpayConfigured(Boolean(data?.razorpayConfigured));
        setActivePlan(data?.subscription || null);
        setBoostInfo({
          active: Boolean(data?.boost?.active),
          credits: Math.max(0, Number(data?.boost?.credits) || 0),
          boostedUntil: data?.boost?.boostedUntil || null,
        });
        const next = mergeCatalog(data?.plans || []);
        setSubscriptions(next.subscriptions);
        setBoosts(next.boosts);
        const ids = [...next.subscriptions, ...next.boosts].map((p) => p.id);
        if (!ids.includes(selected)) {
          setSelected(next.subscriptions[1]?.id || next.subscriptions[0]?.id || 'plus_monthly');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (route.params?.paid) {
      setSuccess({
        visible: true,
        title: 'Payment successful',
        message: 'Your purchase is ready.',
      });
      getSubscriptionMe()
        .then((data) => {
          setActivePlan(data?.subscription || null);
          setBoostInfo({
            active: Boolean(data?.boost?.active),
            credits: Math.max(0, Number(data?.boost?.credits) || 0),
            boostedUntil: data?.boost?.boostedUntil || null,
          });
        })
        .catch(() => {});
      navigation.setParams?.({ paid: undefined });
    }
  }, [navigation, route.params?.paid]);

  const pay = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    setErrorText('');
    const isBoost = selectedPlan.kind === 'boost';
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
        title: isBoost ? 'Boost pack added' : 'Plan activated',
        message: isBoost
          ? `${selectedPlan.name} is ready to use from Likes.`
          : `${selectedPlan.name} is ready. Enjoy unlimited likes.`,
      });
      const data = await getSubscriptionMe().catch(() => null);
      setActivePlan(data?.subscription || null);
      setBoostInfo({
        active: Boolean(data?.boost?.active),
        credits: Math.max(0, Number(data?.boost?.credits) || 0),
        boostedUntil: data?.boost?.boostedUntil || null,
      });
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(selectedPlan.id);
          setSuccess({
            visible: true,
            title: isBoost ? 'Boost pack added' : 'Plan activated',
            message: 'Dev checkout used — Razorpay keys can be added later.',
          });
          const data = await getSubscriptionMe().catch(() => null);
          setActivePlan(data?.subscription || null);
          setBoostInfo({
            active: Boolean(data?.boost?.active),
            credits: Math.max(0, Number(data?.boost?.credits) || 0),
            boostedUntil: data?.boost?.boostedUntil || null,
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

  const ctaLabel = () => {
    if (loading) return 'Please wait…';
    const name = selectedPlan?.name || 'Plan';
    if (razorpayConfigured) return `Pay with Razorpay · ${name}`;
    return `Continue with ${name}`;
  };

  return (
    <InkScaffold title="Plans" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          Handles+ &{'\n'}Boosts
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Pick a Handles+ plan for unlimited likes, or grab Boost packs to stand out in
          Discover — same idea as Hinge Preferred and Boosts.
        </AppText>

        {activePlan?.eligible ? (
          <View style={styles.activeBanner}>
            <AppText style={styles.activeTitle}>
              Active · {activePlan.planName || 'Handles+'}
            </AppText>
            <AppText color={INK_MUTED} style={styles.activeCopy}>
              Valid through{' '}
              {activePlan.expiresAt ? new Date(activePlan.expiresAt).toDateString() : '—'}
            </AppText>
          </View>
        ) : null}

        {boostInfo.credits > 0 || boostInfo.active ? (
          <View style={styles.boostBanner}>
            <AppText style={styles.boostTitle}>
              {boostInfo.credits} Boost{boostInfo.credits === 1 ? '' : 's'} ready
              {boostInfo.active ? ' · live now' : ''}
            </AppText>
            <AppText color={INK_MUTED} style={styles.activeCopy}>
              Use a Boost from Likes when you want more visibility.
            </AppText>
          </View>
        ) : null}

        <AppText variant="label" color={INK_MUTED} style={styles.sectionLabel}>
          Handles+ · weekly · monthly · yearly
        </AppText>
        {subscriptions.map((plan, index) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            index={index}
            active={selected === plan.id}
            onPress={() => setSelected(plan.id)}
          />
        ))}

        <View style={styles.divider} />

        <AppText variant="label" color={INK_MUTED} style={styles.sectionLabel}>
          Boost packs
        </AppText>
        <AppText color={INK_MUTED} style={styles.sectionCopy}>
          One-time packs. Each Boost elevates your profile for 1 hour.
        </AppText>
        {boosts.map((plan, index) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            index={index + subscriptions.length}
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
            {ctaLabel()}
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
  sectionLabel: { marginBottom: 12, letterSpacing: 0.4 },
  sectionCopy: { marginTop: -4, marginBottom: 14, lineHeight: 20, fontSize: 13 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: INK_LINE,
    marginVertical: 22,
  },
  activeBanner: {
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(0,171,187,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.25)',
  },
  boostBanner: {
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(30,33,45,0.05)',
    borderWidth: 1,
    borderColor: INK_LINE,
  },
  activeTitle: { color: ACCENT, fontWeight: '700', fontSize: 14 },
  boostTitle: { color: INK, fontWeight: '700', fontSize: 14 },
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
  badgeText: { color: INK, fontSize: 10, fontWeight: '700' },
  badgeTextOn: { color: '#FFFFFF' },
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
