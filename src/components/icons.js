import React from 'react';
import { Text, View } from 'react-native';

export const IconHeart = ({ color = '#1A1C24', size = 18, filled = false }) => (
  <Text style={{ color, fontSize: size, lineHeight: size + 2 }}>
    {filled ? '♥' : '♡'}
  </Text>
);

export const IconClose = ({ color = '#1A1C24', size = 18 }) => (
  <Text style={{ color, fontSize: size, fontWeight: '300', lineHeight: size + 2 }}>✕</Text>
);

export const IconStar = ({ color = '#F9FEFF', size = 18, filled = false }) => (
  <Text style={{ color, fontSize: size, lineHeight: size + 2 }}>
    {filled ? '★' : '☆'}
  </Text>
);

export const IconChat = ({ color = '#F9FEFF', size = 17 }) => (
  <Text style={{ color, fontSize: size, lineHeight: size + 2 }}>💬</Text>
);

export const IconMore = ({ color = '#1A1C24', size = 22 }) => (
  <Text style={{ color, fontSize: size, fontWeight: '700', letterSpacing: 2 }}>···</Text>
);

export const IconVerified = ({ color = '#00ABBB', size = 16 }) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: color,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <Text style={{ color: '#F9FEFF', fontSize: size * 0.65, fontWeight: '700' }}>✓</Text>
  </View>
);

export const IconDiscoverMark = ({ color = '#F9FEFF', size = 20, focused }) => (
  <View
    style={{
      width: size + 6,
      height: size + 6,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: color,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: focused ? 1 : 0.7,
    }}
  >
    <Text style={{ color, fontSize: size * 0.7, fontWeight: '800' }}>H</Text>
  </View>
);

export const Badge = ({ count, color = '#00DBDB' }) => {
  if (!count) return null;
  return (
    <View
      style={{
        position: 'absolute',
        top: -4,
        right: -8,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
      }}
    >
      <Text style={{ color: '#1E212D', fontSize: 10, fontWeight: '700' }}>{count}</Text>
    </View>
  );
};
