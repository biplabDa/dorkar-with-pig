import React, {useEffect, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import theme from '../../constants/theme';
import {
  authRequest,
  establishSession,
  apiRequest,
  saveSessionProfile,
  getBiometricType,
  isBiometricLoginEnabled,
  enableBiometricLogin,
  unlockBiometricSession,
} from '../../services/api';
import PasswordBoxes from '../../components/PasswordBoxes';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const LoginScreen = ({navigation, route}) => {
  const insets = useSafeAreaInsets();
  const [mobile, setMobile] = useState(route?.params?.mobile || '');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pendingConfirmCode, setPendingConfirmCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [biometricType, setBiometricType] = useState(null);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getBiometricType(), isBiometricLoginEnabled()])
      .then(([type, enabled]) => {
        if (!active) return;
        setBiometricType(type);
        setBiometricEnabled(enabled);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const biometricName = biometricType === 'FaceID'
    ? 'Face ID'
    : biometricType === 'TouchID'
      ? 'Touch ID'
      : biometricType === 'Fingerprint'
        ? 'fingerprint'
        : 'biometric';

  const askToEnableBiometricLogin = () => new Promise(resolve => {
    Alert.alert(
      `Enable ${biometricName}?`,
      `Use ${biometricName} next time you sign in to Dorkar on this device.`,
      [
        {text: 'Not now', style: 'cancel', onPress: () => resolve(false)},
        {text: 'Enable', onPress: () => resolve(true)},
      ],
      {cancelable: false},
    );
  });

  const biometricLogin = async () => {
    setBusy(true);
    try {
      const profile = await unlockBiometricSession();
      navigation.replace(profile.role === 'ADMIN' ? 'PigFarm' : 'Home');
    } catch (error) {
      Alert.alert('Biometric Sign-In Unavailable', `${error.message}\n\nYou can sign in with your password.`);
    } finally {
      setBusy(false);
    }
  };

  const login = async () => {
    if (mobile.length !== 10 || !/^\d{6}$/.test(password)) {
      Alert.alert('Details Required', 'Enter your 10-digit mobile number and six-digit password.');
      return;
    }
    setBusy(true);
    try {
      const session = await authRequest('/auth/login', {mobile, password});

      await establishSession(session);
      const profile = await apiRequest('/me');
      await saveSessionProfile(profile);

      if (biometricType) {
        const shouldEnable = await askToEnableBiometricLogin();
        if (shouldEnable) {
          try {
            await enableBiometricLogin();
            setBiometricEnabled(true);
          } catch (error) {
            Alert.alert('Unable to Enable Biometric Sign-In', error.message);
          }
        } else {
          setBiometricEnabled(false);
        }
      }

      console.log('User profile:', profile);
      navigation.replace(profile.role === 'ADMIN' ? 'PigFarm' : 'Home');
    } catch (error) {
      if (error.code === 'UserNotConfirmedException') {
        setMode('confirm');
        return;
      }
      Alert.alert('Unable to Log In', error.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmMobile = async () => {
    if (mobile.length !== 10 || !pendingConfirmCode.trim()) {
      Alert.alert('Details Required', 'Enter your mobile number and SMS confirmation code.');
      return;
    }
    setBusy(true);
    try {
      await authRequest('/auth/confirm-registration', {mobile, code: pendingConfirmCode.trim()});
      setMode('login');
      Alert.alert('Mobile Confirmed', 'You can now sign in with your password.');
    } catch (error) {
      Alert.alert('Unable to Confirm Mobile', error.message);
    } finally {
      setBusy(false);
    }
  };

  const resendConfirmation = async () => {
    try {
      await authRequest('/auth/resend-confirmation', {mobile});
      Alert.alert('Code Sent', 'A new confirmation code was sent by SMS.');
    } catch (error) {
      Alert.alert('Unable to Resend Code', error.message);
    }
  };

  const startPasswordReset = async () => {
    if (mobile.length !== 10) {
      Alert.alert('Mobile Number Required', 'Enter your 10-digit mobile number first.');
      return;
    }
    setBusy(true);
    try {
      await authRequest('/auth/forgot-password', {mobile});
      setMode('reset');
    } catch (error) {
      Alert.alert('Unable to Reset Password', error.message);
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!code.trim() || !/^\d{6}$/.test(newPassword)) {
      Alert.alert('Details Required', 'Enter the SMS code and a new six-digit numeric password.');
      return;
    }
    setBusy(true);
    try {
      await authRequest('/auth/reset-password', {mobile, code, password: newPassword});
      setPassword('');
      setNewPassword('');
      setCode('');
      setMode('login');
      Alert.alert('Password Updated', 'Sign in with your new password.');
    } catch (error) {
      Alert.alert('Unable to Reset Password', error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}>
      <ScrollView
        contentContainerStyle={[styles.content, {paddingTop: Math.max(28, insets.top + 8), paddingBottom: Math.max(40, insets.bottom + 24)}]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <View style={styles.logoCircle}><Text style={styles.logoIcon}>↔</Text></View>
        <Text style={styles.title}>
          {mode === 'login' ? 'Welcome to Dorkar' : mode === 'confirm' ? 'Verify Mobile Number' : 'Reset Password'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'login'
            ? 'আপনার প্রয়োজনের সঠিক মানুষ খুঁজে নিন'
            : mode === 'confirm'
              ? 'Enter the SMS confirmation code sent to your mobile number.'
              : 'We will send a reset code to your verified mobile number.'}
        </Text>

        <Text style={styles.label}>Mobile Number</Text>
        <View style={styles.phoneContainer}>
          <Text style={styles.countryCode}>+91</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter mobile number"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            maxLength={10}
            editable={mode !== 'reset'}
            value={mobile}
            onChangeText={value => setMobile(value.replace(/\D/g, ''))}
          />
        </View>

        {mode === 'login' ? (
          <>
            <Text style={[styles.label, styles.passwordLabel]}>Password</Text>
            <PasswordBoxes value={password} onChangeText={setPassword} onSubmitEditing={login} />
            <TouchableOpacity style={styles.forgotButton} onPress={startPasswordReset}>
              <Text style={styles.registerLink}>Forgot password?</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={login} disabled={busy} activeOpacity={0.8}>
              <Text style={styles.buttonText}>{busy ? 'Please wait…' : 'Log In'}</Text>
            </TouchableOpacity>
            {biometricEnabled && biometricType ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={biometricLogin}
                disabled={busy}
                style={styles.biometricButton}
                activeOpacity={0.8}>
                <Text style={styles.biometricButtonText}>Continue with {biometricName}</Text>
              </TouchableOpacity>
            ) : null}
            <View style={styles.registerRow}>
              <Text style={styles.registerPrompt}>New to Dorkar? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.registerLink}>Register</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : mode === 'confirm' ? (
          <>
            <Text style={[styles.label, styles.passwordLabel]}>SMS Confirmation Code</Text>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter confirmation code"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={pendingConfirmCode}
              onChangeText={setPendingConfirmCode}
            />
            <TouchableOpacity style={styles.button} onPress={confirmMobile} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? 'Please wait…' : 'Confirm Mobile'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.forgotButton} onPress={resendConfirmation}>
              <Text style={styles.registerLink}>Resend SMS code</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.forgotButton} onPress={() => setMode('login')}>
              <Text style={styles.registerLink}>Back to Log In</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={[styles.label, styles.passwordLabel]}>SMS Reset Code</Text>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter code"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={code}
              onChangeText={setCode}
            />
            <Text style={[styles.label, styles.passwordLabel]}>New Password</Text>
            <PasswordBoxes value={newPassword} onChangeText={setNewPassword} accessibilityLabel="New six-digit password" />
            <TouchableOpacity style={styles.button} onPress={resetPassword} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? 'Please wait…' : 'Update Password'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.forgotButton} onPress={() => setMode('login')}>
              <Text style={styles.registerLink}>Back to Log In</Text>
            </TouchableOpacity>
          </>
        )}

        <Text style={styles.terms}>By continuing, you agree to our Terms & Privacy Policy.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: theme.colors.background},
  content: {flexGrow: 1, paddingHorizontal: 25, paddingVertical: 28, justifyContent: 'center'},
  logoCircle: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: theme.colors.primary,
    justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 20,
  },
  logoIcon: {fontSize: 40, color: theme.colors.white, fontWeight: 'bold'},
  title: {fontSize: 28, fontWeight: 'bold', color: theme.colors.text, textAlign: 'center'},
  subtitle: {fontSize: 15, color: theme.colors.gray, textAlign: 'center', marginTop: 8, marginBottom: 30},
  label: {fontSize: 15, fontWeight: '600', color: theme.colors.text, marginBottom: 8},
  phoneContainer: {
    height: 55, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15,
  },
  countryCode: {fontSize: 16, fontWeight: '600', color: theme.colors.text, marginRight: 10},
  input: {flex: 1, fontSize: 16, color: theme.colors.text},
  passwordLabel: {marginTop: 18},
  passwordInput: {
    height: 55, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.white, paddingHorizontal: 15, fontSize: 16, color: theme.colors.text,
  },
  forgotButton: {alignSelf: 'flex-end', marginTop: 12},
  button: {
    height: 55, backgroundColor: theme.colors.primary, borderRadius: theme.radius.medium,
    justifyContent: 'center', alignItems: 'center', marginTop: 20,
  },
  buttonText: {color: theme.colors.white, fontSize: 17, fontWeight: 'bold'},
  biometricButton: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  biometricButtonText: {color: theme.colors.primary, fontSize: 16, fontWeight: '700'},
  registerRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 22},
  registerPrompt: {color: theme.colors.gray, fontSize: 15},
  registerLink: {color: theme.colors.primary, fontWeight: '700', fontSize: 15},
  terms: {textAlign: 'center', color: '#9CA3AF', fontSize: 11, marginTop: 28, lineHeight: 18},
});

export default LoginScreen;
