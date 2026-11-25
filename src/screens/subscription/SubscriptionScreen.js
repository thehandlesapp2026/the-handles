import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { CANVAS, INK, INK_MUTED } from '../../theme/brand';
import {
  createRazorpayOrder,
  getSubscriptionMe,
  purchasePlan,
} from '../../services/accountService';
import AppToast from '../../components/AppToast';

const FALLBACK_PLANS = [
  {
    id: 'plus',
    name: 'Plus',
    price: 499,
    period: 'per month',
    perks: ['See who liked you', 'Advanced filters', '1 free Boost / week'],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 999,
    period: 'per month',
    perks: ['Unlimited Likes*', 'Priority Likes', 'Extra Roses'],
  },
];

const SubscriptionScreen = ({ navigation, route }) => {
  const [selected, setSelected] = useState('premium');
  const [loading, setLoading] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [toast, setToast] = useState({ visible: false, title: '', message: '' });

  useEffect(() => {
    getSubscriptionMe()
      .then((data) => {
        setRazorpayConfigured(Boolean(data?.razorpayConfigured));
        if (data?.plans?.length) {
          setPlans(
            data.plans.map((plan) => ({
              id: plan.id,
              name: plan.name,
              price: plan.price,
              period: 'per month',
              perks:
                FALLBACK_PLANS.find((row) => row.id === plan.id)?.perks || [
                  'Unlimited likes',
                  'Chat with matches',
                ],
            })),
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (route.params?.paid) {
      setToast({
        visible: true,
        title: 'Your payment was successful',
        message: 'Your package is active.',
      });
      navigation.setParams?.({ paid: undefined });
    }
  }, [navigation, route.params?.paid]);

  const pay = async () => {
    setLoading(true);
    try {
      if (razorpayConfigured) {
        const order = await createRazorpayOrder(selected);
        navigation.navigate('RazorpayCheckout', {
          order,
          planId: selected,
        });
        return;
      }
      // Dev fallback until Razorpay keys are added.
      await purchasePlan(selected);
      setToast({
        visible: true,
        title: 'Your payment was successful',
        message: 'Test purchase active. Add Razorpay keys for live checkout.',
      });
    } catch (error) {
      const code = error?.response?.data?.data?.code;
      if (code === 'RAZORPAY_NOT_CONFIGURED') {
        try {
          await purchasePlan(selected);
          setToast({
            visible: true,
            title: 'Test purchase active',
            message: 'Razorpay keys not set yet — used development checkout.',
          });
          return;
        } catch (inner) {
          setToast({
            visible: true,
            title: 'Purchase failed',
            message: inner?.response?.data?.message || 'Try again.',
          });
          return;
        }
      }
      setToast({
        visible: true,
        title: 'Purchase failed',
        message: error?.response?.data?.message || 'Try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <InkScaffold title="Handles+" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="hero" color={INK} style={styles.headline}>
          Date with{'\n'}intention
        </AppText>
        <AppText color={INK_MUTED} style={styles.copy}>
          {razorpayConfigured
            ? 'Pay securely with Razorpay. Chat stays unlocked after mutual likes while your plan is active.'
            : 'Razorpay keys not added yet — development checkout is available. Paste keys in backend/.env when ready.'}
        </AppText>

        {plans.map((plan) => {
          const active = selected === plan.id;
          return (
            <Pressable key={plan.id} onPress={() => setSelected(plan.id)} style={styles.planRow}>
              <View style={styles.planTop}>
                <AppText variant="subheading" color={INK}>
                  {plan.name}
                </AppText>
                <View
                  style={[styles.dot, active && { backgroundColor: INK, borderColor: INK }]}
                />
              </View>
              <AppText variant="heading" color={INK} style={styles.price}>
                ₹{plan.price}
                <AppText variant="caption" color={INK_MUTED}>
                  {'  '}
                  {plan.period}
                </AppText>
              </AppText>
              {plan.perks.map((perk) => (
                <AppText key={perk} color={INK_MUTED} style={styles.perk}>
                  {perk}
                </AppText>
              ))}
            </Pressable>
          );
        })}

        <Pressable
          style={({ pressed }) => [styles.cta, { opacity: pressed ? 0.85 : 1 }]}
          onPress={pay}
        >
          <AppText variant="button" color={CANVAS} align="center">
            {loading
              ? 'Please wait…'
              : razorpayConfigured
                ? `Pay with Razorpay · ${selected === 'plus' ? 'Plus' : 'Premium'}`
                : `Continue with ${selected === 'plus' ? 'Plus' : 'Premium'}`}
          </AppText>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} style={styles.restore}>
          <AppText align="center" color={INK_MUTED}>
            Restore purchases
          </AppText>
        </Pressable>
        <AppToast
          visible={toast.visible}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
        />
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 36 },
  headline: { letterSpacing: -1, marginTop: 8, marginBottom: 12 },
  copy: { lineHeight: 22, marginBottom: 28, maxWidth: 340 },
  planRow: {
    paddingVertical: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(30,33,45,0.12)',
  },
  planTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(30,33,45,0.28)',
  },
  price: { marginBottom: 10, letterSpacing: -0.4 },
  perk: { marginTop: 4, lineHeight: 22 },
  cta: {
    marginTop: 28,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restore: { marginTop: 18, paddingVertical: 8 },
});

export default SubscriptionScreen;
