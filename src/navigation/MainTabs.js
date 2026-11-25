import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import DiscoverStack from './DiscoverStack';
import StandoutsScreen from '../screens/standouts/StandoutsScreen';
import LikesScreen from '../screens/likes/LikesScreen';
import MatchesStack from './MatchesStack';
import ProfileStack from './ProfileStack';
import {
  IconChat,
  IconHeart,
  IconStar,
} from '../components/icons/SvgIcon';
import { fetchMe, markHomeReached } from '../services/authService';

const Tab = createBottomTabNavigator();
const brandMark = require('../assets/branding/logo.png');
const meThumb =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80';

const CountBadge = ({ count, color, textColor }) => {
  if (!count) return null;
  return (
    <View
      style={{
        position: 'absolute',
        top: -4,
        right: -9,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
      }}
    >
      <Text style={{ color: textColor, fontSize: 10, fontWeight: '700' }}>{count}</Text>
    </View>
  );
};

const Slot = ({ children }) => (
  <View style={{ width: 42, height: 30, alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </View>
);

const MainTabs = ({ navigation }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let mounted = true;
    fetchMe()
      .then((data) => {
        if (!mounted) return;
        if (!data?.user?.emailVerified) {
          navigation.getParent()?.reset({
            index: 0,
            routes: [
              {
                name: 'Auth',
                state: { routes: [{ name: 'SignupWizard', params: { verifyOnly: true } }] },
              },
            ],
          });
          return;
        }
        if (!data?.user?.faceVerified) {
          navigation.getParent()?.reset({
            index: 0,
            routes: [
              {
                name: 'Auth',
                state: {
                  routes: [{ name: 'SignupWizard', params: { verifyOnly: true, faceOnly: true } }],
                },
              },
            ],
          });
          return;
        }
        markHomeReached().catch(() => {});
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [navigation]);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          height: 62 + insets.bottom,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: '#FFFFFF',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: 'rgba(30,33,45,0.1)',
          elevation: 0,
        },
        tabBarActiveTintColor: theme.colors.primary || '#00ABBB',
        tabBarInactiveTintColor: 'rgba(30,33,45,0.4)',
      }}
    >
      <Tab.Screen
        name="Discover"
        component={DiscoverStack}
        options={{
          tabBarIcon: ({ focused }) => (
            <Slot>
              <Image
                source={brandMark}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  opacity: focused ? 1 : 0.55,
                }}
              />
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Standouts"
        component={StandoutsScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Slot>
              <IconStar color={color} filled={focused} />
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Likes"
        component={LikesScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Slot>
              <View>
                <IconHeart color={color} filled={focused} />
                <CountBadge
                  count={3}
                  color={theme.colors.secondary}
                  textColor={theme.colors.textPrimary}
                />
              </View>
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Matches"
        component={MatchesStack}
        options={{
          tabBarIcon: ({ color }) => (
            <Slot>
              <View>
                <IconChat color={color} />
                <CountBadge
                  count={1}
                  color={theme.colors.secondary}
                  textColor={theme.colors.textPrimary}
                />
              </View>
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          tabBarIcon: ({ focused }) => (
            <Slot>
              <Image
                source={{ uri: meThumb }}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  borderWidth: focused ? 2 : 0,
                  borderColor: theme.colors.secondary,
                }}
              />
            </Slot>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabs;
