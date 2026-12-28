import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';
import theme from '../../constants/theme';
import {apiRequest} from '../../services/api';
import categories from '../../constants/categories';
import {getCategoryFormConfig} from '../../constants/categoryFormConfig';

const RequirementFormScreen = ({navigation, route}) => {
  const [selectedCategory, setSelectedCategory] = useState(route?.params?.category || '');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [categoryAnswers, setCategoryAnswers] = useState({});

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [location, setLocation] = useState('');
  const [requirement, setRequirement] = useState('');
  const [quantity, setQuantity] = useState('');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const formConfig = getCategoryFormConfig(selectedCategory);

  useEffect(() => {
    let active = true;
    apiRequest('/me')
      .then(profile => {
        if (!active) return;
        setName(current => current || profile.name || '');
        setMobile(current => current || String(profile.mobile || '').replace(/\D/g, '').slice(-10));
      })
      .catch(() => {
        // Keep the fields editable so customers can enter their details manually.
      });

    return () => {
      active = false;
    };
  }, []);

  const submitRequirement = async () => {
    if (submitting) return;
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }

    if (mobile.length !== 10) {
      Alert.alert(
        'Invalid Mobile',
        'Please enter a valid 10-digit mobile number.',
      );
      return;
    }

    if (!selectedCategory) {
      Alert.alert('Category Required', 'Please select a category.');
      return;
    }

    if (!location.trim()) {
      Alert.alert('Required', 'Please enter your location.');
      return;
    }

    if (!requirement.trim()) {
      Alert.alert(
        'Required',
        'Please describe your requirement.',
      );
      return;
    }

    const categoryDetails = formConfig.extraFields.reduce((details, field) => {
      const answer = categoryAnswers[field.key]?.trim();
      if (answer) details[field.key] = answer;
      return details;
    }, {});

    const requirementData = {
      category: selectedCategory,
      name,
      mobile,
      location,
      requirement,
      quantity,
      budget,
      description,
      categoryDetails,
      status: 'NEW',
    };

    setSubmitting(true);
    try {
      await apiRequest('/requirements', {method: 'POST', body: requirementData});
      setName('');
      setMobile('');
      setLocation('');
      setRequirement('');
      setQuantity('');
      setBudget('');
      setDescription('');
      setCategoryAnswers({});
      navigation.reset({index: 0, routes: [{name: 'Home'}]});
      Alert.alert(
        'Requirement Submitted',
        'আপনার requirement সফলভাবে submit হয়েছে। আমরা প্রয়োজন অনুযায়ী provider খুঁজে আপনার সাথে যোগাযোগ করব।',
      );
    } catch (error) {
      Alert.alert('Unable to Submit', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}>

          <Text style={styles.backIcon}>‹</Text>

        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Requirement দিন
        </Text>

        <View style={styles.headerSpace} />
      </View>

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">

        {/* Category Dropdown */}
        <Text style={styles.sectionTitle}>
          আপনার প্রয়োজন
        </Text>

        <Text style={styles.label}>Category *</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Category: ${selectedCategory || 'Select a category'}`}
          style={styles.categoryDropdown}
          onPress={() => setCategoryMenuOpen(true)}>
          <Text style={styles.categoryIcon}>
            {categories.find(item => item.title === selectedCategory)?.icon || '📌'}
          </Text>
          <Text style={[styles.categoryValue, !selectedCategory && styles.categoryPlaceholder]}>
            {selectedCategory || 'Select a category'}
          </Text>
          <Text style={styles.dropdownArrow}>⌄</Text>
        </TouchableOpacity>

        {/* Personal Information */}
        <Text style={styles.sectionTitle}>
          আপনার তথ্য
        </Text>

        <Text style={styles.label}>
          Name *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="আপনার নাম লিখুন"
          placeholderTextColor="#9CA3AF"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>
          Mobile Number *
        </Text>

        <View style={styles.phoneBox}>
          <Text style={styles.countryCode}>
            +91
          </Text>

          <TextInput
            style={styles.phoneInput}
            placeholder="10-digit mobile number"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            maxLength={10}
            value={mobile}
            onChangeText={setMobile}
          />
        </View>

        <Text style={styles.label}>
          Location *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Village / Area / City"
          placeholderTextColor="#9CA3AF"
          value={location}
          onChangeText={setLocation}
        />

        {/* Requirement */}
        <Text style={styles.sectionTitle}>
          Requirement Details
        </Text>

        <Text style={styles.label}>{formConfig.requirementLabel}</Text>

        <TextInput
          style={[styles.input, styles.multilineSmall]}
          placeholder={formConfig.requirementPlaceholder}
          placeholderTextColor="#9CA3AF"
          multiline
          value={requirement}
          onChangeText={setRequirement}
        />

        <Text style={styles.label}>{formConfig.quantityLabel}</Text>

        <TextInput
          style={styles.input}
          placeholder={formConfig.quantityPlaceholder}
          placeholderTextColor="#9CA3AF"
          value={quantity}
          onChangeText={setQuantity}
        />

        {formConfig.extraFields.map(field => (
          <View key={field.key}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              style={styles.input}
              placeholder={field.placeholder}
              placeholderTextColor="#9CA3AF"
              value={categoryAnswers[field.key] || ''}
              onChangeText={value => setCategoryAnswers(current => ({...current, [field.key]: value}))}
            />
          </View>
        ))}

        <Text style={styles.label}>
          Approximate Budget
        </Text>

        <TextInput
          style={styles.input}
          placeholder="যেমন: ₹50,000"
          placeholderTextColor="#9CA3AF"
          keyboardType="numeric"
          value={budget}
          onChangeText={setBudget}
        />

        <Text style={styles.label}>
          Additional Details
        </Text>

        <TextInput
          style={[styles.input, styles.description]}
          placeholder="আরও কিছু জানাতে চাইলে এখানে লিখুন..."
          placeholderTextColor="#9CA3AF"
          multiline
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        {/* Process Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>
            ℹ️
          </Text>

          <Text style={styles.infoText}>
            Requirement submit করার পর আমরা আপনার তথ্য যাচাই
            করে উপযুক্ত seller/service provider-এর সাথে
            connection করার চেষ্টা করব।
          </Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={styles.submitButton}
          activeOpacity={0.8}
          onPress={submitRequirement}
          disabled={submitting}>
          {submitting ? (
            <>
              <ActivityIndicator size="small" color={theme.colors.white} />
              <Text style={styles.submitText}>Submitting…</Text>
            </>
          ) : (
            <>
              <Text style={styles.submitText}>Submit Requirement</Text>
              <Text style={styles.arrow}>→</Text>
            </>
          )}

        </TouchableOpacity>

       

      </ScrollView>

      <Modal
        visible={categoryMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryMenuOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            accessibilityLabel="Close categories"
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setCategoryMenuOpen(false)}
          />
          <View style={styles.categoryMenu}>
            <Text style={styles.categoryMenuTitle}>Select Category</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {categories.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.categoryOption, selectedCategory === item.title && styles.selectedCategoryOption]}
                  onPress={() => {
                    setSelectedCategory(item.title);
                    setCategoryAnswers({});
                    setCategoryMenuOpen(false);
                  }}>
                  <Text style={styles.optionIcon}>{item.icon}</Text>
                  <Text style={styles.optionTitle}>{item.title}</Text>
                  {selectedCategory === item.title ? <Text style={styles.selectedMark}>✓</Text> : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  flex: {
    flex: 1,
  },

  header: {
    height: 60,
    backgroundColor: theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF8F2',
    justifyContent: 'center',
    alignItems: 'center',
  },

  backIcon: {
    fontSize: 32,
    color: theme.colors.primary,
    lineHeight: 34,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  headerSpace: {
    width: 40,
  },

  content: {
    padding: 18,
    paddingBottom: 40,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 8,
    marginBottom: 13,
  },

  categoryIcon: {
    fontSize: 21,
    marginRight: 12,
  },

  categoryValue: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },

  categoryDropdown: {
    minHeight: 56,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  categoryPlaceholder: {
    color: '#9CA3AF',
    fontWeight: '400',
  },

  dropdownArrow: {
    color: theme.colors.gray,
    fontSize: 22,
    paddingLeft: 8,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 22,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },

  categoryMenu: {
    maxHeight: '75%',
    backgroundColor: theme.colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
    elevation: 12,
  },

  categoryMenuTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },

  categoryOption: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 8,
  },

  selectedCategoryOption: {
    backgroundColor: '#EAF7EF',
  },

  optionIcon: {
    fontSize: 20,
    marginRight: 12,
  },

  optionTitle: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 15,
  },

  selectedMark: {
    color: theme.colors.primary,
    fontSize: 18,
    fontWeight: '700',
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 7,
    marginTop: 10,
  },

  input: {
    height: 52,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: '#D9E2DC',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: theme.colors.text,
  },

  phoneBox: {
    height: 52,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: '#D9E2DC',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },

  countryCode: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
    marginRight: 8,
  },

  phoneInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
  },

  multilineSmall: {
    height: 75,
    paddingTop: 12,
    textAlignVertical: 'top',
  },

  description: {
    height: 110,
    paddingTop: 12,
  },

  infoBox: {
    backgroundColor: '#FFF8E7',
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    marginTop: 18,
  },

  infoIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#6B5A2A',
  },

  submitButton: {
    height: 56,
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  submitText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },

  arrow: {
    color: theme.colors.white,
    fontSize: 22,
    marginLeft: 10,
  },

  commissionNote: {
    textAlign: 'center',
    color: theme.colors.gray,
    fontSize: 11,
    marginTop: 12,
  },
});

export default RequirementFormScreen;
