import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';
import theme from '../../constants/theme';
import {getCategoryFormConfig} from '../../constants/categoryFormConfig';

const ADMIN_PHONE = '7384245175';
const ADMIN_PHONE_WITH_COUNTRY_CODE = `91${ADMIN_PHONE}`;

const RequirementDetailsScreen = ({navigation, route}) => {
  const isAdmin = route?.params?.isAdmin === true;
  const requirement = route?.params?.requirement || {
    id: 'REQ-1001',
    category: 'ধান',
    requirement: '৫০ কুইন্টাল ধান প্রয়োজন',
    location: 'Bangaon',
    date: '16 Sep 2026',
    status: 'SEARCHING',
    statusText: 'Provider খোঁজা হচ্ছে',
  };

  const customer = {
    name: requirement.name || 'You',
    mobile: requirement.mobile || '',
  };

  const quantity = requirement.quantity || 'Not specified';
  const categoryForm = getCategoryFormConfig(requirement.category);
  const categorySpecificDetails = categoryForm.extraFields
    .filter(field => typeof requirement.categoryDetails?.[field.key] === 'string' && requirement.categoryDetails[field.key].trim())
    .map(field => ({...field, value: requirement.categoryDetails[field.key]}));
  const budget = requirement.budget
    ? `₹${Number(requirement.budget).toLocaleString('en-IN')}`
    : 'Not specified';
  const description = requirement.description || 'No additional details provided.';

  const callContact = () => {
    const phoneNumber = isAdmin ? customer.mobile : `+${ADMIN_PHONE_WITH_COUNTRY_CODE}`;
    Linking.openURL(`tel:${phoneNumber}`).catch(() => {
      Alert.alert('Call Unavailable', 'Unable to open the phone app.');
    });
  };

  const openWhatsApp = () => {
    const phoneNumber = isAdmin
      ? `91${customer.mobile.replace(/\D/g, '')}`
      : ADMIN_PHONE_WITH_COUNTRY_CODE;
    Linking.openURL(`https://wa.me/${phoneNumber}`).catch(() => {
      Alert.alert('WhatsApp Unavailable', 'Unable to open WhatsApp on this device.');
    });
  };

  const getStatus = () => {
    switch (requirement.status) {
      case 'NEW':
        return {
          text: 'নতুন Requirement',
          color: '#16834B',
          background: '#EAF7EF',
        };

      case 'SEARCHING':
        return {
          text: 'Provider খোঁজা হচ্ছে',
          color: '#A16A00',
          background: '#FFF5DD',
        };

      case 'CONTACTED':
        return {
          text: 'Customer Contacted',
          color: '#A16A00',
          background: '#FFF5DD',
        };

      case 'VERIFIED':
        return {
          text: 'Requirement Verified',
          color: '#A16A00',
          background: '#FFF5DD',
        };

      case 'CANCELLED':
        return {
          text: 'Cancelled',
          color: '#B91C1C',
          background: '#FEF2F2',
        };

      case 'FOUND':
        return {
          text: 'Provider Found',
          color: '#2563EB',
          background: '#E8F1FF',
        };

      case 'CONNECTED':
      case 'DISCUSSION':
      case 'CONFIRMED':
        return {
          text: 'Customer Connected',
          color: '#2563EB',
          background: '#E8F1FF',
        };

      case 'COMPLETED':
        return {
          text: 'Completed',
          color: '#087F5B',
          background: '#E5F7F0',
        };

      default:
        return {
          text: 'Processing',
          color: '#6B7280',
          background: '#F3F4F6',
        };
    }
  };

  const status = getStatus();

  return (
    <SafeAreaView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>

          <Text style={styles.backIcon}>‹</Text>

        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Requirement Details
        </Text>

        <TouchableOpacity style={styles.moreButton}>
          <Text style={styles.moreIcon}>⋮</Text>
        </TouchableOpacity>

      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>

        {/* Main Card */}
        <View style={styles.mainCard}>

          <View style={styles.topRow}>

            <View style={styles.categoryContainer}>

              <View style={styles.categoryIcon}>
                <Text style={styles.emoji}>
                  {requirement.category === 'ধান'
                    ? '🌾'
                    : requirement.category === 'রাজমিস্ত্রি'
                    ? '🧱'
                    : requirement.category === 'জমি কেনা'
                    ? '🏞️'
                    : '📌'}
                </Text>
              </View>

              <View>
                <Text style={styles.category}>
                  {requirement.category}
                </Text>

                <Text style={styles.requestId}>
                  {requirement.publicId || requirement.id}
                </Text>
              </View>

            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: status.background,
                },
              ]}>

              <Text
                style={[
                  styles.statusText,
                  {
                    color: status.color,
                  },
                ]}>

                {status.text}

              </Text>

            </View>

          </View>

          <Text style={styles.requirementTitle}>
            {requirement.requirement}
          </Text>

          <View style={styles.dateRow}>
            <Text style={styles.dateIcon}>📅</Text>

            <Text style={styles.dateText}>
              Submitted on {requirement.date}
            </Text>
          </View>

        </View>

        {/* Requirement Information */}
        <Text style={styles.sectionTitle}>
          Requirement Information
        </Text>

        <View style={styles.infoCard}>

          <InfoRow
            icon="📍"
            label="Location"
            value={requirement.location}
          />

          <InfoRow
            icon="📦"
            label={categoryForm.quantityLabel}
            value={quantity}
          />

          <InfoRow
            icon="💰"
            label="Approx. Budget"
            value={budget}
          />

          <InfoRow
            icon="📝"
            label={categoryForm.requirementLabel.replace(/\s*\*$/, '')}
            value={requirement.requirement}
          />

        </View>

        {categorySpecificDetails.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Category Details</Text>
            <View style={styles.infoCard}>
              {categorySpecificDetails.map(field => (
                <InfoRow key={field.key} icon="📌" label={field.label} value={field.value} />
              ))}
            </View>
          </>
        )}

        {/* Description */}
        <Text style={styles.sectionTitle}>
          Additional Details
        </Text>

        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionText}>
            {description}
          </Text>
        </View>

        {/* Customer */}
        <Text style={styles.sectionTitle}>
          Customer Information
        </Text>

        <View style={styles.customerCard}>

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
            {customer.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>
              {customer.name}
            </Text>

            <Text style={styles.customerMobile}>
            {isAdmin
              ? customer.mobile ? `+91 ${customer.mobile}` : 'Mobile number unavailable'
              : `Dorkar Support · +91 ${ADMIN_PHONE}`}
            </Text>
          </View>

        </View>

        {/* Provider Status */}
        <Text style={styles.sectionTitle}>
          Provider Status
        </Text>

        <View style={styles.providerCard}>

          <View style={styles.providerIcon}>
            <Text style={styles.providerEmoji}>
              🤝
            </Text>
          </View>

          <View style={styles.providerInfo}>
            <Text style={styles.providerTitle}>
              {requirement.status === 'CONNECTED'
                ? 'Provider Connected'
                : requirement.status === 'FOUND'
                  ? 'Provider Found'
                  : requirement.status === 'CANCELLED'
                    ? 'Requirement Cancelled'
                    : requirement.status === 'COMPLETED'
                      ? 'Deal Completed'
                      : 'Provider Search চলছে'}
            </Text>

            <Text style={styles.providerText}>
              {requirement.status === 'CONNECTED'
                ? 'Suitable provider-এর সাথে connection করা হয়েছে।'
                : requirement.status === 'FOUND'
                  ? 'আপনার জন্য উপযুক্ত provider পাওয়া গেছে।'
                  : requirement.status === 'CANCELLED'
                    ? 'এই requirement বাতিল করা হয়েছে।'
                    : requirement.status === 'COMPLETED'
                      ? 'এই requirement-এর deal completed হয়েছে।'
                      : 'আমরা আপনার requirement অনুযায়ী suitable provider খুঁজছি।'}
            </Text>
          </View>

        </View>

        {/* Contact Buttons */}
        <View style={styles.contactRow}>

          <TouchableOpacity
            style={styles.callButton}
            onPress={callContact}>

            <Text style={styles.contactIcon}>
              📞
            </Text>

            <Text style={styles.callText}>
              {isAdmin ? 'Call Customer' : 'Call Support'}
            </Text>

          </TouchableOpacity>

          <TouchableOpacity
            style={styles.whatsappButton}
            onPress={openWhatsApp}>

            <Text style={styles.contactIcon}>
              💬
            </Text>

            <Text style={styles.whatsappText}>
              {isAdmin ? 'WhatsApp Customer' : 'WhatsApp Support'}
            </Text>

          </TouchableOpacity>

        </View>

        {/* Deal Status */}
        <TouchableOpacity
          style={styles.dealButton}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate('DealStatus', {
              requirement,
            })
          }>

          <View>
            <Text style={styles.dealTitle}>
              View Deal Status
            </Text>

            <Text style={styles.dealSubtitle}>
              Requirement-এর complete progress দেখুন
            </Text>
          </View>

          <Text style={styles.dealArrow}>
            →
          </Text>

        </TouchableOpacity>

        {/* Commission Note */}
        {/* <View style={styles.noteBox}>

          <Text style={styles.noteIcon}>
            ℹ️
          </Text>

          <Text style={styles.noteText}>
            Commission / brokerage amount এই app-এ
            display করা হবে না। Customer ও provider
            প্রয়োজন অনুযায়ী সরাসরি আলোচনা করতে পারবেন।
          </Text>

        </View> */}

      </ScrollView>

    </SafeAreaView>
  );
};

const InfoRow = ({icon, label, value}) => {
  return (
    <View style={styles.infoRow}>

      <View style={styles.infoIconBox}>
        <Text style={styles.infoIcon}>
          {icon}
        </Text>
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>
          {label}
        </Text>

        <Text style={styles.infoValue}>
          {value}
        </Text>
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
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
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  moreButton: {
    width: 40,
    alignItems: 'center',
  },

  moreIcon: {
    fontSize: 27,
    color: theme.colors.text,
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  mainCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 18,
    padding: 17,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  categoryIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#EEF8F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },

  emoji: {
    fontSize: 28,
  },

  category: {
    fontSize: 17,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  requestId: {
    fontSize: 11,
    color: theme.colors.gray,
    marginTop: 4,
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 12,
    maxWidth: 130,
  },

  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  requirementTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 18,
    lineHeight: 24,
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },

  dateIcon: {
    fontSize: 13,
    marginRight: 7,
  },

  dateText: {
    fontSize: 11,
    color: theme.colors.gray,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 22,
    marginBottom: 10,
  },

  infoCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: 15,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  infoRowLast: {
    marginBottom: 0,
  },

  infoIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#F1F7F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },

  infoIcon: {
    fontSize: 18,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 10,
    color: theme.colors.gray,
  },

  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 2,
  },

  descriptionCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 15,
    padding: 15,
  },

  descriptionText: {
    fontSize: 13,
    color: theme.colors.gray,
    lineHeight: 20,
  },

  customerCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 15,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    color: theme.colors.white,
    fontSize: 20,
    fontWeight: 'bold',
  },

  customerInfo: {
    marginLeft: 12,
  },

  customerName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  customerMobile: {
    fontSize: 12,
    color: theme.colors.gray,
    marginTop: 3,
  },

  providerCard: {
    backgroundColor: '#EEF8F2',
    borderRadius: 15,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },

  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  providerEmoji: {
    fontSize: 24,
  },

  providerInfo: {
    flex: 1,
  },

  providerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },

  providerText: {
    fontSize: 11,
    color: theme.colors.gray,
    lineHeight: 17,
    marginTop: 4,
  },

  contactRow: {
    flexDirection: 'row',
    marginTop: 18,
  },

  callButton: {
    flex: 1,
    height: 50,
    borderRadius: 13,
    backgroundColor: '#EAF7EF',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginRight: 6,
  },

  whatsappButton: {
    flex: 1,
    height: 50,
    borderRadius: 13,
    backgroundColor: '#EAF7EF',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginLeft: 6,
  },

  contactIcon: {
    fontSize: 17,
    marginRight: 7,
  },

  callText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },

  whatsappText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },

  dealButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 15,
    padding: 16,
    marginTop: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  dealTitle: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: 'bold',
  },

  dealSubtitle: {
    color: '#DDF3E6',
    fontSize: 11,
    marginTop: 4,
  },

  dealArrow: {
    color: theme.colors.white,
    fontSize: 25,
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
    color: '#6B5A2A',
    fontSize: 11,
    lineHeight: 17,
  },
});

export default RequirementDetailsScreen;
