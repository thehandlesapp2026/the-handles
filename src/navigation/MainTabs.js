import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DiscoverStack from './DiscoverStack';
import LikesStack from './LikesStack';
import MatchesStack from './MatchesStack';
import ProfileStack from './ProfileStack';
import {
  IconChat,
  IconDiscoverMark,
  IconHeart,
  IconProfile,
} from '../components/icons/SvgIcon';
import { ACCENT } from '../theme/brand';
import { fetchMe, markHomeReached } from '../services/authService';
import { getMyProfile, syncLocalProfilePhotos } from '../services/profileService';
import { profilePhotoUri, setMyPhoto, subscribeMyPhoto } from '../services/myPhoto';

const Tab = createBottomTabNavigator();
const INACTIVE = 'rgba(30,33,45,0.4)';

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
  <View style={{ width: 48, height: 36, alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </View>
);

const TAB_ICON = 26;
const PROFILE_ICON = 28;

const MainTabs = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [myPhoto, setPhoto] = useState('');

  useEffect(() => subscribeMyPhoto(setPhoto), []);

  useEffect(() => {
    getMyProfile()
      .then((profile) => setMyPhoto(profilePhotoUri(profile)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchMe()
      .then((data) => {
        if (!mounted) return;
        const user = data?.user;
        const hasEmail = Boolean(String(user?.email || '').trim());
        if (hasEmail && !user?.emailVerified) {
          navigation.getParent()?.reset({
            index: 0,
            routes: [
              {
                name: 'Auth',
                state: {
                  routes: [
                    {
                      name: 'SignupWizard',
                      params: { verifyOnly: true, draft: { email: user.email } },
                    },
                  ],
                },
              },
            ],
          });
          return;
        }
        if (!user?.faceVerified) {
          navigation.getParent()?.reset({
            index: 0,
            routes: [
              {
                name: 'Auth',
                state: {
                  routes: [
                    {
                      name: 'SignupWizard',
                      params: { verifyOnly: true, faceOnly: true },
                    },
                  ],
                },
              },
            ],
          });
          return;
        }
        markHomeReached().catch(() => {});
        syncLocalProfilePhotos()
          .then(() => getMyProfile())
          .then((profile) => setMyPhoto(profilePhotoUri(profile)))
          .catch(() => {});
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
          height: 68 + insets.bottom,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          elevation: 12,
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
        },
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: INACTIVE,
      }}
    >
      <Tab.Screen
        name="Discover"
        component={DiscoverStack}
        options={{
          tabBarIcon: ({ focused }) => (
            <Slot>
              <IconDiscoverMark color={focused ? ACCENT : INACTIVE} size={TAB_ICON} />
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Likes"
        component={LikesStack}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Slot>
              <View>
                <IconHeart color={color} size={TAB_ICON} filled={focused} />
                <CountBadge count={null} />
              </View>
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Matches"
        component={MatchesStack}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Slot>
              <View>
                <IconChat color={color} size={TAB_ICON} filled={focused} />
                <CountBadge count={null} />
              </View>
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        listeners={({ navigation: tabNav }) => ({
          tabPress: (event) => {
            const profileRoute = tabNav.getState()?.routes?.find((route) => route.name === 'Profile');
            const nested = profileRoute?.state;
            const current = nested?.routes?.[nested.index ?? 0]?.name;
            if (!current || current === 'MeHome') return;
            event.preventDefault();
            tabNav.navigate('Profile', {
              state: { routes: [{ name: 'MeHome' }] },
            });
          },
        })}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Slot>
              {myPhoto ? (
                <Image
                  key={myPhoto}
                  source={{ uri: myPhoto }}
                  style={{
                    width: PROFILE_ICON,
                    height: PROFILE_ICON,
                    borderRadius: PROFILE_ICON / 2,
                    borderWidth: focused ? 2 : 0,
                    borderColor: color,
                  }}
                />
              ) : (
                <IconProfile color={focused ? color : INACTIVE} size={TAB_ICON} filled={focused} />
              )}
            </Slot>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabs;