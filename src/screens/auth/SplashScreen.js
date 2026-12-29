import React, {useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
} from 'react-native';

import theme from '../../constants/theme';
import {isBiometricLoginEnabled, restoreSession, unlockBiometricSession} from '../../services/api';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const SplashScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),

      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    let active = true;
    const timer = setTimeout(async () => {
      let profile = false;
      try {
        profile = await restoreSession();
        if (!profile && await isBiometricLoginEnabled()) {
          try {
            profile = await unlockBiometricSession();
          } catch {
            // Keep password sign-in available if biometric unlock is canceled or unavailable.
          }
        }
      } catch {
        profile = false;
      }
      if (active) {
        navigation.replace(profile
          ? profile.role === 'ADMIN' ? 'PigFarm' : 'Home'
          : 'Login');
      }
    }, 2500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fadeAnim, navigation, scaleAnim]);

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="transparent"
        barStyle="light-content"
        translucent
      />

      <Animated.View
        style={[
          styles.logoContainer,
          {paddingTop: insets.top, paddingBottom: insets.bottom},
          {
            opacity: fadeAnim,
            transform: [{scale: scaleAnim}],
          },
        ]}>
        
        {/* Logo */}
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>↔</Text>
        </View>

        <Text style={styles.appName}>Dorkar</Text>

        <Text style={styles.tagline}>
          প্রয়োজনের মানুষ, সঠিক মানুষের সাথে
        </Text>
      </Animated.View>

      <View style={[styles.bottomContainer, {bottom: insets.bottom + 16, left: insets.left + 20, right: insets.right + 20}]}>
        <Text style={styles.bottomText}>
          আপনার প্রয়োজন • আমাদের সংযোগ
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoContainer: {
    alignItems: 'center',
  },

  logoCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: theme.colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,

    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  logoIcon: {
    fontSize: 55,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },

  appName: {
    fontSize: 38,
    fontWeight: 'bold',
    color: theme.colors.white,
    letterSpacing: 1,
  },

  tagline: {
    marginTop: 10,
    fontSize: 15,
    color: theme.colors.white,
    textAlign: 'center',
  },

  bottomContainer: {
    position: 'absolute',
    bottom: 35,
  },

  bottomText: {
    color: '#E5F5EC',
    fontSize: 13,
  },
});

export default SplashScreen;
