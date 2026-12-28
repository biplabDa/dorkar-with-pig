import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

import theme from '../../constants/theme';

const STATUS_STEPS = [
  {
    key: 'NEW',
    title: 'Requirement Submitted',
    description: 'আপনার requirement successfully submitted হয়েছে।',
  },
  {
    key: 'CONTACTED',
    title: 'Customer Contacted',
    description: 'আমাদের team আপনার সাথে যোগাযোগ করেছে।',
  },
  {
    key: 'REQUIREMENT VERIFIED',
    title: 'Requirement Verified',
    description: 'আপনার requirement যাচাই করা হয়েছে।',
  },
  {
    key: 'PROVIDER SEARCHING',
    title: 'Provider Searching',
    description: 'আপনার প্রয়োজন অনুযায়ী seller/provider খোঁজা হচ্ছে।',
  },
  {
    key: 'PROVIDER FOUND',
    title: 'Provider Found',
    description: 'উপযুক্ত seller/provider পাওয়া গেছে।',
  },
  {
    key: 'CUSTOMER CONNECTED',
    title: 'Customer Connected',
    description: 'Customer এবং provider-এর মধ্যে connection তৈরি হয়েছে।',
  },
  {
    key: 'DISCUSSION',
    title: 'Discussion',
    description: 'Customer এবং provider-এর মধ্যে আলোচনা চলছে।',
  },
  {
    key: 'DEAL CONFIRMED',
    title: 'Deal Confirmed',
    description: 'Deal finalise করা হয়েছে।',
  },
  {
    key: 'COMPLETED',
    title: 'Deal Completed',
    description: 'আপনার requirement successfully completed হয়েছে।',
  },
];

const getCurrentIndex = status => {
  switch (status) {
    case 'NEW':
      return 0;

    case 'CONTACTED':
      return 1;

    case 'REQUIREMENT VERIFIED':
    case 'VERIFIED':
      return 2;

    case 'SEARCHING':
    case 'PROVIDER SEARCHING':
      return 3;

    case 'PROVIDER FOUND':
    case 'FOUND':
      return 4;

    case 'CONNECTED':
    case 'CUSTOMER CONNECTED':
      return 5;

    case 'DISCUSSION':
      return 6;

    case 'DEAL CONFIRMED':
      return 7;

    case 'COMPLETED':
      return 8;

    default:
      return 0;
  }
};

const DealStatusScreen = ({navigation, route}) => {
  const requirement = route?.params?.requirement || {};

  const currentStatus = requirement.status || 'NEW';

  const currentIndex = getCurrentIndex(currentStatus);

  const isCancelled = currentStatus === 'CANCELLED';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View>
          <Text style={styles.headerTitle}>Deal Status</Text>
          <Text style={styles.headerSubtitle}>
            Requirement tracking
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>

        {/* Requirement Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.category}>
                {requirement.category || 'Requirement'}
              </Text>

              <Text style={styles.requirementId}>
                {requirement.publicId || requirement.id || 'Requirement'}
              </Text>
            </View>

            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>
                {isCancelled ? 'CANCELLED' : currentStatus}
              </Text>
            </View>
          </View>

          {requirement.location ? (
            <Text style={styles.location}>
              📍 {requirement.location}
            </Text>
          ) : null}
        </View>

        {/* Progress */}
        {!isCancelled ? (
          <View style={styles.progressCard}>
            <Text style={styles.progressTitle}>
              Current Progress
            </Text>

            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${((currentIndex + 1) / STATUS_STEPS.length) *
                      100}%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.progressText}>
              Step {currentIndex + 1} of {STATUS_STEPS.length}
            </Text>
          </View>
        ) : null}

        {/* Timeline */}
        <View style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>
            Deal Journey
          </Text>

          {isCancelled ? (
            <View style={styles.cancelledBox}>
              <Text style={styles.cancelledIcon}>✕</Text>

              <View style={styles.cancelledContent}>
                <Text style={styles.cancelledTitle}>
                  Requirement Cancelled
                </Text>

                <Text style={styles.cancelledText}>
                  এই requirement বর্তমানে cancelled করা হয়েছে।
                </Text>
              </View>
            </View>
          ) : (
            STATUS_STEPS.map((step, index) => {
              const isCompleted = index < currentIndex;
              const isCurrent = index === currentIndex;
              const isUpcoming = index > currentIndex;

              return (
                <View key={step.key} style={styles.timelineRow}>
                  {/* Timeline Line */}
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.circle,
                        isCompleted && styles.completedCircle,
                        isCurrent && styles.currentCircle,
                        isUpcoming && styles.upcomingCircle,
                      ]}>
                      <Text
                        style={[
                          styles.circleText,
                          isUpcoming && styles.upcomingCircleText,
                        ]}>
                        {isCompleted ? '✓' : index + 1}
                      </Text>
                    </View>

                    {index !== STATUS_STEPS.length - 1 ? (
                      <View
                        style={[
                          styles.line,
                          index < currentIndex
                            ? styles.completedLine
                            : styles.upcomingLine,
                        ]}
                      />
                    ) : null}
                  </View>

                  {/* Content */}
                  <View style={styles.stepContent}>
                    <View style={styles.stepHeader}>
                      <Text
                        style={[
                          styles.stepTitle,
                          isUpcoming && styles.upcomingTitle,
                        ]}>
                        {step.title}
                      </Text>

                      {isCurrent ? (
                        <View style={styles.currentBadge}>
                          <Text style={styles.currentBadgeText}>
                            CURRENT
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <Text
                      style={[
                        styles.stepDescription,
                        isUpcoming && styles.upcomingDescription,
                      ]}>
                      {step.description}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Commission Note */}
        <View style={styles.noteCard}>
          <Text style={styles.noteIcon}>ℹ️</Text>

          <View style={styles.noteContent}>
            <Text style={styles.noteTitle}>
              Commission / Brokerage
            </Text>

            <Text style={styles.noteText}>
              Commission বা brokerage amount এই app-এ display করা
              হবে না। Customer এবং provider-এর মধ্যে সরাসরি আলোচনা
              করে commission নির্ধারণ করা হবে।
            </Text>
          </View>
        </View>

        {/* Help */}
        <TouchableOpacity style={styles.helpButton}>
          <Text style={styles.helpIcon}>☎</Text>

          <View>
            <Text style={styles.helpTitle}>
              Need Help?
            </Text>

            <Text style={styles.helpText}>
              আমাদের সাথে যোগাযোগ করুন
            </Text>
          </View>
        </TouchableOpacity>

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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    backgroundColor: theme.colors.white,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EAF6EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  backText: {
    fontSize: 32,
    color: theme.colors.primary,
    marginTop: -4,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: theme.colors.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.gray,
    marginTop: 2,
  },

  content: {
    padding: 16,
    paddingBottom: 30,
  },

  summaryCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },

  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  category: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },

  requirementId: {
    fontSize: 12,
    color: theme.colors.gray,
    marginTop: 4,
  },

  statusBadge: {
    backgroundColor: '#EAF6EF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusBadgeText: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },

  location: {
    marginTop: 14,
    color: theme.colors.gray,
    fontSize: 13,
  },

  progressCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },

  progressTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 12,
  },

  progressBarBackground: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressBar: {
    height: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
  },

  progressText: {
    marginTop: 8,
    fontSize: 12,
    color: theme.colors.gray,
    textAlign: 'right',
  },

  timelineCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },

  timelineTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 20,
  },

  timelineRow: {
    flexDirection: 'row',
    minHeight: 82,
  },

  timelineLeft: {
    width: 42,
    alignItems: 'center',
  },

  circle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: theme.colors.white,
    zIndex: 2,
  },

  completedCircle: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },

  currentCircle: {
    backgroundColor: '#EAF6EF',
    borderColor: theme.colors.primary,
  },

  upcomingCircle: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },

  circleText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: '700',
  },

  upcomingCircleText: {
    color: '#9CA3AF',
  },

  line: {
    width: 2,
    flex: 1,
    marginVertical: -1,
  },

  completedLine: {
    backgroundColor: theme.colors.primary,
  },

  upcomingLine: {
    backgroundColor: '#E5E7EB',
  },

  stepContent: {
    flex: 1,
    paddingLeft: 8,
    paddingBottom: 20,
  },

  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },

  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },

  upcomingTitle: {
    color: '#9CA3AF',
  },

  stepDescription: {
    fontSize: 12,
    color: theme.colors.gray,
    lineHeight: 18,
    marginTop: 5,
  },

  upcomingDescription: {
    color: '#B0B4BA',
  },

  currentBadge: {
    marginLeft: 8,
    backgroundColor: '#FFF7E6',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },

  currentBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#B7791F',
  },

  cancelledBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    padding: 14,
    borderRadius: 12,
  },

  cancelledIcon: {
    fontSize: 20,
    color: '#DC2626',
    marginRight: 12,
  },

  cancelledContent: {
    flex: 1,
  },

  cancelledTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },

  cancelledText: {
    fontSize: 12,
    color: '#7F1D1D',
    marginTop: 4,
  },

  noteCard: {
    flexDirection: 'row',
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },

  noteIcon: {
    fontSize: 18,
    marginRight: 10,
  },

  noteContent: {
    flex: 1,
  },

  noteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 4,
  },

  noteText: {
    fontSize: 11,
    color: '#4B5563',
    lineHeight: 17,
  },

  helpButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },

  helpIcon: {
    color: theme.colors.white,
    fontSize: 20,
    marginRight: 12,
  },

  helpTitle: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: '700',
  },

  helpText: {
    color: '#E8F7EE',
    fontSize: 11,
    marginTop: 3,
  },
});

export default DealStatusScreen;
