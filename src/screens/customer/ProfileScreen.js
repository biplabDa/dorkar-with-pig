import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
} from 'react-native';

import theme from '../../constants/theme';
import {apiRequest, clearSession} from '../../services/api';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const normalizeMobile = value => String(value || '').replace(/\D/g, '').slice(-10);

const ProfileField = ({
  isEditing,
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
}) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label}</Text>

    {isEditing ? (
      <TextInput
        style={styles.fieldInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType || 'default'}
        autoCapitalize="words"
      />
    ) : (
      <Text style={styles.fieldValue}>{value || 'Not added'}</Text>
    )}
  </View>
);

const MenuItem = ({icon, title, subtitle, onPress, danger}) => (
  <TouchableOpacity style={styles.menuItem} activeOpacity={0.75} onPress={onPress}>
    <View style={[styles.menuIconBox, danger && styles.dangerIconBox]}>
      <Text style={[styles.menuIcon, danger && styles.dangerText]}>{icon}</Text>
    </View>
    <View style={styles.menuTextBox}>
      <Text style={[styles.menuTitle, danger && styles.dangerText]}>{title}</Text>
      {subtitle ? <Text style={styles.menuSubtitle}>{subtitle}</Text> : null}
    </View>
    <Text style={styles.menuArrow}>›</Text>
  </TouchableOpacity>
);

const ProfileScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [isEditing, setIsEditing] = useState(false);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [location, setLocation] = useState('');

  const [editName, setEditName] = useState(name);
  const [editMobile, setEditMobile] = useState(mobile);
  const [editLocation, setEditLocation] = useState(location);

  useEffect(() => {
    apiRequest('/me')
      .then(profile => {
        setName(profile.name || '');
        setMobile(normalizeMobile(profile.mobile));
        setLocation(profile.location || '');
        setEditName(profile.name || '');
        setEditMobile(normalizeMobile(profile.mobile));
        setEditLocation(profile.location || '');
      })
      .catch(error => Alert.alert('Unable to Load Profile', error.message));
  }, []);

  const handleSave = async () => {
    if (!editName.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }

    if (editMobile && !/^[0-9]{10}$/.test(editMobile)) {
      Alert.alert('Invalid Mobile', 'Enter a valid 10-digit mobile number.');
      return;
    }

    try {
      const profile = await apiRequest('/me', {
        method: 'PUT',
        body: {
          name: editName.trim(),
          mobile: editMobile.trim(),
          location: editLocation.trim(),
        },
      });
      setName(profile.name);
      setMobile(normalizeMobile(profile.mobile || editMobile));
      setLocation(profile.location || '');
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (error) {
      Alert.alert('Unable to Save Profile', error.message);
    }
  };

  const handleCancelEdit = () => {
    setEditName(name);
    setEditMobile(mobile);
    setEditLocation(location);
    setIsEditing(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await clearSession();
            navigation.replace('Login');
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="transparent"
        barStyle="dark-content"
        translucent
      />

      {/* Header */}
      <View style={[styles.header, {paddingTop: 18 + insets.top, paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right}]}>
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Profile</Text>
        </View>

        {!isEditing && (
          <TouchableOpacity
            style={styles.headerEditButton}
            onPress={() => setIsEditing(true)}>
            <Text style={styles.headerEditText}>✎ Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, {paddingBottom: 35 + insets.bottom, paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right}]}>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {name ? name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>

          <Text style={styles.profileName}>{name || 'Your Name'}</Text>

          <Text style={styles.profileMobile}>
            {mobile ? `+91 ${mobile}` : 'Mobile number not added'}
          </Text>

          <View style={styles.memberBadge}>
            <Text style={styles.memberBadgeText}>Dorkar Customer</Text>
          </View>
        </View>

        {/* Personal Information */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <ProfileField
            isEditing={isEditing}
            label="Full Name"
            value={isEditing ? editName : name}
            onChangeText={setEditName}
            placeholder="Enter your full name"
          />

          <View style={styles.fieldDivider} />

          <ProfileField
            isEditing={isEditing}
            label="Contact Mobile Number"
            value={isEditing ? editMobile : mobile}
            onChangeText={value => setEditMobile(value.replace(/\D/g, '').slice(0, 10))}
            placeholder="10-digit mobile number"
            keyboardType="number-pad"
          />
          {isEditing ? (
            <Text style={styles.mobileHint}>
              This updates your contact number. Your sign-in number stays the same.
            </Text>
          ) : null}

          <View style={styles.fieldDivider} />

          <ProfileField
            isEditing={isEditing}
            label="Location"
            value={isEditing ? editLocation : location}
            onChangeText={setEditLocation}
            placeholder="Enter your location"
          />

          {isEditing && (
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancelEdit}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSave}>
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Account */}
        <Text style={styles.groupTitle}>MY ACCOUNT</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="▤"
            title="My Requirements"
            subtitle="View and track your requests"
            onPress={() => navigation.navigate('MyRequirements')}
          />

          <View style={styles.menuDivider} />

          <MenuItem
            icon="🔔"
            title="Notifications"
            subtitle="Latest updates and alerts"
            onPress={() => navigation.navigate('Notifications')}
          />

          <View style={styles.menuDivider} />

          <MenuItem
            icon="📍"
            title="My Location"
            subtitle={location || 'Add your location'}
            onPress={() => {
              setEditLocation(location);
              setIsEditing(true);
            }}
          />
        </View>

        {/* Support */}
        <Text style={styles.groupTitle}>SUPPORT & INFORMATION</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="☎"
            title="Help & Support"
            subtitle="Get help with your requirements"
            onPress={() =>
              Alert.alert(
                'Help & Support',
                'Please contact the Dorkar support team.',
              )
            }
          />

          <View style={styles.menuDivider} />

          <MenuItem
            icon="ⓘ"
            title="About Dorkar"
            subtitle="Know more about our app"
            onPress={() =>
              Alert.alert(
                'About Dorkar',
                'Dorkar connects customers with suitable sellers and service providers.',
              )
            }
          />
        </View>

        {/* Logout */}
        <View style={styles.menuCard}>
          <MenuItem
            icon="⇥"
            title="Logout"
            subtitle="Sign out from your account"
            danger
            onPress={handleLogout}
          />
        </View>

        <Text style={styles.versionText}>Dorkar App • Version 1.0.0</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  header: {
    backgroundColor: theme.colors.white,
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: theme.colors.text,
  },

  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EAF6EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  backIcon: {
    color: theme.colors.primary,
    fontSize: 28,
    lineHeight: 31,
  },

  headerEditButton: {
    backgroundColor: '#EAF6EF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },

  headerEditText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  content: {
    padding: 16,
    paddingBottom: 35,
  },

  profileCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 18,
    alignItems: 'center',
    padding: 24,
    marginBottom: 16,
  },

  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#EAF6EF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#CDEBD8',
  },

  avatarText: {
    fontSize: 34,
    fontWeight: '700',
    color: theme.colors.primary,
  },

  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
    marginTop: 12,
  },

  profileMobile: {
    fontSize: 13,
    color: theme.colors.gray,
    marginTop: 5,
  },

  memberBadge: {
    backgroundColor: '#EAF6EF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
  },

  memberBadgeText: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  sectionCard: {
    backgroundColor: theme.colors.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 22,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 18,
  },

  fieldContainer: {
    paddingVertical: 5,
  },

  fieldLabel: {
    fontSize: 12,
    color: theme.colors.gray,
    marginBottom: 6,
  },

  fieldValue: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '600',
  },

  mobileHint: {
    color: theme.colors.gray,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
    marginBottom: 8,
  },

  fieldInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.text,
    backgroundColor: '#FFFFFF',
  },

  fieldDivider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },

  editActions: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 10,
  },

  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },

  cancelButtonText: {
    color: theme.colors.gray,
    fontSize: 13,
    fontWeight: '600',
  },

  saveButton: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },

  saveButtonText: {
    color: theme.colors.white,
    fontSize: 13,
    fontWeight: '700',
  },

  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },

  menuCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 22,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },

  menuIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF6EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dangerIconBox: {backgroundColor: '#FEF2F2'},
  dangerText: {color: '#DC2626'},

  menuIcon: {
    fontSize: 19,
    color: theme.colors.primary,
  },

  menuTextBox: {
    flex: 1,
  },

  menuTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },

  menuSubtitle: {
    fontSize: 11,
    color: theme.colors.gray,
    marginTop: 4,
  },

  menuArrow: {
    fontSize: 25,
    color: '#9CA3AF',
    marginLeft: 8,
  },

  menuDivider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginLeft: 54,
  },

  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
});

export default ProfileScreen;
