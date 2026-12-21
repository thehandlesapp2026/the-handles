import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  UIManager,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import AppLoader from '../../components/AppLoader';
import SuccessMoment from '../../components/SuccessMoment';
import { isEmailUnverifiedError, openVerifyEmail } from '../../navigation/navigationRef';
import {
  IconBolt,
  IconEye,
  IconEyeOff,
  IconHeart,
  IconPremiumPlus,
  IconRose,
  IconSearch,
  IconStar,
  IconVerified,
} from '../../components/icons/SvgIcon';
import {
  ACCENT,
  CANVAS,
  CANVAS_SOFT,
  INK,
  INK_FAINT,
  INK_LINE,
  INK_MUTED,
} from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import {
  cancelSubscription,
  createRazorpayOrder,
  getSubscriptionMe,
  getSubscriptionPackages,
  purchasePlan,
} from '../../services/accountService';
import { showAppAlert } from '../../components/AppAlertHost';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const IVORY = '#FBF8F3';
const CHARCOAL = '#1A1C1E';
const PLUS_ACCENT = '#5B6B73';
const PREMIUM_ACCENT = ACCENT;
const ULTRA_ACCENT = '#2C3A3D';

const PERIOD_META = [
  { id: 'week', label: 'Weekly', short: 'week', days: 7 },
  { id: 'month', label: 'Monthly', short: 'month', days: 30 },
  { id: 'year', label: 'Yearly', short: 'year', days: 365 },
];

/** Local preview catalog — Plus / Premium / Ultra (all durations) + Boost packs. */
const DUMMY_MEMBERSHIP_CATALOG = {
  packages: [
    {
      id: 'dummy-plus',
      slug: 'plus',
      kind: 'subscription',
      name: 'Plus',
      description: 'A better way to discover meaningful connections.',
      subtitle: 'A better way to discover meaningful connections.',
      badge: '',
      displayOrder: 10,
      accentColor: PLUS_ACCENT,
      ctaLabel: 'Continue with Plus',
      weight: 'accessible',
      lightOnDark: false,
      features: [
        { key: 'likes', label: 'Unlimited likes while subscribed', description: '' },
        { key: 'who', label: 'See who liked you', description: '' },
        { key: 'chat', label: 'Chat with mutual matches', description: '' },
        { key: 'filters', label: 'Advanced preference filters', description: '' },
      ],
      durations: [
        { id: 'week', planId: 'plus_weekly', price: 399, days: 7, period: 'per week', label: 'Weekly' },
        { id: 'month', planId: 'plus_monthly', price: 999, days: 30, period: 'per month', label: 'Monthly' },
        { id: 'year', planId: 'plus_yearly', price: 4999, days: 365, period: 'per year', label: 'Yearly' },
      ],
    },
    {
      id: 'dummy-pro',
      slug: 'pro',
      kind: 'subscription',
      name: 'Premium',
      description: 'More visibility, more control and better matches.',
      subtitle: 'More visibility, more control and better matches.',
      badge: 'Most popular',
      displayOrder: 20,
      accentColor: PREMIUM_ACCENT,
      ctaLabel: 'Continue with Premium',
      weight: 'aspirational',
      lightOnDark: false,
      features: [
        { key: 'plus', label: 'Everything in Plus', description: '' },
        { key: 'priority', label: 'Priority likes in Discover', description: '' },
        { key: 'sticky', label: 'Filters that stick', description: '' },
        { key: 'notify', label: 'Faster match notifications', description: '' },
        { key: 'expire', label: 'See likes before they expire', description: '' },
      ],
      durations: [
        { id: 'week', planId: 'pro_weekly', price: 599, days: 7, period: 'per week', label: 'Weekly' },
        { id: 'month', planId: 'pro_monthly', price: 1499, days: 30, period: 'per month', label: 'Monthly' },
        { id: 'year', planId: 'pro_yearly', price: 7999, days: 365, period: 'per year', label: 'Yearly' },
      ],
    },
    {
      id: 'dummy-ultra',
      slug: 'premium',
      kind: 'subscription',
      name: 'Ultra',
      description: 'The ultimate dating experience with exclusive privileges.',
      subtitle: 'The ultimate dating experience with exclusive privileges.',
      badge: '',
      displayOrder: 30,
      accentColor: ULTRA_ACCENT,
      ctaLabel: 'Unlock Ultra',
      weight: 'exclusive',
      lightOnDark: true,
      features: [
        { key: 'premium', label: 'Everything in Premium', description: '' },
        { key: 'top', label: 'Top placement in Discover', description: '' },
        { key: 'undo', label: 'Undo last pass', description: '' },
        { key: 'incognito', label: 'Incognito browsing', description: '' },
        { key: 'support', label: 'Priority support', description: '' },
      ],
      durations: [
        { id: 'week', planId: 'premium_weekly', price: 799, days: 7, period: 'per week', label: 'Weekly' },
        { id: 'month', planId: 'premium_monthly', price: 1999, days: 30, period: 'per month', label: 'Monthly' },
        { id: 'year', planId: 'premium_yearly', price: 9999, days: 365, period: 'per year', label: 'Yearly' },
      ],
    },
  ],
  boosts: [
    {
      id: 'dummy-boost-1',
      slug: 'boost_1',
      kind: 'boost',
      name: '1 Boost',
      description: 'One hour of extra visibility when you need it.',
      subtitle: 'Stand out for 1 hour — perfect for a peak evening.',
      badge: 'Try it',
      boostCount: 1,
      accentColor: ACCENT,
      ctaLabel: 'Buy 1 Boost',
      features: [
        { key: 'b1', label: '1 profile Boost' },
        { key: 'b2', label: '1 hour of extra visibility' },
        { key: 'b3', label: 'Use anytime' },
      ],
      durations: [
        { id: 'once', planId: 'boost_1', price: 149, days: 0, period: 'one-time', label: 'One-time' },
      ],
    },
    {
      id: 'dummy-boost-2',
      slug: 'boost_2',
      kind: 'boost',
      name: '2 Boosts',
      description: 'Stand out for 1 hour each — great for peak evenings.',
      subtitle: 'Stand out for 1 hour each — great for peak evenings.',
      badge: 'Starter',
      boostCount: 2,
      accentColor: ACCENT,
      ctaLabel: 'Buy 2 Boosts',
      features: [
        { key: 'b1', label: '2 profile Boosts' },
        { key: 'b2', label: '1 hour of extra visibility each' },
        { key: 'b3', label: 'Use anytime' },
      ],
      durations: [
        { id: 'once', planId: 'boost_2', price: 299, days: 0, period: 'one-time', label: 'One-time' },
      ],
    },
    {
      id: 'dummy-boost-5',
      slug: 'boost_5',
      kind: 'boost',
      name: '5 Boosts',
      description: 'More Boosts at a lower price per boost.',
      subtitle: 'More Boosts at a lower price per boost.',
      badge: 'Best deal',
      boostCount: 5,
      accentColor: ACCENT,
      ctaLabel: 'Buy 5 Boosts',
      features: [
        { key: 'b1', label: '5 profile Boosts' },
        { key: 'b2', label: '1 hour of extra visibility each' },
        { key: 'b3', label: 'Use anytime' },
      ],
      durations: [
        { id: 'once', planId: 'boost_5', price: 599, days: 0, period: 'one-time', label: 'One-time' },
      ],
    },
  ],
};

const FEATURE_ICONS = [
  IconHeart,
  IconEye,
  IconVerified,
  IconSearch,
  IconStar,
  IconBolt,
  IconPremiumPlus,
  IconRose,
  IconEyeOff,
];

const weightTheme = (weight, accentColor, lightOnDark) => {
  if (weight === 'exclusive' || lightOnDark) {
    return {
      accent: accentColor || ULTRA_ACCENT,
      surface: '#1E212D',
      selectedSurface: '#15171F',
      lightOnDark: true,
    };
  }
  if (weight === 'aspirational') {
    return {
      accent: accentColor || PREMIUM_ACCENT,
      surface: '#E8F7F8',
      selectedSurface: '#DDF3F5',
      lightOnDark: false,
      highlight: 'Most popular',
    };
  }
  return {
    accent: accentColor || PLUS_ACCENT,
    surface: '#F4F6F7',
    selectedSurface: '#EEF1F2',
    lightOnDark: false,
  };
};

const resolvePriced = (row = {}) => {
  const discountPercent = Math.max(0, Math.min(99, Math.round(Number(row.discountPercent) || 0)));
  if (row.originalPrice != null && Number(row.originalPrice) > 0) {
    const originalPrice = Number(row.originalPrice);
    const price = Number(row.salePrice ?? row.price) || originalPrice;
    return {
      originalPrice,
      price,
      discountPercent,
      onSale: discountPercent > 0 && price < originalPrice,
    };
  }
  const originalPrice = Number(row.price) || 0;
  const price = discountPercent
    ? Math.max(1, Math.round((originalPrice * (100 - discountPercent)) / 100))
    : originalPrice;
  return {
    originalPrice,
    price,
    discountPercent,
    onSale: discountPercent > 0 && price < originalPrice,
  };
};

const mapPackageToTier = (pkg) => {
  const theme = weightTheme(pkg.weight, pkg.accentColor, pkg.lightOnDark);
  const periods = {};
  (pkg.durations || []).forEach((duration) => {
    const key = duration.id || duration.duration;
    if (!['week', 'month', 'year'].includes(key)) return;
    const priced = resolvePriced(duration);
    periods[key] = {
      id: duration.planId,
      price: priced.price,
      originalPrice: priced.originalPrice,
      period: duration.period,
      discountPercent: priced.discountPercent,
      onSale: priced.onSale,
      likeLimit: duration.likeLimit,
      greetingLimit: duration.greetingLimit,
    };
  });
  return {
    id: pkg.slug || pkg.id,
    packageId: pkg.id,
    name: pkg.name,
    displayName: pkg.name,
    ctaVerb: pkg.ctaLabel || `Continue with ${pkg.name}`,
    positioning: pkg.subtitle || pkg.description || '',
    badge: pkg.badge || '',
    terms: pkg.terms || '',
    displayOrder: Number(pkg.displayOrder) || 0,
    features: pkg.features || [],
    weight: pkg.weight || 'accessible',
    ...theme,
    highlight: pkg.badge || theme.highlight,
    periods,
  };
};

const mapBoostPackage = (pkg) => {
  const once = (pkg.durations || []).find((d) => d.id === 'once' || d.duration === 'once')
    || pkg.durations?.[0];
  const priced = resolvePriced(once || {});
  return {
    id: once?.planId || pkg.slug || pkg.id,
    kind: 'boost',
    name: pkg.name,
    price: priced.price || 0,
    originalPrice: priced.originalPrice || 0,
    discountPercent: priced.discountPercent,
    onSale: priced.onSale,
    boostCount: pkg.boostCount || 1,
    period: once?.period || 'one-time',
    badge: pkg.badge || '',
    tagline: pkg.subtitle || pkg.description || '',
    perks: (pkg.features || []).map((f) => f.label).filter(Boolean),
  };
};

const buildComparison = (tiers) => {
  const rows = [];
  const seen = new Set();
  tiers.forEach((tier) => {
    (tier.features || []).forEach((feature) => {
      const key = feature.key || feature.label;
      if (!key || seen.has(key)) return;
      seen.add(key);
      const levels = {};
      tiers.forEach((other) => {
        levels[other.id] = (other.features || []).some(
          (f) => (f.key || f.label) === key || f.label === feature.label,
        );
      });
      rows.push({
        id: key,
        label: feature.label,
        detail: feature.description || '',
        Icon: FEATURE_ICONS[rows.length % FEATURE_ICONS.length],
        levels,
      });
    });
  });
  return rows;
};

const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const monthlyEquivalent = (price, periodId) => {
  const p = Number(price) || 0;
  if (periodId === 'week') return p * (30 / 7);
  if (periodId === 'year') return p / 12;
  return p;
};

const savingsVsMonthly = (tier, periodId) => {
  const monthPrice = Number(tier?.periods?.month?.price) || 0;
  const slot = tier?.periods?.[periodId];
  if (!slot || !monthPrice || periodId === 'month') return 0;
  const equivMonth = monthlyEquivalent(slot.price, periodId);
  if (equivMonth >= monthPrice) return 0;
  return Math.round(((monthPrice - equivMonth) / monthPrice) * 100);
};

const billingExplanation = (periodId) => {
  if (periodId === 'week') {
    return 'One-time charge for 7 days of access. Cancel anytime — you keep access until the period ends.';
  }
  if (periodId === 'year') {
    return 'One-time charge for a year of access. Cancel anytime — you keep access until the period ends.';
  }
  return 'One-time charge for 30 days of access. Cancel anytime — you keep access until the period ends.';
};

const softLayout = () => {
  LayoutAnimation.configureNext(
    LayoutAnimation.create(240, 'easeInEaseOut', 'opacity'),
  );
};

const CheckCell = ({ on, dark }) => (
  <View
    style={[
      styles.checkCell,
      on
        ? { backgroundColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,171,187,0.12)' }
        : { backgroundColor: 'transparent' },
    ]}
  >
    <AppText
      style={[
        styles.checkGlyph,
        { color: on ? (dark ? '#FFFFFF' : ACCENT) : INK_FAINT },
      ]}
    >
      {on ? '✓' : '—'}
    </AppText>
  </View>
);

const MembershipChip = ({ tier, selected, onPress }) => {
  const dark = Boolean(tier.lightOnDark);
  const showBadge = Boolean(tier.highlight && selected);

  return (
    <View style={styles.memberChipWrap}>
      {showBadge ? (
        <View style={[styles.chipRibbon, { backgroundColor: tier.accent }]}>
          <AppText style={styles.chipRibbonText}>{tier.highlight}</AppText>
        </View>
      ) : null}
      <Pressable
        onPress={onPress}
        style={[
          styles.memberChip,
          {
            backgroundColor: selected
              ? tier.selectedSurface || tier.surface
              : IVORY,
            borderColor: selected ? tier.accent : INK_LINE,
            borderWidth: 1,
          },
        ]}
      >
        <AppText
          style={[
            styles.memberName,
            { color: selected && dark ? '#FFFFFF' : CHARCOAL },
            selected && tier.weight === 'exclusive' && styles.memberNameExclusive,
          ]}
          numberOfLines={1}
        >
          {tier.displayName}
        </AppText>
        <View
          style={[
            styles.memberRule,
            {
              backgroundColor: selected
                ? dark
                  ? 'rgba(255,255,255,0.35)'
                  : tier.accent
                : INK_LINE,
            },
          ]}
        />
        <AppText
          style={[
            styles.memberHint,
            { color: selected && dark ? 'rgba(255,255,255,0.72)' : INK_MUTED },
          ]}
          numberOfLines={1}
        >
          {tier.weight === 'accessible'
            ? 'Discover'
            : tier.weight === 'aspirational'
              ? 'Stand out'
              : 'Exclusive'}
        </AppText>
      </Pressable>
    </View>
  );
};

const quotaCopy = (slot) => {
  if (!slot) return '';
  const likes = Number(slot.likeLimit);
  const greets = Number(slot.greetingLimit);
  const likePart = !Number.isFinite(likes) || likes < 0 ? 'Unlimited likes' : `${likes} likes`;
  const greetPart =
    !Number.isFinite(greets) || greets < 0
      ? 'Unlimited greetings'
      : greets === 0
        ? 'No greetings'
        : `${greets} greetings`;
  return `${likePart} · ${greetPart}`;
};

const DurationOption = ({ meta, slot, savings, selected, bestValue, onPress }) => {
  if (!slot) return null;
  const monthly =
    meta.id !== 'month'
      ? formatInr(Math.round(monthlyEquivalent(slot.price, meta.id)))
      : null;
  const quotas = quotaCopy(slot);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.durationCard,
        selected && styles.durationCardOn,
      ]}
    >
      <View style={styles.durationTop}>
        <AppText style={[styles.durationLabel, selected && styles.durationLabelOn]}>
          {meta.label}
        </AppText>
        {bestValue ? (
          <View style={styles.bestPill}>
            <AppText style={styles.bestPillText}>Best value</AppText>
          </View>
        ) : savings > 0 ? (
          <View style={styles.savePill}>
            <AppText style={styles.savePillText}>Save {savings}%</AppText>
          </View>
        ) : null}
      </View>
      {slot.onSale ? (
        <AppText style={styles.durationPriceWas}>{formatInr(slot.originalPrice)}</AppText>
      ) : null}
      <AppText
        style={[
          styles.durationPrice,
          selected && styles.durationPriceOn,
          slot.onSale && styles.durationPriceSale,
        ]}
      >
        {formatInr(slot.price)}
        <AppText style={styles.durationUnit}> / {meta.short}</AppText>
      </AppText>
      {monthly ? (
        <AppText style={styles.durationEquiv}>
          {monthly} / month effective
        </AppText>
      ) : (
        <AppText style={styles.durationEquiv}>Full monthly access</AppText>
      )}
      {quotas ? (
        <AppText style={[styles.durationEquiv, selected && { color: ACCENT }]}>
          {quotas}
        </AppText>
      ) : null}
    </Pressable>
  );
};

const BoostPack = ({ plan, selected, onSelect }) => {
  const count = plan.boostCount || (String(plan.id).includes('5') ? 5 : 2);
  const per = plan.price && count ? Math.round(plan.price / count) : null;

  return (
    <Pressable
      onPress={onSelect}
      style={[styles.boostPack, selected && styles.boostPackOn]}
    >
      <View style={styles.boostPackLeft}>
        <View style={styles.boostGlyph}>
          <IconBolt color={selected ? ACCENT : INK} size={18} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={styles.boostName}>{plan.name}</AppText>
          <AppText style={styles.boostTag}>
            {plan.tagline || 'One-time purchase · use anytime'}
          </AppText>
          {per != null ? (
            <AppText style={styles.boostPer}>{formatInr(per)} per Boost</AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.boostPackRight}>
        {plan.badge ? (
          <AppText style={styles.boostBadge}>{plan.badge}</AppText>
        ) : null}
        {plan.onSale ? (
          <AppText style={styles.durationPriceWas}>{formatInr(plan.originalPrice)}</AppText>
        ) : null}
        <AppText style={[styles.boostPrice, plan.onSale && styles.durationPriceSale]}>
          {formatInr(plan.price)}
        </AppText>
      </View>
    </Pressable>
  );
};

const SubscriptionScreen = ({ navigation, route }) => {
  const [tierIndex, setTierIndex] = useState(0);
  const [period, setPeriod] = useState('month');
  const [boostIndex, setBoostIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [buyingKind, setBuyingKind] = useState(null);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [tiers, setTiers] = useState([]);
  const [boosts, setBoosts] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [boostInfo, setBoostInfo] = useState({ active: false, credits: 0 });
  const [errorText, setErrorText] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [pageCopy, setPageCopy] = useState({
    eyebrow: 'Handles Premium',
    title: 'Connect with more meaningful matches',
    subtitle:
      'Choose Plus, Premium, or Ultra — then pick weekly, monthly, or yearly billing. Prices and benefits come from your live catalog.',
  });
  const [success, setSuccess] = useState({ visible: false, title: '', message: '' });
  const purchaseLock = useRef(false);

  const selectedTier = tiers[tierIndex] || tiers[0];
  const availablePeriods = useMemo(
    () => PERIOD_META.filter((meta) => selectedTier?.periods?.[meta.id]),
    [selectedTier],
  );
  const selectedSub = useMemo(() => {
    const slot =
      selectedTier?.periods?.[period] ||
      selectedTier?.periods?.[availablePeriods[0]?.id] ||
      selectedTier?.periods?.month;
    if (!slot) return null;
    return {
      id: slot.id,
      kind: 'subscription',
      name: selectedTier.displayName || selectedTier.name,
      price: slot.price,
      period: slot.period,
      ctaVerb: selectedTier.ctaVerb,
    };
  }, [availablePeriods, period, selectedTier]);

  const selectedBoost = boosts[boostIndex] || boosts[0];

  const currentTierIndex = useMemo(() => {
    if (
      !activePlan?.eligible ||
      !activePlan.planId ||
      activePlan.planId === 'trial'
    ) {
      return -1;
    }
    return tiers.findIndex((tier) =>
      Object.values(tier.periods || {}).some((slot) => slot.id === activePlan.planId),
    );
  }, [activePlan, tiers]);

  const membershipGate = useMemo(() => {
    if (currentTierIndex < 0 || !selectedTier) {
      return { canBuy: true, label: null };
    }
    if (tierIndex < currentTierIndex) {
      return {
        canBuy: false,
        label: 'Already on a higher plan',
      };
    }
    if (tierIndex === currentTierIndex) {
      return {
        canBuy: false,
        label: 'Current package',
      };
    }
    return { canBuy: true, label: null };
  }, [currentTierIndex, selectedTier, tierIndex]);
  const comparison = useMemo(() => buildComparison(tiers), [tiers]);

  const durationSavings = useMemo(() => {
    const map = {};
    PERIOD_META.forEach((meta) => {
      map[meta.id] = savingsVsMonthly(selectedTier, meta.id);
    });
    return map;
  }, [selectedTier]);

  const bestDurationId = useMemo(() => {
    let best = null;
    let bestSave = 0;
    PERIOD_META.forEach((meta) => {
      const s = durationSavings[meta.id] || 0;
      if (s > bestSave) {
        bestSave = s;
        best = meta.id;
      }
    });
    return bestSave >= 15 ? best : null;
  }, [durationSavings]);

  const applyCatalog = useCallback((catalog) => {
    const nextTiers = (catalog?.packages || [])
      .map(mapPackageToTier)
      .filter((tier) => Object.keys(tier.periods || {}).length > 0);
    const nextBoosts = (catalog?.boosts || []).map(mapBoostPackage).filter((b) => b.price > 0);
    if (nextTiers.length) {
      setTiers(nextTiers);
      setTierIndex((prev) => Math.min(prev, nextTiers.length - 1));
      const preferred = nextTiers[Math.min(1, nextTiers.length - 1)] || nextTiers[0];
      const periodKeys = Object.keys(preferred.periods || {});
      if (periodKeys.length && !preferred.periods.month) {
        setPeriod(periodKeys.includes('month') ? 'month' : periodKeys[0]);
      }
    } else {
      setTiers([]);
    }
    if (catalog?.page) {
      setPageCopy({
        eyebrow: catalog.page.eyebrow || 'Handles Premium',
        title: catalog.page.title || 'Connect with more meaningful matches',
        subtitle:
          catalog.page.subtitle ||
          'Choose Plus, Premium, or Ultra — then pick weekly, monthly, or yearly billing.',
      });
    }
    setBoosts(nextBoosts);
    if (nextBoosts.length) {
      setBoostIndex((prev) => Math.min(prev, nextBoosts.length - 1));
    }
  }, []);

  const refreshMe = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const [data, catalog] = await Promise.all([
        getSubscriptionMe().catch(() => null),
        getSubscriptionPackages().catch(() => null),
      ]);
      setRazorpayConfigured(Boolean(data?.razorpayConfigured));
      setActivePlan(data?.subscription || null);
      setBoostInfo({
        active: Boolean(data?.boost?.active),
        credits: Math.max(0, Number(data?.boost?.credits) || 0),
      });
      const live = catalog?.packages?.length
        ? catalog
        : {
            packages: data?.packages || [],
            boosts: data?.boosts || [],
          };
      // Prefer live catalog; fall back to full dummy set so every category is viewable.
      const source =
        live.packages?.length || live.boosts?.length
          ? {
              packages: live.packages?.length
                ? live.packages
                : DUMMY_MEMBERSHIP_CATALOG.packages,
              boosts: live.boosts?.length
                ? live.boosts
                : DUMMY_MEMBERSHIP_CATALOG.boosts,
            }
          : DUMMY_MEMBERSHIP_CATALOG;
      applyCatalog(source);
    } catch {
      applyCatalog(DUMMY_MEMBERSHIP_CATALOG);
      setCatalogError('Showing sample plans — reconnect to purchase.');
    } finally {
      setCatalogLoading(false);
    }
  }, [applyCatalog]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    if (!selectedTier?.periods) return;
    if (!selectedTier.periods[period]) {
      const next =
        selectedTier.periods.month
          ? 'month'
          : Object.keys(selectedTier.periods)[0];
      if (next) setPeriod(next);
    }
  }, [period, selectedTier]);

  useEffect(() => {
    if (!route.params?.paid) return;
    setSuccess({
      visible: true,
      title: 'Payment successful',
      message: 'Your purchase is ready.',
    });
    refreshMe();
    navigation.setParams?.({ paid: undefined });
  }, [navigation, refreshMe, route.params?.paid]);

  const buy = async (plan, kind) => {
    if (!plan || purchaseLock.current || loading) return;
    const isBoost = plan.kind === 'boost' || kind === 'boost';
    if (!isBoost && !membershipGate.canBuy) {
      setErrorText(
        membershipGate.label === 'Current package'
          ? 'You already have this package. Choose a higher Elite plan to upgrade.'
          : 'You already have a higher plan. Upgrade only.',
      );
      return;
    }
    purchaseLock.current = true;
    setLoading(true);
    setBuyingKind(kind);
    setErrorText('');
    try {
      if (razorpayConfigured) {
        const order = await createRazorpayOrder(plan.id);
        if (!order?.keyId || !order?.orderId) {
          setErrorText('Could not start payment. Try again in a moment.');
          return;
        }
        navigation.navigate('RazorpayCheckout', {
          order,
          planId: plan.id,
        });
        return;
      }
      await purchasePlan(plan.id);
      setSuccess({
        visible: true,
        title: isBoost ? 'Boost pack added' : 'Elite active',
        message: isBoost
          ? `${plan.name} is ready to use from Likes.`
          : `${plan.name} is ready. Enjoy Elite.`,
      });
      await refreshMe();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (isEmailUnverifiedError(error)) {
        openVerifyEmail();
        return;
      }
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(plan.id);
          setSuccess({
            visible: true,
            title: isBoost ? 'Boost pack added' : 'Elite active',
            message: 'Dev checkout used — Razorpay keys can be added later.',
          });
          await refreshMe();
          return;
        } catch (inner) {
          if (isEmailUnverifiedError(inner)) {
            openVerifyEmail();
            return;
          }
          setErrorText(inner?.response?.data?.message || 'Purchase failed.');
          return;
        }
      }
      const msg = error?.response?.data?.message || '';
      if (/cancel/i.test(msg)) {
        setErrorText('Purchase cancelled.');
      } else {
        setErrorText(msg || 'Purchase failed. Try again.');
      }
    } finally {
      setLoading(false);
      setBuyingKind(null);
      purchaseLock.current = false;
    }
  };

  const selectTier = (index) => {
    softLayout();
    setTierIndex(index);
  };

  const selectPeriod = (id) => {
    softLayout();
    setPeriod(id);
  };

  const restore = async () => {
    setErrorText('');
    setLoading(true);
    try {
      const data = await getSubscriptionMe();
      setRazorpayConfigured(Boolean(data?.razorpayConfigured));
      setActivePlan(data?.subscription || null);
      setBoostInfo({
        active: Boolean(data?.boost?.active),
        credits: Math.max(0, Number(data?.boost?.credits) || 0),
      });
      const sub = data?.subscription;
      setSuccess({
        visible: true,
        title: 'Purchases restored',
        message: sub?.eligible
          ? `Active Elite: ${sub.planName || 'Elite'}`
          : 'No active Elite plan found on this account.',
      });
    } catch {
      setErrorText('Could not restore purchases. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const backToProfile = () => {
    const routeNames = navigation.getState()?.routeNames || [];
    if (routeNames.includes('EliteHome')) {
      if (navigation.canGoBack()) navigation.goBack();
      return;
    }
    if (routeNames.includes('MeHome')) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MeHome' }],
      });
      return;
    }
    if (navigation.canGoBack()) navigation.popToTop();
    navigation.getParent()?.navigate('Profile', {
      state: { routes: [{ name: 'MeHome' }] },
    });
  };
  const hideEliteBack = (navigation.getState()?.routeNames || []).includes('EliteHome')
    && !navigation.canGoBack();

  const ctaLabel = () => {
    if (loading && buyingKind === 'subscription') return 'Please wait…';
    if (!selectedSub) return 'Select an Elite plan';
    if (!membershipGate.canBuy) return membershipGate.label;
    if (currentTierIndex >= 0 && tierIndex > currentTierIndex) {
      return `Upgrade to ${selectedTier.displayName} · ${formatInr(selectedSub.price)}`;
    }
    return `${selectedSub.ctaVerb} · ${formatInr(selectedSub.price)}`;
  };

  if (catalogLoading) {
    return (
      <InkScaffold
        title="Elite"
        onBack={hideEliteBack ? undefined : backToProfile}
        right={
          <Pressable onPress={restore} hitSlop={10} disabled={loading}>
            <AppText style={styles.restoreHeader}>Restore</AppText>
          </Pressable>
        }
      >
        <AppLoader size="large" fullScreen />
      </InkScaffold>
    );
  }

  return (
    <InkScaffold
      title="Elite"
      onBack={hideEliteBack ? undefined : backToProfile}
      right={
        <Pressable onPress={restore} hitSlop={10} disabled={loading}>
          <AppText style={styles.restoreHeader}>Restore</AppText>
        </Pressable>
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <AppText style={styles.heroEyebrow}>{pageCopy.eyebrow}</AppText>
          <AppText style={styles.heroTitle}>{pageCopy.title}</AppText>
          <AppText style={styles.heroSub}>{pageCopy.subtitle}</AppText>
        </View>

        {activePlan?.eligible || activePlan?.status === 'cancelled' ? (
          <View style={styles.activeBanner}>
            <AppText style={styles.activeTitle}>
              {activePlan.status === 'cancelled' ? 'Cancelled' : 'Active'} ·{' '}
              {activePlan.planName || 'Elite'}
            </AppText>
            <AppText style={styles.activeCopy}>
              {activePlan.status === 'cancelled'
                ? 'Elite features are off. Renew anytime.'
                : `Valid through ${
                    activePlan.expiresAt
                      ? new Date(activePlan.expiresAt).toDateString()
                      : '—'
                  }`}
            </AppText>
            {activePlan.status !== 'cancelled' &&
            activePlan.planId &&
            activePlan.planId !== 'trial' ? (
              <Pressable
                onPress={() => {
                  showAppAlert(
                    'Cancel Elite?',
                    'Elite features turn off right away. You can renew anytime.',
                    [
                      { text: 'Keep plan', style: 'cancel' },
                      {
                        text: 'Cancel Elite',
                        style: 'destructive',
                        onPress: async () => {
                          setLoading(true);
                          setErrorText('');
                          try {
                            const data = await cancelSubscription();
                            const sub = data?.subscription || data;
                            setActivePlan(
                              sub
                                ? {
                                    ...activePlan,
                                    ...sub,
                                    status: sub.status || 'cancelled',
                                    eligible: false,
                                  }
                                : { ...activePlan, status: 'cancelled', eligible: false },
                            );
                            setSuccess({
                              visible: true,
                              title: 'Elite cancelled',
                              message:
                                'Your Elite plan is cancelled. Renew anytime to unlock likes and other Elite features.',
                            });
                          } catch (error) {
                            setErrorText(
                              error?.response?.data?.message ||
                                'Could not cancel. Try again.',
                            );
                          } finally {
                            setLoading(false);
                          }
                        },
                      },
                    ],
                  );
                }}
                style={styles.cancelMembershipBtn}
                disabled={loading}
              >
                <AppText style={styles.cancelMembershipText}>
                  Cancel Elite
                </AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {catalogError ? (
          <View style={styles.activeBanner}>
            <AppText style={styles.activeTitle}>{catalogError}</AppText>
            <Pressable onPress={refreshMe} style={{ marginTop: 8 }}>
              <AppText style={{ color: ACCENT, fontWeight: '600' }}>Try again</AppText>
            </Pressable>
          </View>
        ) : null}

        {selectedTier ? (
          <>
            <AppText style={styles.sectionLabel}>Elite</AppText>
            <View style={styles.memberRow}>
              {tiers.map((tier, index) => (
                <MembershipChip
                  key={tier.id}
                  tier={tier}
                  selected={index === tierIndex}
                  onPress={() => selectTier(index)}
                />
              ))}
            </View>

            <View
              style={[
                styles.positionCard,
                selectedTier.lightOnDark && styles.positionCardDark,
                {
                  borderColor: selectedTier.accent,
                  backgroundColor: selectedTier.lightOnDark
                    ? selectedTier.selectedSurface
                    : selectedTier.surface,
                },
              ]}
            >
              <AppText
                style={[
                  styles.positionName,
                  selectedTier.lightOnDark && { color: '#FFFFFF' },
                ]}
              >
                {selectedTier.displayName}
              </AppText>
              <AppText
                style={[
                  styles.positionCopy,
                  selectedTier.lightOnDark && { color: 'rgba(255,255,255,0.72)' },
                ]}
              >
                {selectedTier.positioning}
              </AppText>
              {selectedTier.periods?.[period] ? (
                <AppText
                  style={[
                    styles.positionCopy,
                    { marginTop: 8, fontWeight: '600' },
                    selectedTier.lightOnDark && { color: '#FFFFFF' },
                  ]}
                >
                  {quotaCopy(selectedTier.periods[period])}
                </AppText>
              ) : null}
            </View>

            <AppText style={[styles.sectionLabel, { marginTop: 28 }]}>Billing</AppText>
            <View style={styles.durationStack}>
              {availablePeriods.map((meta) => (
                <DurationOption
                  key={meta.id}
                  meta={meta}
                  slot={selectedTier.periods[meta.id]}
                  savings={
                    selectedTier.periods[meta.id]?.discountPercent ||
                    durationSavings[meta.id] ||
                    0
                  }
                  selected={period === meta.id}
                  bestValue={bestDurationId === meta.id}
                  onPress={() => selectPeriod(meta.id)}
                />
              ))}
            </View>
            <AppText style={styles.billingNote}>
              {selectedTier.terms || billingExplanation(period)}
            </AppText>

            <Pressable
              style={({ pressed }) => [
                styles.cta,
                selectedTier.lightOnDark && styles.ctaUltra,
                {
                  opacity:
                    !membershipGate.canBuy ||
                    pressed ||
                    (loading && buyingKind === 'subscription')
                      ? 0.5
                      : 1,
                },
              ]}
              onPress={() => buy(selectedSub, 'subscription')}
              disabled={loading || !selectedSub || !membershipGate.canBuy}
            >
              <AppText style={styles.ctaText}>{ctaLabel()}</AppText>
            </Pressable>
            <AppText style={styles.cancelNote}>
              Amount charged: {selectedSub ? formatInr(selectedSub.price) : '—'}.
              {' '}
              No automatic renewal — renew manually when your period ends.
            </AppText>

            <View style={styles.divider} />

            <AppText style={styles.sectionLabel}>Compare Elite plans</AppText>
            <AppText style={styles.sectionHint}>
              Features configured for each Elite package.
            </AppText>

            <View style={styles.compareCard}>
              <View style={styles.compareHead}>
                <View style={styles.compareFeatureCol} />
                {tiers.map((tier, index) => (
                  <View key={tier.id} style={styles.compareTierCol}>
                    <AppText
                      style={[
                        styles.compareTierLabel,
                        tierIndex === index && { color: tier.accent },
                      ]}
                    >
                      {tier.displayName}
                    </AppText>
                  </View>
                ))}
              </View>

              {comparison.map((row) => {
                const Icon = row.Icon;
                return (
                  <View key={row.id} style={styles.compareRow}>
                    <View style={styles.compareFeatureCol}>
                      <View style={styles.compareIconWrap}>
                        {Icon ? <Icon color={ACCENT} size={16} /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppText style={styles.compareLabel}>{row.label}</AppText>
                        {row.detail ? (
                          <AppText style={styles.compareDetail}>{row.detail}</AppText>
                        ) : null}
                      </View>
                    </View>
                    {tiers.map((tier) => (
                      <View key={tier.id} style={styles.compareTierCol}>
                        <CheckCell on={Boolean(row.levels[tier.id])} />
                      </View>
                    ))}
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        <View style={styles.divider} />

        {boosts.length ? (
          <>
            <AppText style={styles.sectionLabel}>Boosts</AppText>
            <AppText style={styles.sectionHint}>
              One-time purchases — separate from Elite. Use when you want a short
              visibility lift.
            </AppText>

            {boostInfo.credits > 0 || boostInfo.active ? (
              <View style={styles.boostBanner}>
                <IconBolt color={ACCENT} size={16} />
                <AppText style={styles.boostBannerText}>
                  {boostInfo.credits} Boost{boostInfo.credits === 1 ? '' : 's'} ready
                  {boostInfo.active ? ' · live now' : ''}
                </AppText>
              </View>
            ) : null}

            <View style={styles.boostList}>
              {boosts.map((plan, index) => (
                <BoostPack
                  key={plan.id}
                  plan={plan}
                  selected={index === boostIndex}
                  onSelect={() => {
                    softLayout();
                    setBoostIndex(index);
                  }}
                />
              ))}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.boostCta,
                { opacity: pressed || (loading && buyingKind === 'boost') ? 0.88 : 1 },
              ]}
              onPress={() => buy({ ...selectedBoost, kind: 'boost' }, 'boost')}
              disabled={loading || !selectedBoost}
            >
              <AppText style={styles.boostCtaText}>
                {loading && buyingKind === 'boost'
                  ? 'Please wait…'
                  : `Buy ${selectedBoost?.name || 'Boosts'} · ${formatInr(
                      selectedBoost?.price,
                    )}`}
              </AppText>
            </Pressable>
            <AppText style={styles.cancelNote}>
              One-time charge. Boosts do not renew.
            </AppText>
          </>
        ) : null}

        {errorText ? (
          <AppText align="center" style={styles.errorInline}>
            {errorText}
          </AppText>
        ) : null}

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
  content: {
    paddingBottom: 48,
    backgroundColor: CANVAS,
  },
  restoreHeader: {
    color: ACCENT,
    fontSize: 13,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  hero: {
    marginTop: 4,
    marginBottom: 22,
    paddingBottom: 8,
  },
  heroEyebrow: {
    color: ACCENT,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    marginBottom: 10,
  },
  heroTitle: {
    color: CHARCOAL,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
    fontFamily: BrandFont.quote,
    marginBottom: 12,
  },
  heroSub: {
    color: INK_MUTED,
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 340,
    fontFamily: BrandFont.uiRegular,
  },
  cancelMembershipBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  cancelMembershipText: {
    color: '#C0392B',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
  },
  activeBanner: {
    marginBottom: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(0,171,187,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.22)',
  },
  activeTitle: {
    color: ACCENT,
    fontWeight: '600',
    fontSize: 14,
    fontFamily: BrandFont.ui,
  },
  activeCopy: {
    marginTop: 4,
    fontSize: 13,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  sectionLabel: {
    fontSize: 13,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionHint: {
    marginTop: -6,
    marginBottom: 14,
    fontSize: 13,
    lineHeight: 19,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  memberRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  memberChipWrap: {
    flex: 1,
    paddingTop: 12,
  },
  memberChip: {
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingBottom: 12,
    paddingTop: 14,
    height: 100,
    justifyContent: 'center',
  },
  chipRibbon: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    zIndex: 2,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  chipRibbonText: {
    color: '#FFFFFF',
    fontSize: 8,
    letterSpacing: 0.3,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  memberName: {
    fontSize: 18,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    marginBottom: 8,
  },
  catalogLoader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    minHeight: 180,
  },
  memberNameExclusive: {
    letterSpacing: 0.4,
  },
  memberRule: {
    height: 2,
    width: 28,
    borderRadius: 2,
    marginBottom: 8,
  },
  memberHint: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: BrandFont.uiRegular,
  },
  positionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  positionCardDark: {},
  positionName: {
    fontSize: 16,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    color: CHARCOAL,
    marginBottom: 6,
  },
  positionCopy: {
    fontSize: 14,
    lineHeight: 21,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  durationStack: {
    gap: 10,
  },
  durationCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: INK_LINE,
    backgroundColor: IVORY,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  durationCardOn: {
    borderColor: ACCENT,
    borderWidth: 1.5,
    backgroundColor: '#F2FBFC',
  },
  durationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  durationLabel: {
    fontSize: 14,
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  durationLabelOn: {
    color: ACCENT,
  },
  bestPill: {
    backgroundColor: CHARCOAL,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  bestPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
    letterSpacing: 0.3,
  },
  savePill: {
    backgroundColor: 'rgba(0,171,187,0.12)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  savePillText: {
    color: ACCENT,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  durationPriceWas: {
    fontSize: 13,
    color: INK_MUTED,
    textDecorationLine: 'line-through',
    fontFamily: BrandFont.uiRegular,
    marginBottom: 2,
  },
  durationPrice: {
    fontSize: 22,
    color: CHARCOAL,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
  },
  durationPriceOn: {
    color: INK,
  },
  durationPriceSale: {
    color: ACCENT,
    fontWeight: '700',
  },
  durationUnit: {
    fontSize: 13,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    fontWeight: '500',
  },
  durationEquiv: {
    marginTop: 4,
    fontSize: 12,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  billingNote: {
    marginTop: 10,
    marginBottom: 18,
    fontSize: 12,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  cta: {
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  ctaUltra: {
    backgroundColor: ULTRA_ACCENT,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    textAlign: 'center',
  },
  cancelNote: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 18,
    color: INK_MUTED,
    textAlign: 'center',
    fontFamily: BrandFont.uiRegular,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: INK_LINE,
    marginVertical: 28,
  },
  compareCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: INK_LINE,
    backgroundColor: CANVAS_SOFT,
    overflow: 'hidden',
  },
  compareHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
    backgroundColor: IVORY,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  compareFeatureCol: {
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingRight: 4,
  },
  compareTierCol: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareTierLabel: {
    fontSize: 11,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    color: INK_MUTED,
  },
  compareIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(0,171,187,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  compareLabel: {
    fontSize: 13,
    color: CHARCOAL,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  compareDetail: {
    fontSize: 11,
    color: INK_MUTED,
    marginTop: 2,
    fontFamily: BrandFont.uiRegular,
  },
  checkCell: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkGlyph: {
    fontSize: 13,
    fontWeight: '700',
  },
  boostBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: IVORY,
    borderWidth: 1,
    borderColor: INK_LINE,
  },
  boostBannerText: {
    color: INK,
    fontSize: 13,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  boostList: {
    gap: 10,
    marginBottom: 14,
  },
  boostPack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: INK_LINE,
    backgroundColor: IVORY,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  boostPackOn: {
    borderColor: ACCENT,
    borderWidth: 1.5,
    backgroundColor: '#F2FBFC',
  },
  boostPackLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  boostGlyph: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: CANVAS,
    borderWidth: 1,
    borderColor: INK_LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boostName: {
    fontSize: 15,
    color: CHARCOAL,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
  },
  boostTag: {
    marginTop: 2,
    fontSize: 12,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  boostPer: {
    marginTop: 4,
    fontSize: 12,
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
  },
  boostPackRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  boostBadge: {
    fontSize: 10,
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontWeight: '700',
  },
  boostPrice: {
    fontSize: 18,
    color: CHARCOAL,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
  },
  boostCta: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: CHARCOAL,
    backgroundColor: CANVAS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  boostCtaText: {
    color: CHARCOAL,
    fontSize: 15,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
  },
  errorInline: {
    color: '#C23B32',
    marginTop: 16,
    fontSize: 13,
    fontFamily: BrandFont.uiRegular,
  },
});

export default SubscriptionScreen;
