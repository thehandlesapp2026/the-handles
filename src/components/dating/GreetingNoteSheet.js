import React, { useEffect, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../AppText';
import { BrandFont } from '../../theme/fonts';
import { ACCENT as TEAL, INK } from '../../theme/brand';

/**
 * Bottom sheet for composing a greeting note — matches Photo upload action sheet styling.
 */
const GreetingNoteSheet = ({
  visible,
  photoUri,
  title = 'Greeting',
  subtitle = 'Add a note to say hello',
  sendLabel = 'Send greeting',
  loading = false,
  onClose,
  onSend,
}) => {
  const insets = useSafeAreaInsets();
  const [note, setNote] = useState('');
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  useEffect(() => {
    if (!visible) {
      setNote('');
      setKeyboardOffset(0);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (event) => {
      const height = event?.endCoordinates?.height ?? 0;
      setKeyboardOffset(height);
    };
    const onHide = () => setKeyboardOffset(0);
    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const submit = () => {
    if (loading) return;
    const trimmed = note.trim();
    if (!trimmed) return;
    onSend?.(trimmed);
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.sheetBackdrop} onPress={loading ? undefined : onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrap}
          keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={[
              styles.sheet,
              {
                paddingBottom: insets.bottom + 18,
                marginBottom: keyboardOffset,
              },
            ]}
          >
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetScroll}
            >
              <View style={styles.sheetHandle} />
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.sheetThumb} />
              ) : (
                <View style={[styles.sheetThumb, styles.sheetThumbEmpty]} />
              )}
              <AppText align="center" style={styles.sheetTitle}>
                {title}
              </AppText>
              <AppText align="center" style={styles.sheetSubtitle}>
                {subtitle}
              </AppText>

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Write your greeting note…"
                placeholderTextColor="#9A9A9A"
                style={styles.input}
                multiline
                maxLength={280}
                editable={!loading}
                selectionColor={TEAL}
              />

              <Pressable
                onPress={submit}
                disabled={loading}
                style={({ pressed }) => [
                  styles.sheetBtn,
                  styles.sheetBtnPlain,
                  (pressed || loading) && { opacity: 0.85 },
                ]}
              >
                <AppText align="center" style={styles.sheetBtnText}>
                  {loading ? 'Sending…' : sendLabel}
                </AppText>
              </Pressable>

              <Pressable onPress={onClose} style={styles.sheetCancel} hitSlop={8} disabled={loading}>
                <AppText align="center" style={styles.sheetCancelText}>
                  Cancel
                </AppText>
              </Pressable>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  keyboardWrap: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheetScroll: {
    flexGrow: 0,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9D9D9',
    marginBottom: 16,
  },
  sheetThumb: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: TEAL,
    marginBottom: 12,
  },
  sheetThumbEmpty: {
    backgroundColor: '#E8E8E8',
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: INK,
    fontFamily: BrandFont.ui,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: '#6B6B6B',
    marginTop: 4,
    marginBottom: 14,
  },
  input: {
    minHeight: 88,
    maxHeight: 120,
    borderWidth: 2,
    borderColor: INK,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: INK,
    textAlignVertical: 'top',
    marginBottom: 14,
    fontFamily: BrandFont.ui,
  },
  sheetBtn: {
    height: 52,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  sheetBtnPlain: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: INK,
  },
  sheetBtnText: { fontSize: 16, fontWeight: '600', color: INK },
  sheetCancel: { paddingVertical: 12, marginTop: 2 },
  sheetCancelText: { fontSize: 15, fontWeight: '600', color: TEAL },
});

export default GreetingNoteSheet;