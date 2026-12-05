import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import { verifyRazorpayPayment } from '../../services/accountService';
import { INK_MUTED } from '../../theme/brand';

const buildHtml = ({ keyId, orderId, amount, currency, planName, name, email }) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body { font-family: -apple-system, Segoe UI, sans-serif; margin: 0; padding: 24px; background: #fff; color: #1c1c1c; }
    .box { margin-top: 40px; text-align: center; }
    button { background: #00ABBB; color: #fff; border: 0; border-radius: 14px; padding: 14px 22px; font-size: 16px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="box">
    <h2>${planName || 'Handles'} checkout</h2>
    <p>Secure payment powered by Razorpay</p>
    <button id="pay">Pay now</button>
  </div>
  <script>
    const options = {
      key: ${JSON.stringify(keyId)},
      amount: ${Number(amount)},
      currency: ${JSON.stringify(currency || 'INR')},
      name: 'Handles',
      description: ${JSON.stringify(planName || 'Subscription')},
      order_id: ${JSON.stringify(orderId)},
      prefill: {
        name: ${JSON.stringify(name || '')},
        email: ${JSON.stringify(email || '')}
      },
      theme: { color: '#00ABBB' },
      handler: function (response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'success', response }));
      },
      modal: {
        ondismiss: function () {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'dismiss' }));
        }
      }
    };
    document.getElementById('pay').onclick = function () {
      const rzp = new Razorpay(options);
      rzp.open();
    };
    setTimeout(function () {
      const rzp = new Razorpay(options);
      rzp.open();
    }, 400);
  </script>
</body>
</html>
`;

const RazorpayCheckoutScreen = ({ navigation, route }) => {
  const order = route.params?.order || {};
  const planId = route.params?.planId || order.planId;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const handled = useRef(false);

  const html = useMemo(
    () =>
      buildHtml({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        planName: order.planName,
        name: route.params?.name,
        email: route.params?.email,
      }),
    [order, route.params?.email, route.params?.name],
  );

  const onMessage = async (event) => {
    if (handled.current) return;
    let payload = null;
    try {
      payload = JSON.parse(event.nativeEvent.data);
    } catch (_) {
      return;
    }
    if (payload?.type === 'dismiss') {
      navigation.goBack();
      return;
    }
    if (payload?.type !== 'success' || !payload.response) return;
    handled.current = true;
    setBusy(true);
    try {
      await verifyRazorpayPayment({
        planId,
        ...payload.response,
      });
      navigation.replace('Subscription', { paid: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Payment verification failed');
      setBusy(false);
      handled.current = false;
    }
  };

  return (
    <InkScaffold title="Checkout" onBack={() => navigation.goBack()}>
      {busy ? (
        <View style={styles.center}>
          <AppLoader size="medium" />
          <AppText color={INK_MUTED} style={{ marginTop: 12 }}>
            Confirming payment…
          </AppText>
        </View>
      ) : (
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          onMessage={onMessage}
          startInLoadingState
          renderLoading={() => <AppLoader size="medium" fullScreen />}
          style={styles.web}
        />
      )}
      {error ? (
        <AppText color="#E4574C" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { padding: 16, textAlign: 'center' },
});

export default RazorpayCheckoutScreen;
