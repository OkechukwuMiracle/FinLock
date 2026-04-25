import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import SecurityGatewayScreen from '../screens/SecurityGatewayScreen';
import BiometricVerificationScreen from '../screens/BiometricVerificationScreen';
import TabNavigator from './TabNavigator';

export type RootStackParamList = {
  SecurityGateway: undefined;
  BiometricVerification: undefined;
  Main: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="SecurityGateway">
        <Stack.Screen name="SecurityGateway" component={SecurityGatewayScreen} />
        <Stack.Screen name="BiometricVerification" component={BiometricVerificationScreen} />
        <Stack.Screen name="Main" component={TabNavigator} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
