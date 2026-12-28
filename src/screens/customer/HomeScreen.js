import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import AppFooter from '../../components/AppFooter';

import theme from '../../constants/theme';
import {apiRequest} from '../../services/api';
import categories from '../../constants/categories';

const HomeScreen = ({navigation}) => {
  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      const profile = await apiRequest('/me');
      setCustomerName(typeof profile.name === 'string' ? profile.name.trim() : '');
    } catch {
      setCustomerName('');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadProfile);
    return unsubscribe;
  }, [navigation, loadProfile]);

  const filteredCategories = useMemo(() => {
    if (!search.trim()) {
      return categories;
    }

    return categories.filter(item =>
      item.title.toLowerCase().includes(search.toLowerCase()),
    );
  }, [search]);

  const handleCategoryPress = category => {
    navigation.navigate('RequirementForm', {
      category: category.title,
    });
  };

  const footer = (
    <AppFooter style={styles.bottomNav}>


        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navIcon}>🏠</Text>
          <Text style={[styles.navText, styles.activeText]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate('MyRequirements')}>

          <Text style={styles.navIcon}>📋</Text>
          <Text style={styles.navText}>
            Requests
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() =>
            navigation.navigate('RequirementForm')
          }>

          <Text style={styles.addIcon}>+</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Notifications')}>
          <Text style={styles.navIcon}>🔔</Text>
          <Text style={styles.navText}>
            Alerts
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.navIcon}>👤</Text>
          <Text style={styles.navText}>
            Profile
          </Text>
        </TouchableOpacity>

    </AppFooter>
  );

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.scrollContent}
      withFooter
      footer={footer}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.smallText}>
              {customerName ? `Welcome, ${customerName} 👋` : 'Welcome 👋'}
            </Text>

            <Text style={styles.heading}>
              আপনার কী প্রয়োজন?
            </Text>
          </View>

          <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.profileIcon}>👤</Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search category..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle}>
              আপনার প্রয়োজন জানান
            </Text>

            <Text style={styles.bannerSubtitle}>
              আমরা সঠিক মানুষ বা provider-এর সাথে
              আপনার connection করিয়ে দেব।
            </Text>

            {/* <TouchableOpacity
              style={styles.bannerButton}
              onPress={() =>
                navigation.navigate('RequirementForm')
              }>

              <Text style={styles.bannerButtonText}>
                Requirement দিন
              </Text>

            </TouchableOpacity> */}
          </View>

          <Text style={styles.bannerIcon}>🤝</Text>
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Categories
          </Text>

          <Text style={styles.seeAll}>
            See All
          </Text>
        </View>

        <View style={styles.categoryGrid}>
          {filteredCategories.map(category => (
            <TouchableOpacity
              key={category.id}
              style={styles.categoryCard}
              activeOpacity={0.8}
              onPress={() => handleCategoryPress(category)}>

              <View style={styles.categoryIcon}>
                <Text style={styles.iconText}>
                  {category.icon}
                </Text>
              </View>

              <Text
                style={styles.categoryTitle}
                numberOfLines={2}>
                {category.title}
              </Text>

            </TouchableOpacity>
          ))}
        </View>

        {/* How it works */}
        <Text style={[styles.sectionTitle, styles.howTitle]}>
          কীভাবে কাজ করবে?
        </Text>

        <View style={styles.stepsContainer}>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>

            <View>
              <Text style={styles.stepTitle}>
                প্রয়োজন জানান
              </Text>

              <Text style={styles.stepText}>
                আপনার প্রয়োজন ও location দিন
              </Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>

            <View>
              <Text style={styles.stepTitle}>
                সঠিক মানুষ খোঁজা হবে
              </Text>

              <Text style={styles.stepText}>
                আমরা suitable seller/provider খুঁজব
              </Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>

            <View>
              <Text style={styles.stepTitle}>
                Connection
              </Text>

              <Text style={styles.stepText}>
                Customer ও provider-এর connection হবে
              </Text>
            </View>
          </View>

        </View>

       

    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },

  smallText: {
    fontSize: 14,
    color: theme.colors.gray,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 4,
  },

  profileButton: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: '#E3F4EA',
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileIcon: {
    fontSize: 23,
  },

  searchBox: {
    height: 52,
    backgroundColor: theme.colors.white,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  searchIcon: {
    fontSize: 19,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.text,
  },

  banner: {
    backgroundColor: theme.colors.primary,
    borderRadius: 20,
    padding: 20,
    marginTop: 20,
    flexDirection: 'row',
    minHeight: 155,
    overflow: 'hidden',
  },

  bannerTextContainer: {
    flex: 1,
  },

  bannerTitle: {
    color: theme.colors.white,
    fontSize: 20,
    fontWeight: 'bold',
  },

  bannerSubtitle: {
    color: '#E5F5EC',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    paddingRight: 5,
  },

  bannerButton: {
    backgroundColor: theme.colors.white,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 13,
  },

  bannerButtonText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: 'bold',
  },

  bannerIcon: {
    fontSize: 55,
    position: 'absolute',
    right: 15,
    bottom: 20,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 25,
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  seeAll: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },

  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  categoryCard: {
    width: '23%',
    minHeight: 105,
    backgroundColor: theme.colors.white,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8EEE9',
  },

  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EEF8F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },

  iconText: {
    fontSize: 25,
  },

  categoryTitle: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    color: theme.colors.text,
  },

  howTitle: {
    marginTop: 18,
    marginBottom: 15,
  },

  stepsContainer: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: 15,
  },

  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  stepNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  stepNumberText: {
    color: theme.colors.white,
    fontWeight: 'bold',
  },

  stepTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  stepText: {
    fontSize: 12,
    color: theme.colors.gray,
    marginTop: 3,
  },

  noteBox: {
    backgroundColor: '#FFF8E7',
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    marginTop: 15,
  },

  noteIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  noteText: {
    flex: 1,
    fontSize: 12,
    color: '#6B5A2A',
    lineHeight: 17,
  },

  bottomNav: {
    backgroundColor: theme.colors.white,
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },

  navItem: {
    alignItems: 'center',
    width: 55,
  },

  navIcon: {
    fontSize: 19,
  },

  navText: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 3,
  },

  activeText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },

  addButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -25,
    elevation: 5,
  },

  addIcon: {
    color: theme.colors.white,
    fontSize: 30,
    fontWeight: '300',
  },
});

export default HomeScreen;
