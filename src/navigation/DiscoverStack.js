import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DiscoverScreen from '../screens/discover/DiscoverScreen';
import ProfileActionsScreen from '../screens/discover/ProfileActionsScreen';
import ProfileDetailScreen from '../screens/discover/ProfileDetailScreen';
import FiltersScreen from '../screens/filters/FiltersScreen';
import AdvancedMatchesScreen from '../screens/standouts/AdvancedMatchesScreen';
import SubscriptionScreen from '../screens/subscription/SubscriptionScreen';
import RazorpayCheckoutScreen from '../screens/subscription/RazorpayCheckoutScreen';
import CouponCheckoutScreen from '../screens/subscription/CouponCheckoutScreen';
import FaceVerifyScreen from '../screens/auth/FaceVerifyScreen';
import VerifyRequiredScreen from '../screens/auth/VerifyRequiredScreen';

const Stack = createNativeStackNavigator();

const DiscoverStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="DiscoverHome" component={DiscoverScreen} />
    <Stack.Screen name="AdvancedMatches" component={AdvancedMatchesScreen} />
    <Stack.Screen name="ProfileDetail" component={ProfileDetailScreen} />
    <Stack.Screen name="ProfileActions" component={ProfileActionsScreen} />
    <Stack.Screen name="Filters" component={FiltersScreen} />
    <Stack.Screen name="Subscription" component={SubscriptionScreen} />
    <Stack.Screen name="CouponCheckout" component={CouponCheckoutScreen} />
    <Stack.Screen name="RazorpayCheckout" component={RazorpayCheckoutScreen} />
    <Stack.Screen name="FaceVerify" component={FaceVerifyScreen} />
    <Stack.Screen name="VerifyRequired" component={VerifyRequiredScreen} />
  </Stack.Navigator>
);

export default DiscoverStack;
