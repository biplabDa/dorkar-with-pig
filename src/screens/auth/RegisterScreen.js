import React, {useState} from 'react';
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
import {authRequest} from '../../services/api';
import PasswordBoxes from '../../components/PasswordBoxes';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const RegisterScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const register = async () => {
    if (!name.trim()) {
      Alert.alert('Name Required', 'Please enter your name.');
      return;
    }
    if (mobile.length !== 10) {
      Alert.alert('Invalid Mobile Number', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^\d{6}$/.test(password)) {
      Alert.alert('Invalid Password', 'Enter a six-digit numeric password.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords Do Not Match', 'Please check your password and confirmation.');
      return;
    }

    setBusy(true);
    try {
      const result = await authRequest('/auth/register', {name: name.trim(), mobile, password});
      if (result.confirmed) {
        navigation.replace('Login', {mobile});
      }
    } catch (error) {
      Alert.alert('Registration Failed', error.message);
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
        contentContainerStyle={[styles.content, {paddingTop: Math.max(35, insets.top + 8), paddingBottom: Math.max(40, insets.bottom + 24)}]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>↔</Text>
        </View>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Register to get started with Dorkar</Text>

        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your name"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
          value={name}
          onChangeText={setName}
          returnKeyType="next"
        />

        <Text style={styles.label}>Mobile Number</Text>
        <View style={styles.phoneContainer}>
          <Text style={styles.countryCode}>+91</Text>
          <TextInput
            style={styles.phoneInput}
            placeholder="Enter mobile number"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            maxLength={10}
            value={mobile}
            onChangeText={value => setMobile(value.replace(/\D/g, ''))}
          />
        </View>

        <Text style={styles.label}>Password</Text>
        <PasswordBoxes value={password} onChangeText={setPassword} accessibilityLabel="Six-digit password" />

        <Text style={styles.label}>Confirm Password</Text>
        <PasswordBoxes
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          onSubmitEditing={register}
          accessibilityLabel="Confirm six-digit password"
        />
        

        <TouchableOpacity
          style={styles.button}
          onPress={register}
          disabled={busy}
          activeOpacity={0.8}>
          <Text style={styles.buttonText}>
            {busy ? 'Please wait…' : 'Register'}
          </Text>
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginPrompt}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.loginLink}>Log In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: theme.colors.background},
  content: {flexGrow: 1, paddingHorizontal: 25, paddingVertical: 35, justifyContent: 'center'},
  logoCircle: {
    width: 70, height: 70, borderRadius: 35, backgroundColor: theme.colors.primary,
    justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 16,
  },
  logoIcon: {fontSize: 35, color: theme.colors.white, fontWeight: 'bold'},
  title: {fontSize: 27, fontWeight: 'bold', color: theme.colors.text, textAlign: 'center'},
  subtitle: {fontSize: 15, color: theme.colors.gray, textAlign: 'center', marginTop: 8, marginBottom: 26},
  label: {fontSize: 15, fontWeight: '600', color: theme.colors.text, marginBottom: 7, marginTop: 13},
  input: {
    height: 53, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.white, paddingHorizontal: 15, fontSize: 15, color: theme.colors.text,
  },
  phoneContainer: {
    height: 53, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: theme.radius.medium,
    backgroundColor: theme.colors.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15,
  },
  countryCode: {fontSize: 16, fontWeight: '600', color: theme.colors.text, marginRight: 10},
  phoneInput: {flex: 1, fontSize: 15, color: theme.colors.text},
  button: {
    height: 55, backgroundColor: theme.colors.primary, borderRadius: theme.radius.medium,
    justifyContent: 'center', alignItems: 'center', marginTop: 24,
  },
  buttonText: {color: theme.colors.white, fontSize: 17, fontWeight: 'bold'},
  loginRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 22},
  resendButton: {alignSelf: 'center', marginTop: 18},
  loginPrompt: {color: theme.colors.gray, fontSize: 14},
  loginLink: {color: theme.colors.primary, fontWeight: '700', fontSize: 14},
});

export default RegisterScreen;
