import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SubscriptionScreen from '../screens/subscription/SubscriptionScreen';
import RazorpayCheckoutScreen from '../screens/subscription/RazorpayCheckoutScreen';
import CouponCheckoutScreen from '../screens/subscription/CouponCheckoutScreen';
import VerifyRequiredScreen from '../screens/auth/VerifyRequiredScreen';

const Stack = createNativeStackNavigator();

const EliteStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="EliteHome" component={SubscriptionScreen} />
    <Stack.Screen name="CouponCheckout" component={CouponCheckoutScreen} />
    <Stack.Screen name="RazorpayCheckout" component={RazorpayCheckoutScreen} />
    <Stack.Screen name="VerifyRequired" component={VerifyRequiredScreen} />
  </Stack.Navigator>
);

export default EliteStack;
