import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from './AppText';
import { BrandFont } from '../theme/fonts';

const TEAL = '#00ABBB';
const INK = '#1C1C1C';
const DANGER = '#FF2D55';

let listener = null;
const queue = [];

/**
 * Drop-in replacement for Alert.alert(title, message, buttons, options)
 * rendered as the branded bottom sheet.
 */
export const showAppAlert = (title, message, buttons, options) => {
  const list = Array.isArray(buttons) && buttons.length ? buttons : [{ text: 'OK' }];
  const next = {
    title: title || '',
    message: message || '',
    buttons: list,
    cancelable: options?.cancelable !== false,
    onDismiss: options?.onDismiss,
  };
  if (listener) listener(next);
  else queue.push(next);
};

const AppAlertHost = () => {
  const insets = useSafeAreaInsets();
  const [current, setCurrentState] = useState(null);
  const busyRef = useRef(false);

  const setCurrent = (next) => {
    busyRef.current = Boolean(next);
    setCurrentState(next);
  };

  useEffect(() => {
    listener = (next) => {
      if (busyRef.current) queue.push(next);
      else setCurrent(next);
    };
    if (queue.length) setCurrent(queue.shift());
    return () => {
      listener = null;
    };
  }, []);

  const close = (after) => {
    setCurrentState(null);
    // Let the sheet unmount first so a follow-up alert from the handler can open.
    setTimeout(() => {
      busyRef.current = false;
      after?.();
      if (!busyRef.current && queue.length) setCurrent(queue.shift());
    }, 220);
  };

  const cancelButton = current?.buttons.find((b) => b.style === 'cancel');
  const actionButtons = (current?.buttons || []).filter((b) => b.style !== 'cancel');

  const dismiss = () => {
    if (!current?.cancelable && !cancelButton) return;
    close(() => {
      cancelButton?.onPress?.();
      current?.onDismiss?.();
    });
  };

  return (
    <Modal
      transparent
      visible={Boolean(current)}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <Pressable style={styles.backdrop} onPress={dismiss}>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}
        >
          <View style={styles.handle} />
          {current?.title ? (
            <AppText align="center" style={styles.title}>
              {current.title}
            </AppText>
          ) : null}
          {current?.message ? (
            <AppText align="center" style={styles.message}>
              {current.message}
            </AppText>
          ) : null}

          {actionButtons.map((button, index) => {
            const danger = button.style === 'destructive';
            const primary = !danger && actionButtons.length === 1;
            return (
              <Pressable
                key={`${button.text}-${index}`}
                onPress={() => close(button.onPress)}
                style={({ pressed }) => [
                  styles.btn,
                  danger ? styles.btnDanger : primary ? styles.btnPrimary : styles.btnPlain,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <AppText
                  align="center"
                  style={[
                    styles.btnText,
                    danger && styles.btnTextDanger,
                    primary && styles.btnTextPrimary,
                  ]}
                >
                  {button.text}
                </AppText>
              </Pressable>
            );
          })}

          {cancelButton ? (
            <Pressable onPress={() => close(cancelButton.onPress)} style={styles.cancel} hitSlop={8}>
              <AppText align="center" style={styles.cancelText}>
                {cancelButton.text || 'Cancel'}
              </AppText>
            </Pressable>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9D9D9',
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6B6B6B',
    marginTop: 6,
    marginBottom: 4,
  },
  btn: {
    height: 52,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  btnPlain: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: INK,
  },
  btnPrimary: { backgroundColor: INK },
  btnDanger: {
    backgroundColor: '#FFF1F2',
    borderWidth: 2,
    borderColor: DANGER,
  },
  btnText: { fontSize: 16, fontWeight: '600', color: INK },
  btnTextPrimary: { color: '#FFFFFF' },
  btnTextDanger: { color: DANGER },
  cancel: { paddingVertical: 12, marginTop: 6 },
  cancelText: { fontSize: 15, fontWeight: '600', color: TEAL },
});

export default AppAlertHost;
