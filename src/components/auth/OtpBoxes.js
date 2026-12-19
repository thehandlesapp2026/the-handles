import React, { useRef } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { BrandFont } from '../../theme/fonts';

const INK = '#1C1C1C';
const TEAL = '#00ABBB';
const FIELD_LINE = '#CECECE';

const OtpBoxes = ({
  value = '',
  onChange,
  length = 4,
  onComplete,
  autoFocus = true,
  editable = true,
}) => {
  const inputRef = useRef(null);
  const digits = String(value || '').replace(/\D/g, '').slice(0, length);

  const handleChange = (text) => {
    const next = String(text || '').replace(/\D/g, '').slice(0, length);
    onChange?.(next);
    if (next.length === length) onComplete?.(next);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row} pointerEvents="none">
        {Array.from({ length }).map((_, index) => {
          const filled = Boolean(digits[index]);
          const active = digits.length === index;
          return (
            <View
              key={`otp-${index}`}
              style={[styles.box, (filled || active) && styles.boxOn]}
            >
              <Text style={styles.digit}>{digits[index] || ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={digits}
        onChangeText={handleChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        importantForAutofill="yes"
        autoFocus={autoFocus}
        editable={editable}
        maxLength={length}
        caretHidden
        underlineColorAndroid="transparent"
        style={styles.hiddenInput}
        accessibilityLabel="One-time password"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: 72,
    position: 'relative',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  box: {
    flex: 1,
    minWidth: 0,
    height: 72,
    borderRadius: 20,
    borderWidth: 1.6,
    borderColor: FIELD_LINE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  boxOn: {
    borderColor: TEAL,
  },
  digit: {
    fontFamily: BrandFont.uiBold,
    fontSize: 28,
    lineHeight: 34,
    color: INK,
    fontWeight: '600',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: 72,
    opacity: 0.02,
    color: 'transparent',
    fontSize: 16,
    padding: 0,
    margin: 0,
    backgroundColor: 'transparent',
  },
});

export default OtpBoxes;
