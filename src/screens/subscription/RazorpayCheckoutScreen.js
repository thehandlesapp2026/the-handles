import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import InkScaffold from '../../components/layout/InkScaffold';
import AppLoader from '../../components/AppLoader';
import AppText from '../../components/AppText';
import HandlesLockup from '../../components/onboarding/HandlesLockup';
import SuccessMoment from '../../components/SuccessMoment';
import { verifyRazorpayPayment } from '../../services/accountService';
import { CANVAS, INK_MUTED } from '../../theme/brand';

/** Razorpay loads the image from the internet — never use dev API origin here. */
const PUBLIC_CHECKOUT_LOGO =
  'https://handlesapi.vercel.app/uploads/branding/app-logo.png';

const isPublicHttpsUrl = (url) =>
  /^https:\/\//i.test(String(url || '')) &&
  !/localhost|127\.0\.0\.1|192\.168\./i.test(String(url));

const resolveCheckoutLogoUrl = (order) => {
  const fromOrder = order?.logoUrl;
  if (isPublicHttpsUrl(fromOrder)) return fromOrder;
  return PUBLIC_CHECKOUT_LOGO;
};

/** Host page loads Razorpay Standard Checkout and opens the payment modal. */
const buildHtml = ({ keyId, orderId, amount, currency, planName, name, email, logoUrl }) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>html,body{margin:0;padding:0;background:transparent;height:100%;}</style>
</head>
<body>
  <script>
    function post(obj) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }
  </script>
  <script>
    function fail(msg) {
      post({ type: 'failed', message: msg || 'Payment could not start' });
    }
    function openCheckout() {
      if (typeof Razorpay === 'undefined') {
        fail('Could not load Razorpay checkout. Check your connection and try again.');
        return;
      }
      try {
        const options = {
          key: ${JSON.stringify(keyId)},
          amount: ${Number(amount)},
          currency: ${JSON.stringify(currency || 'INR')},
          name: 'Handles',
          description: ${JSON.stringify(planName || '')},
          image: ${JSON.stringify(logoUrl || '')},
          order_id: ${JSON.stringify(orderId)},
          prefill: {
            name: ${JSON.stringify(name || '')},
            email: ${JSON.stringify(email || '')}
          },
          theme: {
            color: '#FFFFFF',
            backdrop_color: '#FFFFFF',
          },
          handler: function (response) {
            post({ type: 'success', response: response });
          },
          modal: {
            ondismiss: function () {
              post({ type: 'dismiss' });
            }
          }
        };
        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function (resp) {
          post({
            type: 'failed',
            message: (resp && resp.error && resp.error.description) || 'Payment failed'
          });
        });
        post({ type: 'opened' });
        rzp.open();
      } catch (e) {
        fail((e && e.message) || 'Checkout failed to open');
      }
    }
    document.addEventListener('DOMContentLoaded', openCheckout);
    setTimeout(openCheckout, 250);
  </script>
</body>
</html>
`;

const RazorpayCheckoutScreen = ({ navigation, route }) => {
  const order = route.params?.order || {};
  const planId = route.params?.planId || order.planId;
  const [busy, setBusy] = useState(false);
  const [paidOk, setPaidOk] = useState(false);
  const [error, setError] = useState('');
  const [overlay, setOverlay] = useState(true);
  const handled = useRef(false);
  const webRef = useRef(null);

  const goAfterPaid = useCallback(() => {
    const names = navigation.getState?.()?.routeNames || [];
    try {
      if (names.includes('EliteHome')) {
        navigation.replace('EliteHome');
        return;
      }
      if (names.includes('Subscription')) {
        navigation.replace('Subscription');
        return;
      }
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (_) {
      if (navigation.canGoBack()) navigation.goBack();
    }
  }, [navigation]);

  const logoUrl = resolveCheckoutLogoUrl(order);
  const orderValid = Boolean(order.keyId && order.orderId && Number(order.amount) >= 100);

  useEffect(() => {
    if (!orderValid) {
      setError('Checkout could not start. Go back and try again.');
      setOverlay(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setOverlay((show) => {
        if (show) {
          setError(
            (prev) =>
              prev ||
              'Checkout is taking too long. Check internet connection and try again.',
          );
        }
        return false;
      });
    }, 20000);
    return () => clearTimeout(timer);
  }, [orderValid]);

  const html = useMemo(
    () =>
      orderValid
        ? buildHtml({
            keyId: order.keyId,
            orderId: order.orderId,
            amount: order.amount,
            currency: order.currency,
            planName: order.planName,
            name: route.params?.name,
            email: route.params?.email,
            logoUrl,
          })
        : '<html><body></body></html>',
    [order, orderValid, route.params?.email, route.params?.name, logoUrl],
  );

  const onMessage = async (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.nativeEvent.data);
    } catch (_) {
      return;
    }

    if (payload?.type === 'opened') {
      setOverlay(false);
      setError('');
      return;
    }
    if (payload?.type === 'dismiss') {
      navigation.goBack();
      return;
    }
    if (payload?.type === 'failed') {
      setOverlay(false);
      setError(payload.message || 'Payment failed. Try again or use another method.');
      handled.current = false;
      return;
    }
    if (payload?.type !== 'success' || !payload.response) return;
    if (handled.current) return;
    handled.current = true;
    setBusy(true);
    setOverlay(false);
    try {
      await verifyRazorpayPayment({
        planId,
        ...payload.response,
      });
      setBusy(false);
      setPaidOk(true);
    } catch (err) {
      setError(err?.response?.data?.message || 'Payment verification failed');
      setBusy(false);
      handled.current = false;
    }
  };

  return (
    <InkScaffold title="" onBack={() => navigation.goBack()}>
      {busy ? (
        <View style={styles.center}>
          <AppLoader size="medium" />
          <AppText color={INK_MUTED} style={styles.wait}>
            Confirming payment…
          </AppText>
        </View>
      ) : (
        <View style={styles.shell}>
          {orderValid ? (
            <WebView
              ref={webRef}
              originWhitelist={['*']}
              source={{ html, baseUrl: 'https://handles.app' }}
              onMessage={onMessage}
              onError={() => {
                setOverlay(false);
                setError('Web checkout failed to load. Try again.');
              }}
              onHttpError={() => {
                setOverlay(false);
                setError('Network error loading checkout. Try again.');
              }}
              javaScriptEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              mixedContentMode="always"
              setSupportMultipleWindows={Platform.OS === 'android'}
              javaScriptCanOpenWindowsAutomatically
              style={styles.checkoutWeb}
              containerStyle={styles.checkoutWeb}
            />
          ) : null}
          {overlay ? (
            <View style={styles.logoStage} pointerEvents="none">
              <HandlesLockup size="hero" />
              <AppText color={INK_MUTED} style={styles.wait}>
                Opening secure checkout…
              </AppText>
            </View>
          ) : null}
        </View>
      )}
      {error ? (
        <AppText color="#E4574C" style={styles.error}>
          {error}
        </AppText>
      ) : null}
      <SuccessMoment
        visible={paidOk}
        title="Payment successful"
        message="Your purchase is ready."
        onDone={goAfterPaid}
      />
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: CANVAS },
  checkoutWeb: {
    ...StyleSheet.absoluteFillObject,
    flex: 1,
    backgroundColor: 'transparent',
  },
  logoStage: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: CANVAS,
  },
  wait: {
    marginTop: 20,
    fontSize: 14,
    textAlign: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { padding: 16, textAlign: 'center' },
});

export default RazorpayCheckoutScreen;