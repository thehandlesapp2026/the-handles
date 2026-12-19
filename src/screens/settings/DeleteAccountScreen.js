import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { showAppAlert } from '../../components/AppAlertHost';
import { navigationRef } from '../../navigation/navigationRef';
import { logout } from '../../services/authService';
import { deleteAccount } from '../../services/profileService';
import { ACCENT, INK, INK_LINE, INK_MUTED } from '../../theme/brand';

export const DELETE_REASONS = [
  { id: 'found_someone', label: 'I found someone' },
  { id: 'not_meeting_people', label: 'I’m not meeting people I like' },
  { id: 'too_many_notifications', label: 'Too many notifications' },
  { id: 'privacy', label: 'Privacy concerns' },
  { id: 'taking_break', label: 'I’m taking a break' },
  { id: 'other', label: 'Other' },
];

const DeleteAccountScreen = ({ navigation }) => {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const otherSelected = reason === 'other';
  const canDelete = Boolean(reason) && (!otherSelected || note.trim().length >= 3) && !busy;

  const confirmDelete = () => {
    if (!canDelete) return;
    showAppAlert(
      'Delete account?',
      'This closes your account. Matches and chats become unavailable. Payment records are kept as required.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await deleteAccount({
                reason,
                note: otherSelected || note.trim() ? note.trim() : '',
              });
              await logout();
              if (navigationRef.isReady()) {
                navigationRef.reset({ index: 0, routes: [{ name: 'Splash' }] });
              }
            } catch (error) {
              showAppAlert(
                'Could not delete',
                error?.response?.data?.message || 'Try again',
              );
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <InkScaffold title="Delete account" onBack={() => navigation.goBack()}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AppText style={styles.lead}>
          Tell us why you’re leaving. This helps us improve Handles.
        </AppText>

        <View style={styles.card}>
          {DELETE_REASONS.map((row) => {
            const selected = reason === row.id;
            return (
              <Pressable
                key={row.id}
                onPress={() => setReason(row.id)}
                style={[styles.option, selected && styles.optionOn]}
              >
                <View style={[styles.radio, selected && styles.radioOn]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <AppText style={styles.optionLabel}>{row.label}</AppText>
              </Pressable>
            );
          })}
        </View>

        {otherSelected ? (
          <View style={styles.noteWrap}>
            <AppText style={styles.noteLabel}>Tell us more</AppText>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="What should we know?"
              placeholderTextColor={INK_MUTED}
              multiline
              maxLength={500}
              style={styles.note}
            />
          </View>
        ) : null}

        <Pressable
          disabled={!canDelete}
          onPress={confirmDelete}
          style={({ pressed }) => [
            styles.cta,
            !canDelete && styles.ctaDisabled,
            pressed && canDelete && { opacity: 0.88 },
          ]}
        >
          <AppText style={styles.ctaText}>{busy ? 'Deleting…' : 'Delete account'}</AppText>
        </Pressable>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  lead: {
    color: INK_MUTED,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: INK_LINE,
  },
  optionOn: {
    backgroundColor: 'rgba(0,171,187,0.06)',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: INK_LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    borderColor: ACCENT,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ACCENT,
  },
  optionLabel: {
    color: INK,
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  noteWrap: { marginTop: 16 },
  noteLabel: {
    color: INK,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  note: {
    minHeight: 110,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: INK_LINE,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
    color: INK,
    fontSize: 15,
  },
  cta: {
    marginTop: 24,
    height: 54,
    borderRadius: 55,
    backgroundColor: '#E4574C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: {
    opacity: 0.45,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default DeleteAccountScreen;
