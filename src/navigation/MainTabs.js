import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Image, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DiscoverStack from './DiscoverStack';
import LikesStack from './LikesStack';
import EliteStack from './EliteStack';
import MatchesStack from './MatchesStack';
import ProfileStack from './ProfileStack';
import {
  IconChat,
  IconDiscoverMark,
  IconElite,
  IconHeart,
  IconProfile,
} from '../components/icons/SvgIcon';
import { ACCENT } from '../theme/brand';
import { BrandFont } from '../theme/fonts';
import { fetchMe, markHomeReached } from '../services/authService';
import {
  refreshUnreadChatCount,
  subscribeUnreadChatCount,
} from '../services/chatService';
import { connectSocket, getSocket } from '../services/socketService';
import { getMyProfile, syncLocalProfilePhotos } from '../services/profileService';
import { getMyPhoto, profilePhotoUri, setMyPhoto, subscribeMyPhoto } from '../services/myPhoto';

const Tab = createBottomTabNavigator();
const INACTIVE = 'rgba(30,33,45,0.4)';

const CountBadge = ({ count, color = '#E5484D', textColor = '#FFFFFF' }) => {
  const n = Number(count) || 0;
  if (n <= 0) return null;
  const label = n > 99 ? '99+' : String(n);
  return (
    <View
      style={{
        position: 'absolute',
        top: -6,
        right: -10,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        zIndex: 2,
      }}
    >
      <Text style={{ color: textColor, fontSize: 10, fontWeight: '700' }}>{label}</Text>
    </View>
  );
};

const Slot = ({ children }) => (
  <View style={{ width: 52, height: 32, alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </View>
);

const TAB_ICON = 26;
const PROFILE_ICON = 28;

const applyTabPhoto = (profile, setPhoto) => {
  const uri = profilePhotoUri(profile) || getMyPhoto() || '';
  if (uri) setMyPhoto(uri);
  setPhoto(uri);
  return uri;
};

const MainTabs = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [myPhoto, setPhoto] = useState(() => getMyPhoto() || '');
  const [unreadChat, setUnreadChat] = useState(0);

  const tabBarStyle = {
    height: 72 + insets.bottom,
    paddingTop: 8,
    paddingBottom: Math.max(insets.bottom, 8),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
  };

  useEffect(() => subscribeMyPhoto(setPhoto), []);
  useEffect(() => subscribeUnreadChatCount(setUnreadChat), []);

  useEffect(() => {
    let socket;
    const onMessage = () => {
      refreshUnreadChatCount();
    };
    refreshUnreadChatCount();
    const timer = setInterval(refreshUnreadChatCount, 25000);
    connectSocket()
      .then((s) => {
        socket = s;
        socket?.on('chat:message', onMessage);
      })
      .catch(() => {});
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnreadChatCount();
    });
    return () => {
      clearInterval(timer);
      (socket || getSocket())?.off('chat:message', onMessage);
      appSub.remove();
    };
  }, []);

  const loadTabPhoto = useCallback(() => {
    return syncLocalProfilePhotos()
      .then(() => getMyProfile())
      .then((profile) => applyTabPhoto(profile, setPhoto))
      .catch(() => '');
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTabPhoto();
    }, [loadTabPhoto]),
  );

  useEffect(() => {
    let mounted = true;
    fetchMe()
      .then((data) => {
        if (!mounted) return;
        const user = data?.user;
        const hasEmail = Boolean(String(user?.email || '').trim());
        if (hasEmail && user?.emailVerified === false) {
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
        loadTabPhoto();
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [loadTabPhoto, navigation]);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          lineHeight: 12,
          fontFamily: BrandFont.uiRegular,
          fontWeight: '500',
          marginTop: 2,
        },
        tabBarStyle,
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: INACTIVE,
      }}
    >
      <Tab.Screen
        name="Discover"
        component={DiscoverStack}
        options={{
          tabBarLabel: 'Home',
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
          tabBarLabel: 'Like',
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
        name="Elite"
        component={EliteStack}
        options={{
          tabBarLabel: 'Elite',
          tabBarIcon: ({ color }) => (
            <Slot>
              <IconElite color={color} size={TAB_ICON} />
            </Slot>
          ),
        }}
      />
      <Tab.Screen
        name="Matches"
        component={MatchesStack}
        options={({ route }) => {
          const nested = getFocusedRouteNameFromRoute(route) ?? 'MatchesHome';
          const hideTabs = nested === 'Chat';
          return {
            tabBarLabel: 'Chat',
            tabBarStyle: hideTabs ? { display: 'none', height: 0 } : tabBarStyle,
            tabBarIcon: ({ focused }) => (
              <Slot>
                <View>
                  <IconChat color={focused ? ACCENT : '#979797'} size={28} />
                  <CountBadge count={unreadChat} />
                </View>
              </Slot>
            ),
          };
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
        options={({ route }) => {
          const nested = getFocusedRouteNameFromRoute(route) ?? 'MeHome';
          const hideTabs = nested === 'LegalDocument';
          return {
            tabBarLabel: 'Profile',
            tabBarStyle: hideTabs ? { display: 'none', height: 0 } : tabBarStyle,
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
          };
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabs;
