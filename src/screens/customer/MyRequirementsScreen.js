import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';
import theme from '../../constants/theme';
import {apiRequest} from '../../services/api';

const MyRequirementsScreen = ({navigation}) => {
  const [requirements, setRequirements] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('ALL');

  const loadRequirements = useCallback(async () => {
    try {
      const result = await apiRequest('/requirements');
      setRequirements(result.items || []);
    } catch (error) {
      Alert.alert('Unable to Load Requirements', error.message);
    }
  }, []);

  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadRequirements);
    return unsubscribe;
  }, [navigation, loadRequirements]);

  const statusLabel = status => ({
    NEW: 'New', CONTACTED: 'Contacted', VERIFIED: 'Verified', SEARCHING: 'Provider searching',
    FOUND: 'Provider found', CONNECTED: 'Connected', DISCUSSION: 'Discussion',
    CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled',
  }[status] || status);

  const filters = [
    {id: 'ALL', label: 'All'},
    {id: 'NEW', label: 'New'},
    {id: 'SEARCHING', label: 'Searching'},
    {id: 'CONNECTED', label: 'Connected'},
    {id: 'COMPLETED', label: 'Completed'},
  ];

  const filteredRequirements =
    selectedFilter === 'ALL'
      ? requirements
      : requirements.filter(
          item => item.status === selectedFilter,
        );

  const getStatusStyle = status => {
    switch (status) {
      case 'NEW':
        return {
          backgroundColor: '#EAF7EF',
          color: '#16834B',
        };

      case 'SEARCHING':
        return {
          backgroundColor: '#FFF5DD',
          color: '#A16A00',
        };

      case 'CONNECTED':
        return {
          backgroundColor: '#E8F1FF',
          color: '#2563EB',
        };

      case 'COMPLETED':
        return {
          backgroundColor: '#E5F7F0',
          color: '#087F5B',
        };

      default:
        return {
          backgroundColor: '#F3F4F6',
          color: '#6B7280',
        };
    }
  };

  return (
    <SafeAreaView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        {/* <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>

          <Text style={styles.backIcon}>‹</Text>

        </TouchableOpacity> */}

        <Text style={styles.headerTitle}>
          My Requirements
        </Text>

        {/* <TouchableOpacity
          style={styles.addSmallButton}
          onPress={() =>
            navigation.navigate('RequirementForm')
          }>

          <Text style={styles.addSmallText}>+</Text>

        </TouchableOpacity> */}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>

        {/* Summary */}
        <View style={styles.summaryCard}>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>
              {requirements.length}
            </Text>

            <Text style={styles.summaryLabel}>
              Total
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>
              {
                requirements.filter(
                  item => item.status !== 'COMPLETED',
                ).length
              }
            </Text>

            <Text style={styles.summaryLabel}>
              Active
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>
              {
                requirements.filter(
                  item => item.status === 'COMPLETED',
                ).length
              }
            </Text>

            <Text style={styles.summaryLabel}>
              Completed
            </Text>
          </View>

        </View>

        {/* Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}>

          {filters.map(filter => (
            <TouchableOpacity
              key={filter.id}
              style={[
                styles.filterButton,
                selectedFilter === filter.id &&
                  styles.activeFilter,
              ]}
              onPress={() =>
                setSelectedFilter(filter.id)
              }>

              <Text
                style={[
                  styles.filterText,
                  selectedFilter === filter.id &&
                    styles.activeFilterText,
                ]}>

                {filter.label}

              </Text>

            </TouchableOpacity>
          ))}

        </ScrollView>

        {/* Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Your Requirements
          </Text>

          <Text style={styles.countText}>
            {filteredRequirements.length} found
          </Text>
        </View>

        {/* Requirement Cards */}
        {filteredRequirements.map(item => {
          const statusStyle = getStatusStyle(item.status);

          return (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate(
                  'RequirementDetails',
                  {
                    requirement: item,
                  },
                )
              }>

              {/* Card Top */}
              <View style={styles.cardTop}>

                <View style={styles.categoryRow}>

                  <View style={styles.categoryIcon}>
                    <Text style={styles.categoryEmoji}>
                      {item.category === 'ধান'
                        ? '🌾'
                        : item.category === 'রাজমিস্ত্রি'
                        ? '🧱'
                        : item.category === 'জমি কেনা'
                        ? '🏞️'
                        : '🎨'}
                    </Text>
                  </View>

                  <View>
                    <Text style={styles.category}>
                      {item.category}
                    </Text>

                    <Text style={styles.requestId}>
                    {item.publicId || item.id}
                    </Text>
                  </View>

                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        statusStyle.backgroundColor,
                    },
                  ]}>

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: statusStyle.color,
                      },
                    ]}>

                    {statusLabel(item.status)}

                  </Text>

                </View>

              </View>

              {/* Requirement */}
              <Text style={styles.requirement}>
                {item.requirement}
              </Text>

              {/* Location */}
              <View style={styles.infoRow}>
                <Text style={styles.infoIcon}>📍</Text>

                <Text style={styles.infoText}>
                  {item.location}
                </Text>
              </View>

              {/* Date */}
              <View style={styles.infoRow}>
                <Text style={styles.infoIcon}>📅</Text>

                <Text style={styles.infoText}>
                  {item.date}
                </Text>
              </View>

              {/* Bottom */}
              <View style={styles.cardBottom}>

                <Text style={styles.viewDetails}>
                  View Details
                </Text>

                <Text style={styles.arrow}>
                  →
                </Text>

              </View>

            </TouchableOpacity>
          );
        })}

        {/* Empty State */}
        {filteredRequirements.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📋</Text>

            <Text style={styles.emptyTitle}>
              No Requirements
            </Text>

            <Text style={styles.emptyText}>
              এই category-তে কোনো requirement নেই।
            </Text>

            <TouchableOpacity
              style={styles.newRequirementButton}
              onPress={() =>
                navigation.navigate('RequirementForm')
              }>

              <Text style={styles.newRequirementText}>
                + নতুন Requirement
              </Text>

            </TouchableOpacity>
          </View>
        )}

      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate('Home')}>

          <Text style={styles.navIcon}>🏠</Text>
          <Text style={styles.navText}>Home</Text>

        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}>

          <Text style={styles.navIcon}>📋</Text>
          <Text style={styles.activeNavText}>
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
          <Text style={styles.navText}>Alerts</Text>

        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Profile')}>

          <Text style={styles.navIcon}>👤</Text>
          <Text style={styles.navText}>Profile</Text>

        </TouchableOpacity>

      </View>

    </SafeAreaView>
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

  addSmallButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addSmallText: {
    fontSize: 25,
    color: theme.colors.white,
    lineHeight: 27,
  },

  content: {
    padding: 16,
    paddingBottom: 100,
  },

  summaryCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEE9',
  },

  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },

  summaryNumber: {
    fontSize: 21,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },

  summaryLabel: {
    fontSize: 11,
    color: theme.colors.gray,
    marginTop: 3,
  },

  divider: {
    width: 1,
    height: 35,
    backgroundColor: '#E5E7EB',
  },

  filterContainer: {
    marginTop: 18,
    marginBottom: 18,
  },

  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: theme.colors.white,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  activeFilter: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },

  filterText: {
    fontSize: 12,
    color: theme.colors.gray,
    fontWeight: '600',
  },

  activeFilterText: {
    color: theme.colors.white,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  countText: {
    fontSize: 11,
    color: theme.colors.gray,
  },

  card: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  categoryIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: '#EEF8F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  categoryEmoji: {
    fontSize: 24,
  },

  category: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.colors.text,
  },

  requestId: {
    fontSize: 10,
    color: theme.colors.gray,
    marginTop: 3,
  },

  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },

  requirement: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '600',
    marginTop: 15,
    marginBottom: 10,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },

  infoIcon: {
    fontSize: 13,
    width: 23,
  },

  infoText: {
    fontSize: 12,
    color: theme.colors.gray,
  },

  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    marginTop: 13,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  viewDetails: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },

  arrow: {
    color: theme.colors.primary,
    fontSize: 18,
  },

  emptyContainer: {
    alignItems: 'center',
    paddingTop: 50,
  },

  emptyIcon: {
    fontSize: 45,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 12,
  },

  emptyText: {
    color: theme.colors.gray,
    fontSize: 13,
    marginTop: 5,
  },

  newRequirementButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 18,
  },

  newRequirementText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },

  bottomNav: {
    position: 'absolute',
    bottom: 27,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: theme.colors.white,
    flexDirection: 'row',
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

  activeNavText: {
    fontSize: 10,
    color: theme.colors.primary,
    fontWeight: 'bold',
    marginTop: 3,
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
  },
});

export default MyRequirementsScreen;
