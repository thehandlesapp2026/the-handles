import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import {
  createRazorpayOrder,
  getSubscriptionMe,
  listPlanCoupons,
  purchasePlan,
} from '../../services/accountService';
import { isEmailUnverifiedError, openVerifyEmail } from '../../navigation/navigationRef';

const APP_LOGO = require('../../assets/branding/logo.png');
const CHARCOAL = '#1A1C1E';

const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const IconTag = ({ color = ACCENT, size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M20.6 13.1 12.9 20.8a2 2 0 0 1-2.8 0L3.2 13.9a2 2 0 0 1 0-2.8L10.9 3.4A2 2 0 0 1 12.3 3H19a2 2 0 0 1 2 2v6.7a2 2 0 0 1-.4 1.4Z"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Path d="M16.2 7.8h.01" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
  </Svg>
);

const CouponCheckoutScreen = ({ navigation, route }) => {
  const plan = route.params?.plan || {};
  const planId = plan.id || route.params?.planId;
  const kind = plan.kind || route.params?.kind || 'subscription';
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [planPrice, setPlanPrice] = useState(Number(plan.price) || 0);
  const [planName, setPlanName] = useState(plan.name || 'Plan');
  const [selectedCode, setSelectedCode] = useState('');
  const [typedCode, setTypedCode] = useState('');
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  const selected = useMemo(
    () => coupons.find((row) => row.code === selectedCode && row.eligible) || null,
    [coupons, selectedCode],
  );
  const payable = selected ? selected.payable : planPrice;
  const saveAmount = selected ? selected.saveAmount : 0;

  const load = useCallback(async () => {
    if (!planId) {
      setErrorText('Choose a plan first.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorText('');
    try {
      const [couponData, me] = await Promise.all([
        listPlanCoupons(planId),
        getSubscriptionMe().catch(() => null),
      ]);
      setCoupons(Array.isArray(couponData?.coupons) ? couponData.coupons : []);
      setPlanPrice(Number(couponData?.plan?.price) || Number(plan.price) || 0);
      setPlanName(couponData?.plan?.name || plan.name || 'Plan');
      setRazorpayConfigured(Boolean(me?.razorpayConfigured));
    } catch (error) {
      setErrorText(error?.response?.data?.message || 'Could not load coupons.');
    } finally {
      setLoading(false);
    }
  }, [plan.price, plan.name, planId]);

  useEffect(() => {
    load();
  }, [load]);

  const applyTyped = () => {
    const code = String(typedCode || '').trim().toUpperCase();
    if (!code) {
      setErrorText('Enter a coupon code.');
      return;
    }
    if (loading) {
      setErrorText('Coupons are still loading. Try again in a moment.');
      return;
    }
    const match = coupons.find((row) => row.code === code);
    if (!match) {
      setSelectedCode('');
      setErrorText('That coupon is not valid for this plan.');
      return;
    }
    if (!match.eligible) {
      setSelectedCode('');
      setErrorText(match.reason || 'This coupon cannot be used.');
      return;
    }
    setErrorText('');
    setTypedCode(match.code);
    setSelectedCode(match.code);
  };

  const finishPaid = () => {
    const names = navigation.getState?.()?.routeNames || [];
    if (names.includes('EliteHome')) {
      navigation.navigate('EliteHome', { paid: true });
      return;
    }
    if (names.includes('Subscription')) {
      navigation.navigate('Subscription', { paid: true });
      return;
    }
    navigation.goBack();
  };

  const pay = async () => {
    if (!planId || paying) return;
    setPaying(true);
    setErrorText('');
    try {
      if (razorpayConfigured && payable > 0) {
        const created = await createRazorpayOrder(planId, selectedCode);
        if (created?.freeCheckout) {
          finishPaid();
          return;
        }
        const order = created?.order || created;
        if (!order?.keyId || !order?.orderId) {
          setErrorText('Could not start payment. Try again in a moment.');
          return;
        }
        navigation.navigate('RazorpayCheckout', { order, planId });
        return;
      }
      await purchasePlan(planId, selectedCode);
      finishPaid();
    } catch (error) {
      if (isEmailUnverifiedError(error)) {
        openVerifyEmail();
        return;
      }
      const code = error?.response?.data?.data?.code;
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(planId, selectedCode);
          finishPaid();
          return;
        } catch (inner) {
          setErrorText(inner?.response?.data?.message || 'Purchase failed.');
          return;
        }
      }
      setErrorText(error?.response?.data?.message || 'Purchase failed. Try again.');
    } finally {
      setPaying(false);
    }
  };

  const toggleCoupon = (coupon) => {
    if (!coupon?.eligible) return;
    const on = selectedCode === coupon.code;
    setErrorText('');
    setSelectedCode(on ? '' : coupon.code);
    if (!on) setTypedCode(coupon.code);
  };

  return (
    <InkScaffold title="Apply coupon" onBack={() => navigation.goBack()}>
      <View style={styles.screen}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <AppText style={styles.heroEyebrow}>Handles Premium</AppText>
            <AppText style={styles.heroTitle}>Unlock a better price</AppText>
            <AppText style={styles.heroSub}>
              Apply a coupon that matches this {kind === 'boost' ? 'Boost' : 'plan'}, then continue to payment.
            </AppText>
          </View>

          <View style={styles.bill}>
            <AppText style={styles.planName}>{planName}</AppText>
            <View style={styles.billRow}>
              <AppText style={styles.muted}>Plan amount</AppText>
              <AppText style={styles.ink}>{formatInr(planPrice)}</AppText>
            </View>
            <View style={styles.billRow}>
              <AppText style={styles.muted}>Coupon savings</AppText>
              <AppText style={styles.save}>-{formatInr(saveAmount)}</AppText>
            </View>
            {selected ? (
              <View style={styles.billRow}>
                <AppText style={styles.muted}>Applied coupon</AppText>
                <AppText style={styles.save}>{selected.code}</AppText>
              </View>
            ) : null}
            <View style={[styles.billRow, styles.totalRow]}>
              <AppText style={styles.totalLabel}>To pay</AppText>
              <AppText style={styles.totalValue}>{formatInr(payable)}</AppText>
            </View>
          </View>

          <View style={styles.codeRow}>
            <View style={[styles.inputWrap, errorText ? styles.inputWrapError : null]}>
              <IconTag />
              <TextInput
                value={typedCode}
                onChangeText={(value) => {
                  setTypedCode(value);
                  if (errorText) setErrorText('');
                }}
                autoCapitalize="characters"
                placeholder="Enter coupon code"
                placeholderTextColor={INK_MUTED}
                style={styles.input}
                returnKeyType="done"
                onSubmitEditing={applyTyped}
              />
            </View>
            <Pressable
              onPress={applyTyped}
              android_ripple={{ color: 'rgba(255,255,255,0.28)' }}
              style={({ pressed }) => [styles.applyBtn, pressed && styles.applyBtnPressed]}
            >
              <AppText style={styles.applyText}>Apply</AppText>
            </Pressable>
          </View>
          {errorText ? <AppText style={styles.error}>{errorText}</AppText> : null}

          {loading ? (
            <ActivityIndicator color={ACCENT} style={{ marginTop: 24 }} />
          ) : (
            <>
              <AppText style={styles.section}>Available coupons</AppText>
              {coupons.filter((row) => row.eligible).length === 0 ? (
                <AppText style={styles.muted}>
                  {coupons.length === 0
                    ? `No coupons for this ${kind === 'boost' ? 'Boost' : 'plan'} right now.`
                    : 'No coupon matches this amount yet.'}
                </AppText>
              ) : null}
              {coupons.length === 0 ? null : (
                coupons.map((coupon) => {
                  const on = selectedCode === coupon.code;
                  return (
                    <Pressable
                      key={coupon.id || coupon.code}
                      disabled={!coupon.eligible}
                      onPress={() => toggleCoupon(coupon)}
                      style={[
                        styles.coupon,
                        on && styles.couponOn,
                        !coupon.eligible && styles.couponOff,
                      ]}
                    >
                      <View style={styles.couponMain}>
                        <View style={styles.couponCopy}>
                          <AppText style={styles.code}>{coupon.code}</AppText>
                          <AppText style={styles.couponTitle}>{coupon.title}</AppText>
                          <AppText style={styles.couponDesc}>
                            {coupon.eligible
                              ? coupon.description ||
                                (coupon.discountType === 'percent'
                                  ? `${coupon.discountValue}% off this amount`
                                  : `${formatInr(coupon.discountValue)} off this amount`)
                              : coupon.reason}
                          </AppText>
                        </View>
                        <Image source={APP_LOGO} style={styles.couponLogo} resizeMode="contain" />
                      </View>
                      {coupon.eligible ? (
                        <AppText style={styles.applyLink}>{on ? 'Applied' : 'Apply'}</AppText>
                      ) : (
                        <AppText style={styles.notApplicable}>Not applicable</AppText>
                      )}
                    </Pressable>
                  );
                })
              )}
            </>
          )}

        </ScrollView>

        <View style={styles.payBar}>
          <Pressable
            style={({ pressed }) => [
              styles.pay,
              pressed && styles.payPressed,
              (paying || loading) && styles.payOff,
            ]}
            onPress={pay}
            disabled={paying || loading}
            android_ripple={{ color: 'rgba(255,255,255,0.28)' }}
          >
            <AppText style={styles.payText}>
              {paying ? 'Please wait…' : payable <= 0 ? 'Activate with coupon' : `Pay ${formatInr(payable)}`}
            </AppText>
          </Pressable>
        </View>
      </View>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingBottom: 116 },
  hero: {
    marginTop: 4,
    marginBottom: 18,
    paddingBottom: 4,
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
  bill: {
    borderWidth: 1,
    borderColor: INK_LINE,
    borderRadius: 16,
    padding: 16,
    backgroundColor: CANVAS,
    marginBottom: 16,
  },
  planName: { fontFamily: BrandFont.ui, fontSize: 18, color: INK, marginBottom: 12, fontWeight: '700' },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalRow: { marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: INK_LINE },
  muted: { color: INK_MUTED, fontSize: 13, lineHeight: 18 },
  ink: { color: INK, fontSize: 14, fontWeight: '600' },
  save: { color: ACCENT, fontSize: 14, fontWeight: '700' },
  totalLabel: { color: INK, fontSize: 16, fontWeight: '700' },
  totalValue: { color: INK, fontSize: 18, fontWeight: '800' },
  codeRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  inputWrap: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: INK_LINE,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputWrapError: {
    borderColor: '#C24141',
  },
  input: {
    flex: 1,
    minHeight: 46,
    color: INK,
    paddingVertical: 0,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    fontSize: 16,
  },
  applyBtn: {
    minWidth: 84,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
  applyBtnPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.97 }],
  },
  applyText: { color: '#FFFFFF', fontWeight: '700' },
  section: { color: INK, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  coupon: {
    borderWidth: 1,
    borderColor: INK_LINE,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  couponOn: { borderColor: ACCENT, backgroundColor: 'rgba(0,171,187,0.08)' },
  couponOff: { opacity: 0.55 },
  couponMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  couponCopy: { flex: 1 },
  couponLogo: { width: 44, height: 44, borderRadius: 22 },
  code: {
    color: INK,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    marginBottom: 4,
    fontSize: 18,
    lineHeight: 24,
  },
  couponTitle: {
    color: INK,
    fontFamily: BrandFont.ui,
    fontWeight: '600',
    marginBottom: 4,
    fontSize: 16,
    lineHeight: 24,
  },
  couponDesc: {
    color: INK,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: BrandFont.uiRegular,
  },
  applyLink: { color: ACCENT, marginTop: 4, fontWeight: '700', textAlign: 'right' },
  notApplicable: { color: INK_MUTED, marginTop: 4, fontWeight: '700', textAlign: 'right' },
  error: { color: '#C24141', marginTop: -8, marginBottom: 14, fontSize: 13, lineHeight: 18 },
  payBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: CANVAS,
  },
  pay: {
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    overflow: 'hidden',
  },
  payPressed: { opacity: 0.88 },
  payOff: { opacity: 0.5 },
  payText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: BrandFont.uiBold,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default CouponCheckoutScreen;
