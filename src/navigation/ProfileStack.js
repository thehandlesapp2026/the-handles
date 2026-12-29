import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MeScreen from '../screens/profile/MeScreen';
import ProfileSetupScreen from '../screens/onboarding/ProfileSetupScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import DeleteAccountScreen from '../screens/settings/DeleteAccountScreen';
import FiltersScreen from '../screens/filters/FiltersScreen';
import SubscriptionScreen from '../screens/subscription/SubscriptionScreen';
import RazorpayCheckoutScreen from '../screens/subscription/RazorpayCheckoutScreen';
import CouponCheckoutScreen from '../screens/subscription/CouponCheckoutScreen';
import DiscoverScreen from '../screens/discover/DiscoverScreen';
import FaceVerifyScreen from '../screens/auth/FaceVerifyScreen';
import NotificationsScreen from '../screens/settings/NotificationsScreen';
import NotificationPrefsScreen from '../screens/settings/NotificationPrefsScreen';
import PhotoUploadScreen from '../screens/profile/PhotoUploadScreen';
import VerifyRequiredScreen from '../screens/auth/VerifyRequiredScreen';
import LegalDocumentScreen from '../screens/legal/LegalDocumentScreen';

const Stack = createNativeStackNavigator();

const ProfilePreview = (props) => <DiscoverScreen {...props} />;

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MeHome" component={MeScreen} />
    <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
    <Stack.Screen name="PhotoUpload" component={PhotoUploadScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
    <Stack.Screen name="Filters" component={FiltersScreen} />
    <Stack.Screen name="Subscription" component={SubscriptionScreen} />
    <Stack.Screen name="CouponCheckout" component={CouponCheckoutScreen} />
    <Stack.Screen name="RazorpayCheckout" component={RazorpayCheckoutScreen} />
    <Stack.Screen name="FaceVerify" component={FaceVerifyScreen} />
    <Stack.Screen name="VerifyRequired" component={VerifyRequiredScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="NotificationPrefs" component={NotificationPrefsScreen} />
    <Stack.Screen name="ProfilePreview" component={ProfilePreview} />
    <Stack.Screen name="LegalDocument" component={LegalDocumentScreen} />
  </Stack.Navigator>
);

export default ProfileStack;
