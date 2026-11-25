import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MatchesScreen from '../screens/matches/MatchesScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import SubscriptionScreen from '../screens/subscription/SubscriptionScreen';

const Stack = createNativeStackNavigator();

const MatchesStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MatchesHome" component={MatchesScreen} />
    <Stack.Screen name="Chat" component={ChatScreen} />
    <Stack.Screen name="Subscription" component={SubscriptionScreen} />
  </Stack.Navigator>
);

export default MatchesStack;
