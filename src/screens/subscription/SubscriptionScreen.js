import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import SuccessMoment from '../../components/SuccessMoment';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import {
  createRazorpayOrder,
  getSubscriptionMe,
  purchasePlan,
} from '../../services/accountService';

const { width: SCREEN_W } = Dimensions.get('window');
const PAGE_PAD = 16;
const CARD_GAP = 14;
const CARD_W = Math.min(SCREEN_W - PAGE_PAD * 2 - 24, 320);

const TIERS = [
  {
    id: 'plus',
    name: 'Handles+',
    badge: 'Starter',
    tagline: 'Your gateway to unlimited likes.',
    perks: [
      'Unlimited likes while subscribed',
      'See who liked you',
      'Chat with mutual matches',
      'Advanced preference filters',
    ],
    periods: {
      week: { id: 'plus_weekly', price: 399, period: 'per week' },
      month: { id: 'plus_monthly', price: 999, period: 'per month' },
      year: { id: 'plus_yearly', price: 4999, period: 'per year' },
    },
  },
  {
    id: 'pro',
    name: 'Handles Pro',
    badge: 'Popular',
    tagline: 'More visibility and smarter matching.',
    perks: [
      'Everything in Handles+',
      'Priority likes in Discover',
      'Filters that stick',
      'Faster match notifications',
      'See likes before they expire',
    ],
    periods: {
      week: { id: 'pro_weekly', price: 599, period: 'per week' },
      month: { id: 'pro_monthly', price: 1499, period: 'per month' },
      year: { id: 'pro_yearly', price: 7999, period: 'per year' },
    },
  },
  {
    id: 'premium',
    name: 'Handles Premium',
    badge: 'Best',
    tagline: 'Maximum control for people ready to meet.',
    perks: [
      'Everything in Handles Pro',
      'Top placement in Discover',
      'Undo last pass',
      'Incognito browsing',
      'Priority support',
    ],
    periods: {
      week: { id: 'premium_weekly', price: 799, period: 'per week' },
      month: { id: 'premium_monthly', price: 1999, period: 'per month' },
      year: { id: 'premium_yearly', price: 9999, period: 'per year' },
    },
  },
];

const PERIOD_TABS = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
];

const FALLBACK_BOOSTS = [
  {
    id: 'boost_2',
    kind: 'boost',
    name: '2 Boosts',
    price: 299,
    period: 'one-time',
    badge: 'Starter',
    perks: [
      '2 profile Boosts',
      '1 hour of extra visibility each',
      'Use anytime you want',
      'Higher in Discover while live',
    ],
  },
  {
    id: 'boost_5',
    kind: 'boost',
    name: '5 Boosts',
    price: 599,
    period: 'one-time',
    badge: 'Best deal',
    perks: [
      '5 profile Boosts',
      '1 hour of extra visibility each',
      'Best value per Boost',
      'Use anytime you want',
    ],
  },
];

const FeatureRow = ({ text }) => (
  <View style={styles.featureRow}>
    <View style={styles.check}>
      <AppText style={styles.checkMark}>✓</AppText>
    </View>
    <AppText style={styles.featureText}>{text}</AppText>
  </View>
);

const TierCard = ({ tier, billing, selected, onSelect }) => {
  const slot = tier.periods[billing] || tier.periods.month;
  return (
    <Pressable
      onPress={onSelect}
      style={[styles.planCard, selected && styles.planCardSelected]}
    >
      <View style={styles.planBanner}>
        <AppText style={styles.planBannerText}>{tier.name}</AppText>
        {tier.badge ? (
          <View style={styles.planBadge}>
            <AppText style={styles.planBadgeText}>{tier.badge}</AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.planBody}>
        <AppText color={INK_MUTED} style={styles.tierTagline}>
          {tier.tagline}
        </AppText>
        {(tier.perks || []).map((perk) => (
          <FeatureRow key={perk} text={perk} />
        ))}
        <AppText style={styles.planPrice}>
          ₹{slot.price}
          <AppText style={styles.planPeriod}>
            {' '}
            / {slot.period.replace(/^per\s+/i, '')}
          </AppText>
        </AppText>
      </View>
    </Pressable>
  );
};

const BoostCard = ({ plan }) => (
  <View style={styles.planCard}>
    <View style={styles.planBanner}>
      <AppText style={styles.planBannerText}>{plan.name}</AppText>
      {plan.badge ? (
        <View style={styles.planBadge}>
          <AppText style={styles.planBadgeText}>{plan.badge}</AppText>
        </View>
      ) : null}
    </View>
    <View style={styles.planBody}>
      {(plan.perks || []).map((perk) => (
        <FeatureRow key={perk} text={perk} />
      ))}
      <AppText style={styles.planPrice}>
        ₹{plan.price}
        <AppText style={styles.planPeriod}>  / one-time</AppText>
      </AppText>
    </View>
  </View>
);

const SubscriptionScreen = ({ navigation, route }) => {
  const [tierIndex, setTierIndex] = useState(0);
  const [period, setPeriod] = useState('month');
  const [showPay, setShowPay] = useState(false);
  const [boostIndex, setBoostIndex] = useState(0);
  const [showBoostPay, setShowBoostPay] = useState(false);
  const [loading, setLoading] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [tiers, setTiers] = useState(TIERS);
  const [boosts, setBoosts] = useState(FALLBACK_BOOSTS);
  const [activePlan, setActivePlan] = useState(null);
  const [boostInfo, setBoostInfo] = useState({ active: false, credits: 0 });
  const [errorText, setErrorText] = useState('');
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const tierPager = useRef(null);

  const selectedTier = tiers[tierIndex] || tiers[0];
  const selectedSub = useMemo(() => {
    const slot = selectedTier?.periods?.[period] || selectedTier?.periods?.month;
    if (!slot) return null;
    return {
      id: slot.id,
      kind: 'subscription',
      name: selectedTier.name,
      price: slot.price,
      period: slot.period,
    };
  }, [period, selectedTier]);

  const selectedBoost = boosts[boostIndex] || boosts[0];

  useEffect(() => {
    getSubscriptionMe()
      .then((data) => {
        setRazorpayConfigured(Boolean(data?.razorpayConfigured));
        setActivePlan(data?.subscription || null);
        setBoostInfo({
          active: Boolean(data?.boost?.active),
          credits: Math.max(0, Number(data?.boost?.credits) || 0),
        });
        const apiPlans = Array.isArray(data?.plans) ? data.plans : [];
        if (apiPlans.length) {
          const byId = new Map(apiPlans.map((p) => [p.id, p]));
          setTiers(
            TIERS.map((tier) => ({
              ...tier,
              periods: Object.fromEntries(
                Object.entries(tier.periods).map(([key, slot]) => {
                  const api = byId.get(slot.id);
                  return [
                    key,
                    {
                      ...slot,
                      price: api?.price ?? slot.price,
                      period: api?.period || slot.period,
                      id: api?.id || slot.id,
                    },
                  ];
                }),
              ),
              perks:
                byId.get(tier.periods.month.id)?.perks?.length
                  ? byId.get(tier.periods.month.id).perks
                  : tier.perks,
              tagline: byId.get(tier.periods.month.id)?.tagline || tier.tagline,
              badge: byId.get(tier.periods.month.id)?.badge || tier.badge,
            })),
          );
          const nextBoosts = apiPlans
            .filter((p) => p.kind === 'boost' || String(p.id).startsWith('boost_'))
            .map((plan) => {
              const fallback =
                FALLBACK_BOOSTS.find((row) => row.id === plan.id) || FALLBACK_BOOSTS[0];
              return {
                ...fallback,
                ...plan,
                perks:
                  Array.isArray(plan.perks) && plan.perks.length
                    ? plan.perks
                    : fallback.perks,
              };
            });
          if (nextBoosts.length) setBoosts(nextBoosts);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!route.params?.paid) return;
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
        });
      })
      .catch(() => {});
    navigation.setParams?.({ paid: undefined });
  }, [navigation, route.params?.paid]);

  const buy = async (plan) => {
    if (!plan) return;
    setLoading(true);
    setErrorText('');
    const isBoost = plan.kind === 'boost';
    try {
      if (razorpayConfigured) {
        const order = await createRazorpayOrder(plan.id);
        navigation.navigate('RazorpayCheckout', { order, planId: plan.id });
        return;
      }
      await purchasePlan(plan.id);
      setSuccess({
        visible: true,
        title: isBoost ? 'Boost pack added' : 'Plan activated',
        message: isBoost
          ? `${plan.name} is ready to use from Likes.`
          : `${plan.name} is ready. Enjoy unlimited likes.`,
      });
      const data = await getSubscriptionMe().catch(() => null);
      setActivePlan(data?.subscription || null);
      setBoostInfo({
        active: Boolean(data?.boost?.active),
        credits: Math.max(0, Number(data?.boost?.credits) || 0),
      });
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(plan.id);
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

  const onTierScrollEnd = (e) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / (CARD_W + CARD_GAP));
    const clamped = Math.max(0, Math.min(tiers.length - 1, next));
    setTierIndex(clamped);
    setShowPay(true);
  };

  return (
    <InkScaffold title="Plans" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText style={styles.headline}>Your gateway to{'\n'}Handles privileges</AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          Swipe Handles+, Pro, or Premium — then pick Week, Month, or Year and pay.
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

        <AppText style={styles.sectionTitle}>Membership</AppText>
        <View style={styles.tabs}>
          {PERIOD_TABS.map((tab) => {
            const on = period === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  setPeriod(tab.id);
                  setShowPay(true);
                }}
                style={[styles.tab, on && styles.tabOn]}
              >
                <AppText style={[styles.tabText, on && styles.tabTextOn]}>{tab.label}</AppText>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          ref={tierPager}
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={CARD_W + CARD_GAP}
          snapToAlignment="start"
          disableIntervalMomentum
          contentContainerStyle={styles.tierPager}
          onMomentumScrollEnd={onTierScrollEnd}
          onScrollEndDrag={onTierScrollEnd}
        >
          {tiers.map((tier, index) => (
            <View key={tier.id} style={{ width: CARD_W, marginRight: CARD_GAP }}>
              <TierCard
                tier={tier}
                billing={period}
                selected={index === tierIndex}
                onSelect={() => {
                  setTierIndex(index);
                  setShowPay(true);
                  tierPager.current?.scrollTo({
                    x: index * (CARD_W + CARD_GAP),
                    animated: true,
                  });
                }}
              />
            </View>
          ))}
        </ScrollView>

        <View style={styles.dots}>
          {tiers.map((tier, i) => (
            <View
              key={tier.id}
              style={[styles.dot, i === tierIndex && styles.dotActive]}
            />
          ))}
        </View>

        {showPay && selectedSub ? (
          <Pressable
            style={({ pressed }) => [styles.cta, { opacity: pressed || loading ? 0.85 : 1 }]}
            onPress={() => buy(selectedSub)}
            disabled={loading}
          >
            <AppText variant="button" color={CANVAS} align="center">
              {loading
                ? 'Please wait…'
                : `Continue and pay · ₹${selectedSub.price}`}
            </AppText>
          </Pressable>
        ) : (
          <Pressable style={styles.ctaOutline} onPress={() => setShowPay(true)}>
            <AppText style={styles.ctaOutlineText} align="center">
              Select your plan
            </AppText>
          </Pressable>
        )}
        <AppText align="center" color={INK_MUTED} style={styles.cancelNote}>
          Cancel anytime
        </AppText>

        <View style={styles.divider} />

        <AppText style={styles.sectionTitle}>Boosts</AppText>
        <AppText color={INK_MUTED} style={styles.sectionCopy}>
          Swipe packs, then pay when you’re ready.
        </AppText>

        {boostInfo.credits > 0 || boostInfo.active ? (
          <View style={styles.boostBanner}>
            <AppText style={styles.boostTitle}>
              {boostInfo.credits} Boost{boostInfo.credits === 1 ? '' : 's'} ready
              {boostInfo.active ? ' · live now' : ''}
            </AppText>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={CARD_W + CARD_GAP}
          snapToAlignment="start"
          disableIntervalMomentum
          contentContainerStyle={styles.tierPager}
          onMomentumScrollEnd={(e) => {
            const next = Math.round(
              e.nativeEvent.contentOffset.x / (CARD_W + CARD_GAP),
            );
            setBoostIndex(Math.max(0, Math.min(boosts.length - 1, next)));
            setShowBoostPay(true);
          }}
        >
          {boosts.map((plan, index) => (
            <Pressable
              key={plan.id}
              style={{ width: CARD_W, marginRight: CARD_GAP }}
              onPress={() => {
                setBoostIndex(index);
                setShowBoostPay(true);
              }}
            >
              <BoostCard plan={plan} />
            </Pressable>
          ))}
        </ScrollView>

        {boosts.length > 1 ? (
          <View style={styles.dots}>
            {boosts.map((plan, i) => (
              <View
                key={plan.id}
                style={[styles.dot, i === boostIndex && styles.dotActive]}
              />
            ))}
          </View>
        ) : null}

        {showBoostPay && selectedBoost ? (
          <Pressable
            style={({ pressed }) => [
              styles.cta,
              { opacity: pressed || loading ? 0.85 : 1 },
            ]}
            onPress={() => buy({ ...selectedBoost, kind: 'boost' })}
            disabled={loading}
          >
            <AppText variant="button" color={CANVAS} align="center">
              {loading
                ? 'Please wait…'
                : `Continue and pay · ₹${selectedBoost.price}`}
            </AppText>
          </Pressable>
        ) : (
          <Pressable style={styles.ctaOutline} onPress={() => setShowBoostPay(true)}>
            <AppText style={styles.ctaOutlineText} align="center">
              Select Boost pack
            </AppText>
          </Pressable>
        )}

        {errorText ? (
          <AppText align="center" style={styles.errorInline}>
            {errorText}
          </AppText>
        ) : null}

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
  content: { paddingBottom: 40 },
  headline: {
    marginTop: 6,
    marginBottom: 10,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: INK,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
  },
  copy: { lineHeight: 22, marginBottom: 20, maxWidth: 360 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: INK,
    marginBottom: 12,
    fontFamily: BrandFont.ui,
  },
  sectionCopy: { marginTop: -4, marginBottom: 14, lineHeight: 20, fontSize: 13 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(30,33,45,0.05)',
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabOn: { backgroundColor: ACCENT },
  tabText: {
    color: INK_MUTED,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  tabTextOn: { color: '#FFFFFF' },
  tierPager: { paddingRight: 8 },
  planCard: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(0,171,187,0.28)',
    backgroundColor: CANVAS,
    marginBottom: 8,
  },
  planCardSelected: {
    borderColor: ACCENT,
    borderWidth: 2,
  },
  planBanner: {
    backgroundColor: ACCENT,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  planBannerText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
    flexShrink: 1,
  },
  planBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  planBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  planBody: { padding: 16, gap: 10 },
  tierTagline: { fontSize: 13, lineHeight: 18, marginBottom: 2 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  check: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,171,187,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkMark: { color: ACCENT, fontSize: 12, fontWeight: '700' },
  featureText: {
    flex: 1,
    color: INK,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: BrandFont.uiRegular,
  },
  planPrice: {
    marginTop: 6,
    color: INK,
    fontSize: 22,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  planPeriod: {
    color: INK_MUTED,
    fontSize: 13,
    fontWeight: '500',
    fontFamily: BrandFont.uiRegular,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
    marginTop: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(30,33,45,0.18)',
  },
  dotActive: { width: 18, backgroundColor: ACCENT },
  cta: {
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaOutline: {
    minHeight: 56,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CANVAS,
  },
  ctaOutlineText: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 16,
    fontFamily: BrandFont.ui,
  },
  cancelNote: { marginTop: 12, fontSize: 13 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: INK_LINE,
    marginVertical: 26,
  },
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
  boostBanner: {
    marginBottom: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(30,33,45,0.05)',
    borderWidth: 1,
    borderColor: INK_LINE,
  },
  boostTitle: { color: INK, fontWeight: '700', fontSize: 14 },
  errorInline: { color: '#E4574C', marginTop: 12, fontSize: 13 },
  restore: { marginTop: 18, paddingVertical: 8 },
});

export default SubscriptionScreen;
