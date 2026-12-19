import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import { IconBack } from '../../components/icons/SvgIcon';
import { COUNTRY_DIAL_CODES } from '../../constants/countryDialCodes';

const INK = '#1C1C1C';
const TEAL = '#00ABBB';
const FIELD_LINE = '#C7C7C7';

/**
 * Full-screen country / dial-code picker with search (avoids keyboard collision).
 */
const CountryCodeScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const selectedDial = String(route.params?.selectedDial || '+91');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRY_DIAL_CODES;
    return COUNTRY_DIAL_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q),
    );
  }, [query]);

  const pick = (item) => {
    const returnTo = route.params?.returnTo || 'SignupWizard';
    navigation.navigate({
      name: returnTo,
      params: { selectedDialCode: item.dial, selectedCountryCode: item.code },
      merge: true,
    });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
          <IconBack color={INK} size={22} />
        </Pressable>
        <AppText style={styles.title}>Country code</AppText>
        <View style={styles.back} />
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
      >
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search country or code"
          placeholderTextColor="rgba(95,95,95,0.35)"
          autoFocus
          clearButtonMode="while-editing"
          selectionColor={TEAL}
          style={styles.search}
        />

        <FlatList
          data={filtered}
          keyExtractor={(item) => `${item.code}-${item.dial}`}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <AppText align="center" style={styles.empty}>
              No countries match “{query.trim()}”
            </AppText>
          }
          renderItem={({ item }) => {
            const active = item.dial === selectedDial;
            return (
              <Pressable
                onPress={() => pick(item)}
                style={[styles.row, active && styles.rowActive]}
              >
                <AppText style={styles.flag}>{item.flag}</AppText>
                <AppText style={[styles.name, active && styles.nameActive]} numberOfLines={1}>
                  {item.name}
                </AppText>
                <AppText style={[styles.dial, active && styles.dialActive]}>{item.dial}</AppText>
              </Pressable>
            );
          }}
        />
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    minHeight: 44,
    marginBottom: 8,
  },
  back: { width: 40, height: 40, justifyContent: 'center' },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: INK,
  },
  body: { flex: 1, paddingHorizontal: 16 },
  search: {
    height: 52,
    borderWidth: 1.5,
    borderColor: FIELD_LINE,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: INK,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  listContent: { paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E8E8E8',
    gap: 12,
  },
  rowActive: {
    backgroundColor: 'rgba(0,171,187,0.08)',
    borderRadius: 12,
    borderBottomWidth: 0,
    marginVertical: 2,
  },
  flag: { fontSize: 22, width: 32 },
  name: { flex: 1, fontSize: 16, color: INK, fontWeight: '500' },
  nameActive: { color: TEAL, fontWeight: '700' },
  dial: { fontSize: 15, color: '#5F5F5F', fontWeight: '600' },
  dialActive: { color: TEAL },
  empty: { marginTop: 40, color: '#8A8A8A', fontSize: 14 },
});

export default CountryCodeScreen;
