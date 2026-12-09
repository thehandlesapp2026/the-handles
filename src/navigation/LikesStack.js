import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LikesScreen from '../screens/likes/LikesScreen';
import ProfileDetailScreen from '../screens/discover/ProfileDetailScreen';

const Stack = createNativeStackNavigator();

const LikesStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="LikesHome" component={LikesScreen} />
    <Stack.Screen name="ProfileDetail" component={ProfileDetailScreen} />
  </Stack.Navigator>
);

export default LikesStack;
