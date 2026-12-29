import React, {useEffect, useRef, useState} from 'react';
import {BackHandler, StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import SplashScreen from './src/screens/auth/SplashScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import HomeScreen from './src/screens/customer/HomeScreen';
import RequirementFormScreen from './src/screens/customer/RequirementFormScreen';
import MyRequirementsScreen from './src/screens/customer/MyRequirementsScreen';
import RequirementDetailsScreen from './src/screens/customer/RequirementDetailsScreen';
import DealStatusScreen from './src/screens/customer/DealStatusScreen';
import ErrorBoundary from './src/components/ErrorBoundary';
import ApiLoadingOverlay from './src/components/ApiLoadingOverlay';
import {subscribeApiLoading} from './src/services/api';
import NotificationsScreen from './src/screens/customer/NotificationsScreen';
import ProfileScreen from './src/screens/customer/ProfileScreen';
import AdminDashboardScreen from './src/screens/admin/AdminDashboardScreen';
import PigDashboardScreen from './src/screens/pig/PigDashboardScreen';
import PigExpenseCategoriesScreen from './src/screens/pig/PigExpenseCategoriesScreen';

const Stack = createNativeStackNavigator();

const App = () => {
  const navigationRef = useRef(null);
  const [apiLoading, setApiLoading] = useState(false);

  useEffect(() => subscribeApiLoading(setApiLoading), []);

  useEffect(() => {
    const backSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        const navigation = navigationRef.current;
        if (navigation?.canGoBack()) {
          navigation.goBack();
          return true;
        }
        return false;
      },
    );

    return () => backSubscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
    <ErrorBoundary>
      <>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            gestureEnabled: true,
          }}>

          <Stack.Screen
            name="Splash"
            component={SplashScreen}
          />

          <Stack.Screen
            name="Login"
            component={LoginScreen}
          />

          <Stack.Screen
            name="Register"
            component={RegisterScreen}
          />

          <Stack.Screen
            name="Home"
            component={HomeScreen}
          />

          <Stack.Screen
            name="AdminDashboard"
            component={AdminDashboardScreen}
          />

          <Stack.Screen
            name="PigFarm"
            component={PigDashboardScreen}
          />

          <Stack.Screen name="PigFarmPartners" component={PigDashboardScreen} initialParams={{section: 'partners'}} />
          <Stack.Screen name="PigFarmExpenses" component={PigDashboardScreen} initialParams={{section: 'expenses'}} />
          <Stack.Screen name="PigFarmIncome" component={PigDashboardScreen} initialParams={{section: 'income'}} />
          <Stack.Screen name="PigFarmReports" component={PigDashboardScreen} initialParams={{section: 'reports'}} />
          <Stack.Screen name="PigFarmCategories" component={PigExpenseCategoriesScreen} />

          <Stack.Screen
            name="RequirementForm"
            component={RequirementFormScreen}
          />

          <Stack.Screen
            name="MyRequirements"
            component={MyRequirementsScreen}
          />

          <Stack.Screen
            name="RequirementDetails"
            component={RequirementDetailsScreen}
          />

          <Stack.Screen
            name="DealStatus"
            component={DealStatusScreen}
          />

          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
          />

          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
          />
                    
        </Stack.Navigator>
      </NavigationContainer>
      <ApiLoadingOverlay visible={apiLoading} />
      </>
    </ErrorBoundary>
    </SafeAreaProvider>
  );
};

export default App;
