import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../AppText';
import { IconClose } from '../icons/SvgIcon';
import { getSubscriptionPackages } from '../../services/accountService';
import { ACCENT, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const GOLD = '#C6A15B';
const TEAL = ACCENT;

const PERIOD_ORDER = ['week', 'month', 'year'];

const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const resolvePriced = (row = {}) => {
  const discountPercent = Math.max(0, Math.min(99, Math.round(Number(row.discountPercent) || 0)));
  if (row.originalPrice != null && Number(row.originalPrice) > 0) {
    const originalPrice = Number(row.originalPrice);
    const price = Number(row.salePrice ?? row.price) || originalPrice;
    return { originalPrice, price, onSale: discountPercent > 0 && price < originalPrice };
  }
  const originalPrice = Number(row.price) || 0;
  const price = discountPercent
    ? Math.max(1, Math.round((originalPrice * (100 - discountPercent)) / 100))
    : originalPrice;
  return { originalPrice, price, onSale: discountPercent > 0 && price < originalPrice };
};

const quotaLine = (duration) => {
  const likes = Number(duration?.likeLimit);
  const greets = Number(duration?.greetingLimit);
  const likePart = !Number.isFinite(likes) || likes < 0 ? '∞ likes' : `${likes} likes`;
  const greetPart =
    !Number.isFinite(greets) || greets < 0
      ? '∞ greetings'
      : greets === 0
        ? 'No greetings'
        : `${greets} greetings`;
  return `${likePart} · ${greetPart}`;
};

const membershipPackages = (catalog) =>
  (catalog?.packages || []).filter((pkg) => pkg.kind !== 'boost' && pkg.status !== 'inactive');

const isRecommended = (pkg) => {
  const badge = String(pkg?.badge || '').toLowerCase();
  const weight = String(pkg?.weight || '');
  return badge.includes('popular') || badge.includes('recommended') || weight === 'aspirational';
};

const navigateToPlans = (navigation) => {
  const parent = navigation?.getParent?.();
  if (parent) parent.navigate('Elite');
  else navigation?.navigate?.('Subscription');
};

/**
 * Free-like allowance paywall. Plans and prices come from the live catalog.
 */
const LikesPaywall = ({
  visible,
  onClose,
  navigation,
  entitlement,
  onViewPlans,
}) => {
  const insets = useSafeAreaInsets();
  const [catalog, setCatalog] = useState(null);

  const used = Number(entitlement?.used) || 0;
  const limit = Math.max(1, Number(entitlement?.limit) || 5);

  useEffect(() => {
    if (!visible) return undefined;
    let alive = true;
    getSubscriptionPackages()
      .then((data) => {
        if (alive) setCatalog(data || null);
      })
      .catch(() => {
        if (alive) setCatalog(null);
      });
    return () => {
      alive = false;
    };
  }, [visible]);

  const packages = useMemo(() => membershipPackages(catalog), [catalog]);
  const recommended = useMemo(
    () => packages.find(isRecommended) || packages[1] || packages[0] || null,
    [packages],
  );
  const benefits = useMemo(() => {
    const labels = [];
    const seen = new Set();
    packages.forEach((pkg) => {
      (pkg.features || []).forEach((feature) => {
        const label = feature?.label;
        if (!label || seen.has(label)) return;
        seen.add(label);
        labels.push(label);
      });
    });
    return labels.slice(0, 5);
  }, [packages]);

  const goPlans = () => {
    onClose?.();
    if (onViewPlans) onViewPlans();
    else navigateToPlans(navigation);
  };

  return (
    <Modal
      visible={Boolean(visible)}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Dismiss" />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 16) + 8 },
          ]}
        >
          <View style={styles.handle} />
          <Pressable
            onPress={onClose}
            style={styles.close}
            hitSlop={12}
            accessibilityLabel="Close"
          >
            <IconClose color={INK} size={20} />
          </Pressable>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            <View style={styles.goldChip}>
              <AppText style={styles.goldChipText}>Membership</AppText>
            </View>
            <AppText style={styles.title}>You've used all your free likes!</AppText>
            <AppText style={styles.subtitle}>
              Upgrade your membership to continue connecting with people you like.
            </AppText>

            <View style={styles.meter}>
              <AppText style={styles.meterLabel}>
                {Math.min(used, limit)}/{limit} free likes consumed
              </AppText>
              <View style={styles.meterTrack}>
                <View style={[styles.meterFill, { width: '100%' }]} />
              </View>
            </View>

            {benefits.length ? (
              <View style={styles.benefits}>
                {benefits.map((label) => (
                  <View key={label} style={styles.benefitRow}>
                    <View style={styles.dot} />
                    <AppText style={styles.benefitText}>{label}</AppText>
                  </View>
                ))}
              </View>
            ) : null}

            {packages.map((pkg) => {
              const highlight = recommended && (pkg.id === recommended.id || pkg.slug === recommended.slug);
              const durations = PERIOD_ORDER.map((id) =>
                (pkg.durations || []).find((d) => d.id === id || d.duration === id),
              ).filter(Boolean);
              return (
                <Pressable
                  key={pkg.id || pkg.slug}
                  onPress={goPlans}
                  style={[styles.planCard, highlight && styles.planCardHighlight]}
                >
                  <View style={styles.planHead}>
                    <AppText style={styles.planName}>{pkg.name}</AppText>
                    {highlight || pkg.badge ? (
                      <View style={styles.badge}>
                        <AppText style={styles.badgeText}>
                          {pkg.badge || 'Recommended'}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  {pkg.subtitle ? (
                    <AppText style={styles.planSub} numberOfLines={2}>
                      {pkg.subtitle}
                    </AppText>
                  ) : null}
                  <View style={styles.priceRow}>
                    {durations.map((d) => {
                      const priced = resolvePriced(d);
                      return (
                      <View key={d.id || d.planId} style={styles.priceChip}>
                        {priced.onSale ? (
                          <AppText style={styles.priceWas}>{formatInr(priced.originalPrice)}</AppText>
                        ) : null}
                        <AppText style={[styles.priceAmt, priced.onSale && styles.priceAmtSale]}>
                          {formatInr(priced.price)}
                        </AppText>
                        <AppText style={styles.pricePer}>{d.label || d.period}</AppText>
                        <AppText style={styles.priceQuota}>{quotaLine(d)}</AppText>
                      </View>
                      );
                    })}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={goPlans}
            style={({ pressed }) => [styles.cta, pressed && { opacity: 0.9 }]}
          >
            <AppText style={styles.ctaText}>View Plans</AppText>
          </Pressable>
          <Pressable onPress={goPlans} style={styles.upgradeLink}>
            <AppText style={styles.upgradeText}>Upgrade</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(30,33,45,0.46)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    paddingTop: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#1E212D',
        shadowOpacity: 0.18,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: -8 },
      },
      android: { elevation: 16 },
    }),
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(30,33,45,0.12)',
    marginBottom: 4,
  },
  close: {
    position: 'absolute',
    right: 16,
    top: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F4FBFC',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  goldChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(198,161,91,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(198,161,91,0.45)',
    marginBottom: 10,
  },
  goldChipText: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 0.6,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
    textTransform: 'uppercase',
  },
  title: {
    color: INK,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
    paddingRight: 36,
  },
  subtitle: {
    marginTop: 8,
    color: INK_MUTED,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: BrandFont.uiRegular,
  },
  meter: {
    marginTop: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#F4FBFC',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.18)',
  },
  meterLabel: {
    color: INK,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: BrandFont.ui,
    marginBottom: 8,
  },
  meterTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0,171,187,0.16)',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    backgroundColor: TEAL,
    borderRadius: 4,
  },
  benefits: {
    marginTop: 16,
    gap: 8,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: GOLD,
    marginTop: 6,
  },
  benefitText: {
    flex: 1,
    color: INK,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: BrandFont.ui,
  },
  planCard: {
    marginTop: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#F7FAFB',
    borderWidth: 1,
    borderColor: 'rgba(30,33,45,0.08)',
  },
  planCardHighlight: {
    backgroundColor: '#F4FBFC',
    borderColor: TEAL,
    borderWidth: 1.5,
  },
  planHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  planName: {
    color: INK,
    fontSize: 17,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: GOLD,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  planSub: {
    marginTop: 4,
    color: INK_MUTED,
    fontSize: 13,
    fontFamily: BrandFont.uiRegular,
  },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  priceChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.16)',
  },
  priceWas: {
    color: INK_MUTED,
    fontSize: 11,
    textDecorationLine: 'line-through',
    fontFamily: BrandFont.uiRegular,
  },
  priceAmt: {
    color: INK,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  priceAmtSale: {
    color: TEAL,
    fontSize: 14,
  },
  pricePer: {
    color: INK_MUTED,
    fontSize: 11,
    marginTop: 1,
    fontFamily: BrandFont.uiRegular,
  },
  priceQuota: {
    color: TEAL,
    fontSize: 10,
    marginTop: 3,
    fontFamily: BrandFont.uiRegular,
  },
  cta: {
    marginHorizontal: 20,
    marginTop: 8,
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
  upgradeLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  upgradeText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: BrandFont.uiBold,
  },
});

export default LikesPaywall;
export { navigateToPlans };
