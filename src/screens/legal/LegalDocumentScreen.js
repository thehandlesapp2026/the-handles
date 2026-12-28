import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import InkScaffold from '../../components/layout/InkScaffold';
import AppText from '../../components/AppText';
import { ACCENT, CANVAS, INK, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';
import {
  LEGAL_CONTACT,
  getLegalDocument,
} from '../../data/legalDocuments';

const TABS = [
  { id: 'terms', label: 'Terms' },
  { id: 'privacy', label: 'Privacy' },
];

const pad = (n) => String(n).padStart(2, '0');

const Bullet = ({ item }) => {
  const labeled = item && typeof item === 'object';
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bulletDot} />
      <AppText style={styles.bulletText}>
        {labeled ? (
          <>
            <AppText style={styles.bulletLabel}>{item.label} </AppText>
            {item.text}
          </>
        ) : (
          item
        )}
      </AppText>
    </View>
  );
};

const ContactCard = () => (
  <View style={styles.contactCard}>
    <AppText style={styles.contactLine}>
      <AppText style={styles.contactKey}>Company: </AppText>
      {LEGAL_CONTACT.company}
    </AppText>
    <AppText style={styles.contactLine}>
      <AppText style={styles.contactKey}>Registered Office: </AppText>
      {LEGAL_CONTACT.office}
    </AppText>
    <Pressable onPress={() => Linking.openURL(LEGAL_CONTACT.websiteUrl).catch(() => {})}>
      <AppText style={styles.contactLine}>
        <AppText style={styles.contactKey}>Website: </AppText>
        <AppText style={styles.contactLink}>{LEGAL_CONTACT.website}</AppText>
      </AppText>
    </Pressable>
    <Pressable
      onPress={() => Linking.openURL(`mailto:${LEGAL_CONTACT.email}`).catch(() => {})}
    >
      <AppText style={styles.contactLine}>
        <AppText style={styles.contactKey}>Email: </AppText>
        <AppText style={styles.contactLink}>{LEGAL_CONTACT.email}</AppText>
      </AppText>
    </Pressable>
  </View>
);

const LegalDocumentScreen = ({ navigation, route }) => {
  const requested = route?.params?.doc === 'privacy' ? 'privacy' : 'terms';
  const [docId, setDocId] = useState(requested);
  const [activeSection, setActiveSection] = useState('');
  const scrollRef = useRef(null);
  const sectionY = useRef({});
  const document = useMemo(() => getLegalDocument(docId), [docId]);

  useEffect(() => {
    setDocId(requested);
  }, [requested]);

  useEffect(() => {
    sectionY.current = {};
    setActiveSection(document.sections[0]?.id || '');
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [document]);

  const switchDoc = (next) => {
    if (next === docId) return;
    setDocId(next);
    navigation.setParams({ doc: next });
  };

  const jumpTo = useCallback((id) => {
    const y = sectionY.current[id];
    if (typeof y !== 'number') return;
    setActiveSection(id);
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
  }, []);

  return (
    <InkScaffold
      title={docId === 'privacy' ? 'Privacy policy' : 'Terms & conditions'}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.tabs}>
        {TABS.map((tab) => {
          const on = tab.id === docId;
          return (
            <Pressable
              key={tab.id}
              onPress={() => switchDoc(tab.id)}
              style={[styles.tab, on && styles.tabOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <AppText style={[styles.tabLabel, on && styles.tabLabelOn]}>
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <AppText style={styles.kicker}>{document.kicker}</AppText>
        <AppText style={styles.title}>{document.title}</AppText>
        <AppText style={styles.lead}>{document.lead}</AppText>

        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <AppText style={styles.metaKey}>Effective</AppText>
            <AppText style={styles.metaVal}>{document.effectiveDate}</AppText>
          </View>
          {document.lastUpdated ? (
            <View style={styles.metaChip}>
              <AppText style={styles.metaKey}>Updated</AppText>
              <AppText style={styles.metaVal}>{document.lastUpdated}</AppText>
            </View>
          ) : null}
          <View style={styles.metaChip}>
            <AppText style={styles.metaKey}>Age</AppText>
            <AppText style={styles.metaVal}>18+ only</AppText>
          </View>
        </View>

        {document.intro.map((paragraph) => (
          <AppText key={paragraph} style={styles.intro}>
            {paragraph}
          </AppText>
        ))}

        <AppText style={styles.tocLabel}>On this page</AppText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tocRow}
        >
          {document.sections.map((section, index) => {
            const on = activeSection === section.id;
            return (
              <Pressable
                key={section.id}
                onPress={() => jumpTo(section.id)}
                style={[styles.tocChip, on && styles.tocChipOn]}
              >
                <AppText style={[styles.tocChipText, on && styles.tocChipTextOn]}>
                  {`${pad(index + 1)}  ${section.title}`}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {document.sections.map((section, index) => (
          <View
            key={section.id}
            style={styles.section}
            onLayout={(event) => {
              sectionY.current[section.id] = event.nativeEvent.layout.y;
            }}
          >
            <AppText style={styles.sectionIndex}>{pad(index + 1)}</AppText>
            <AppText style={styles.sectionTitle}>{section.title}</AppText>
            {section.blocks.map((block, blockIndex) => {
              if (block.type === 'ul') {
                return (
                  <View key={`${section.id}-ul-${blockIndex}`} style={styles.list}>
                    {block.items.map((item, itemIndex) => (
                      <Bullet
                        key={`${section.id}-li-${itemIndex}`}
                        item={item}
                      />
                    ))}
                  </View>
                );
              }
              if (block.type === 'contact') {
                return <ContactCard key={`${section.id}-contact`} />;
              }
              return (
                <AppText key={`${section.id}-p-${blockIndex}`} style={styles.body}>
                  {block.text}
                  {block.linkPrivacy ? (
                    <>
                      {' '}
                      <AppText
                        style={styles.inlineLink}
                        onPress={() => switchDoc('privacy')}
                      >
                        Open Privacy Policy
                      </AppText>
                    </>
                  ) : null}
                </AppText>
              );
            })}
          </View>
        ))}

        <View style={styles.footerCard}>
          <AppText style={styles.footerTitle}>© 2026 Handles. 18+ only.</AppText>
          <AppText style={styles.footerBody}>
            Powered by Dude Media Agency. Questions? {LEGAL_CONTACT.email}
          </AppText>
          <Pressable
            onPress={() =>
              Linking.openURL(
                docId === 'privacy' ? LEGAL_CONTACT.privacyUrl : LEGAL_CONTACT.termsUrl,
              ).catch(() => {})
            }
          >
            <AppText style={styles.footerLink}>View this page on the Handles website</AppText>
          </Pressable>
        </View>
      </ScrollView>
    </InkScaffold>
  );
};

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F3F7F8',
    borderRadius: 16,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabOn: {
    backgroundColor: CANVAS,
    shadowColor: '#06242A',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tabLabel: {
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
    fontSize: 14,
    fontWeight: '600',
  },
  tabLabelOn: { color: INK },
  scroll: { flex: 1 },
  content: { paddingBottom: 40 },
  kicker: {
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    color: INK,
    fontFamily: BrandFont.quote,
    fontSize: 32,
    lineHeight: 38,
    marginBottom: 10,
  },
  lead: {
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  metaChip: {
    backgroundColor: 'rgba(0,171,187,0.1)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  metaKey: {
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  metaVal: {
    color: INK,
    fontFamily: BrandFont.ui,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  intro: {
    color: INK,
    fontFamily: BrandFont.uiRegular,
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 12,
  },
  tocLabel: {
    marginTop: 10,
    marginBottom: 10,
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  tocRow: {
    gap: 8,
    paddingBottom: 8,
    paddingRight: 12,
  },
  tocChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: INK_LINE,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: CANVAS,
  },
  tocChipOn: {
    backgroundColor: INK,
    borderColor: INK,
  },
  tocChipText: {
    color: INK_MUTED,
    fontFamily: BrandFont.ui,
    fontSize: 12,
    fontWeight: '600',
  },
  tocChipTextOn: { color: '#FFFFFF' },
  section: {
    marginTop: 18,
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#F7FBFC',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
  },
  sectionIndex: {
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  sectionTitle: {
    color: INK,
    fontFamily: BrandFont.quote,
    fontSize: 22,
    lineHeight: 28,
    marginBottom: 10,
  },
  body: {
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 10,
  },
  inlineLink: {
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontWeight: '700',
  },
  list: { gap: 8, marginBottom: 6 },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: ACCENT,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  bulletLabel: {
    color: INK,
    fontFamily: BrandFont.ui,
    fontWeight: '700',
    fontSize: 15,
    lineHeight: 22,
  },
  contactCard: {
    marginTop: 4,
    padding: 14,
    borderRadius: 16,
    backgroundColor: CANVAS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK_LINE,
    gap: 8,
  },
  contactLine: {
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
    fontSize: 14,
    lineHeight: 21,
  },
  contactKey: {
    color: INK,
    fontFamily: BrandFont.ui,
    fontWeight: '700',
    fontSize: 14,
  },
  contactLink: {
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontWeight: '700',
    fontSize: 14,
  },
  footerCard: {
    marginTop: 22,
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#1A1C1E',
  },
  footerTitle: {
    color: '#FFFFFF',
    fontFamily: BrandFont.ui,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  footerBody: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: BrandFont.uiRegular,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 10,
  },
  footerLink: {
    color: ACCENT,
    fontFamily: BrandFont.ui,
    fontSize: 13,
    fontWeight: '700',
  },
});

export default LegalDocumentScreen;
