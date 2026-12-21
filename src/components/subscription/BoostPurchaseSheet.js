import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import AppText from '../AppText';
import AppLoader from '../AppLoader';
import { IconBolt, IconClose } from '../icons/SvgIcon';
import { isEmailUnverifiedError, openVerifyEmail } from '../../navigation/navigationRef';
import {
  createRazorpayOrder,
  getSubscriptionMe,
  getSubscriptionPackages,
  purchasePlan,
} from '../../services/accountService';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** Shown when the live catalog has no Boost packs (ids match backend planSeedCatalog). */
const FALLBACK_BOOSTS = [
  { id: 'boost_1', name: '1 Boost', price: 149, boostCount: 1, tagline: 'Stand out for 1 hour — perfect for a peak evening.', kind: 'boost' },
  { id: 'boost_2', name: '2 Boosts', price: 299, boostCount: 2, tagline: 'Stand out for 1 hour each — great for peak evenings.', kind: 'boost' },
  { id: 'boost_5', name: '5 Boosts', price: 599, boostCount: 5, tagline: 'Best value — five hours of extra visibility.', kind: 'boost' },
];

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

const mapBoost = (pkg) => {
  const duration = (pkg.durations || [])[0] || {};
  const priced = resolvePriced({ ...duration, price: duration.price || pkg.price || 0 });
  return {
    id: duration.planId || pkg.slug || pkg.id,
    name: pkg.name || 'Boosts',
    price: priced.price,
    originalPrice: priced.originalPrice,
    onSale: priced.onSale,
    boostCount: Number(pkg.boostCount || duration.boostCount || 1),
    tagline: pkg.subtitle || pkg.description || pkg.tagline || '',
    kind: 'boost',
  };
};

/**
 * Hinge-style Boost purchase bottom sheet — uses live catalog prices only.
 */
const BoostPurchaseSheet = ({ visible, onClose, navigation, onPurchased }) => {
  const [loading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [boosts, setBoosts] = useState([]);
  const [index, setIndex] = useState(0);
  const [credits, setCredits] = useState(0);
  const [errorText, setErrorText] = useState('');
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  const selected = boosts[index] || null;

  const load = async () => {
    setCatalogLoading(true);
    setErrorText('');
    try {
      const [me, catalog] = await Promise.all([
        getSubscriptionMe().catch(() => null),
        getSubscriptionPackages().catch(() => null),
      ]);
      setRazorpayConfigured(Boolean(me?.razorpayConfigured));
      setCredits(Math.max(0, Number(me?.boost?.credits) || 0));
      const rows = (catalog?.boosts || me?.boosts || [])
        .map(mapBoost)
        .filter((b) => b.id && b.price > 0);
      setBoosts(rows.length ? rows : FALLBACK_BOOSTS);
      setIndex(0);
    } catch {
      setBoosts(FALLBACK_BOOSTS);
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    if (visible) load();
  }, [visible]);

  const buy = async () => {
    if (!selected || loading) return;
    setLoading(true);
    setErrorText('');
    try {
      if (razorpayConfigured) {
        const order = await createRazorpayOrder(selected.id);
        onClose?.();
        navigation?.navigate?.('RazorpayCheckout', {
          order,
          planId: selected.id,
        });
        return;
      }
      await purchasePlan(selected.id);
      onPurchased?.(selected);
      onClose?.();
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      const toVerify = () => {
        onClose?.();
        openVerifyEmail();
      };
      if (isEmailUnverifiedError(error)) {
        toVerify();
        return;
      }
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(selected.id);
          onPurchased?.(selected);
          onClose?.();
          return;
        } catch (inner) {
          if (isEmailUnverifiedError(inner)) {
            toVerify();
            return;
          }
          setErrorText(inner?.response?.data?.message || 'Purchase failed.');
          return;
        }
      }
      setErrorText(error?.response?.data?.message || 'Purchase failed.');
    } finally {
      setLoading(false);
    }
  };

  const subtitle = useMemo(() => {
    if (!selected) return '';
    const each =
      selected.boostCount > 1
        ? ` · ${formatInr(Math.round(selected.price / selected.boostCount))} each`
        : '';
    return `${formatInr(selected.price)}${each}`;
  }, [selected]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.sheetHead}>
          <AppText style={styles.title}>Boost your profile for more views</AppText>
          <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
            <IconClose color={INK} size={18} />
          </Pressable>
        </View>
        <AppText style={styles.balance}>
          {credits} Boost{credits === 1 ? '' : 's'} ready
        </AppText>

        {catalogLoading ? (
          <View style={styles.loader}>
            <AppLoader size="large" />
          </View>
        ) : !boosts.length ? (
          <AppText style={styles.empty}>No Boost packs available right now.</AppText>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {boosts.map((pack, i) => {
              const on = i === index;
              return (
                <Pressable
                  key={pack.id}
                  onPress={() => setIndex(i)}
                  style={[styles.card, on && styles.cardOn]}
                >
                  <View style={styles.iconCircle}>
                    <IconBolt color={ACCENT} size={22} />
                  </View>
                  <AppText style={styles.cardName}>
                    {pack.boostCount} Boost{pack.boostCount === 1 ? '' : 's'}
                  </AppText>
                  {pack.onSale ? (
                    <AppText style={styles.cardPriceWas}>{formatInr(pack.originalPrice)}</AppText>
                  ) : null}
                  <AppText style={[styles.cardPrice, pack.onSale && styles.cardPriceSale]}>
                    {formatInr(pack.price)}
                  </AppText>
                  <AppText style={styles.cardHint}>
                    {pack.tagline || 'One-hour visibility each. Use anytime.'}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {boosts.length > 1 ? (
          <View style={styles.dots}>
            {boosts.map((pack, i) => (
              <View key={pack.id} style={[styles.dot, i === index && styles.dotOn]} />
            ))}
          </View>
        ) : null}

        {errorText ? <AppText style={styles.error}>{errorText}</AppText> : null}

        <Pressable
          style={[styles.cta, (!selected || loading) && styles.ctaDisabled]}
          onPress={buy}
          disabled={!selected || loading}
        >
          {loading ? (
            <AppLoader size="small" color={CANVAS} />
          ) : (
            <AppText style={styles.ctaText}>
              {selected
                ? `Get ${selected.boostCount} for ${formatInr(selected.price)}`
                : 'Select a pack'}
            </AppText>
          )}
        </Pressable>
        {selected ? (
          <AppText style={styles.terms}>{subtitle}. One-time purchase.</AppText>
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    backgroundColor: CANVAS,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D8D8D8',
    marginBottom: 12,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 24,
    lineHeight: 30,
    color: INK,
    fontFamily: BrandFont.quote,
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F5',
  },
  balance: {
    marginTop: 8,
    marginBottom: 16,
    color: INK_MUTED,
    fontSize: 13,
    fontFamily: BrandFont.uiRegular,
  },
  loader: { paddingVertical: 40, alignItems: 'center' },
  empty: {
    color: INK_MUTED,
    textAlign: 'center',
    paddingVertical: 28,
    fontFamily: BrandFont.uiRegular,
  },
  carousel: {
    paddingVertical: 8,
    gap: 12,
  },
  card: {
    width: 220,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: INK_LINE,
    padding: 18,
    backgroundColor: '#FFFFFF',
    marginRight: 12,
  },
  cardOn: {
    borderColor: ACCENT,
    borderWidth: 2,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,171,187,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardName: {
    fontSize: 22,
    color: INK,
    fontFamily: BrandFont.quote,
    marginBottom: 4,
  },
  cardPriceWas: {
    fontSize: 12,
    color: INK_MUTED,
    textDecorationLine: 'line-through',
    fontFamily: BrandFont.ui,
    marginBottom: 2,
  },
  cardPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
    marginBottom: 8,
  },
  cardPriceSale: {
    color: ACCENT,
    fontSize: 18,
  },
  cardHint: {
    fontSize: 13,
    lineHeight: 18,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D8D8D8',
  },
  dotOn: {
    backgroundColor: INK,
    width: 16,
  },
  error: {
    color: '#C0392B',
    textAlign: 'center',
    marginBottom: 8,
  },
  cta: {
    marginTop: 8,
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: { opacity: 0.55 },
  ctaText: {
    color: CANVAS,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
  terms: {
    marginTop: 10,
    textAlign: 'center',
    color: INK_MUTED,
    fontSize: 12,
    fontFamily: BrandFont.uiRegular,
  },
});

export default BoostPurchaseSheet;
