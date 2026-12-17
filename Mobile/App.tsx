import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator';
import { setGlobalNavigationRef } from './src/services/navigationService';

export default function App() {
  return (
    <NavigationContainer
      ref={(ref) => {
        setGlobalNavigationRef(ref);
      }}
    >
      <AppNavigator />
    </NavigationContainer>
  );
}