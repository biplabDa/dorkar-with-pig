import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {apiRequest, clearSession} from '../../services/api';

const AdminDashboardScreen = ({ navigation }) => {
  const [stats, setStats] = useState([]);
  const [requests, setRequests] = useState([]);

  const loadDashboard = useCallback(async () => {
    try {
      const [summary, requirements] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/requirements'),
      ]);
      setStats([
        {id: 1, icon: '📋', title: 'New Requests', value: String(summary.new_requirements), subtitle: 'Open'},
        {id: 2, icon: '👥', title: 'Customers', value: String(summary.customer_count), subtitle: 'Total'},
        {id: 3, icon: '🗂️', title: 'All Requests', value: String(summary.total_requirements), subtitle: 'Total'},
      ]);
      setRequests((requirements.items || []).map(item => ({
        ...item,
        customer: item.name,
        time: new Date(item.createdAt).toLocaleString(),
        status: item.status,
        icon: '📋',
      })));
    } catch (error) {
      Alert.alert('Unable to Load Admin Data', error.message);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadDashboard);
    return unsubscribe;
  }, [navigation, loadDashboard]);

  const handleViewRequest = request => {
    navigation?.navigate('RequirementDetails', {requirement: request, isAdmin: true});
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await clearSession();
            navigation.reset({index: 0, routes: [{name: 'Login'}]});
          } catch (error) {
            Alert.alert('Unable to Logout', error.message);
          }
        },
      },
    ]);
  };

  const updateStatus = request => {
    Alert.alert('Update Requirement', 'Choose a new status.', [
      {text: 'Cancel', style: 'cancel'},
      ...['SEARCHING', 'COMPLETED'].map(status => ({
        text: status,
        onPress: async () => {
          try {
            await apiRequest(`/requirements/${request.id}/status`, {method: 'PATCH', body: {status}});
            await loadDashboard();
          } catch (error) {
            Alert.alert('Unable to Update Status', error.message);
          }
        },
      })),
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />

      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation?.openDrawer?.()}
          >
            <Text style={styles.headerIcon}>☰</Text>
          </TouchableOpacity>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Dorkar</Text>
            <Text style={styles.headerSubtitle}>Admin Panel</Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Open pig farm expenses"
              style={styles.pigButton}
              onPress={() => navigation.navigate('PigFarm')}>
              <Text style={styles.pigButtonText}>🐖</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.iconButton}>
              <Text style={styles.headerIcon}>🔔</Text>

              <View style={styles.notificationBadge}>
                <Text style={styles.notificationText}>{requests.length}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleLogout}
              style={styles.logoutButton}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >

          {/* Welcome */}
          <View style={styles.welcomeContainer}>
            <Text style={styles.welcomeTitle}>
              Good Afternoon, Admin 👋
            </Text>

            <Text style={styles.welcomeSubtitle}>
              Manage your business from here
            </Text>
          </View>

          {/* Statistics */}
          <View style={styles.statsGrid}>
            {stats.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.statCard}
                activeOpacity={0.8}
              >
                <View style={styles.statTop}>
                  <Text style={styles.statIcon}>
                    {item.icon}
                  </Text>

                  <Text style={styles.statSubtitle}>
                    {item.subtitle}
                  </Text>
                </View>

                <Text style={styles.statValue}>
                  {item.value}
                </Text>

                <Text style={styles.statTitle}>
                  {item.title}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* New Requirements Header */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                New Requirements
              </Text>

              <Text style={styles.sectionSubtitle}>
                Latest customer requests
              </Text>
            </View>

            <TouchableOpacity onPress={loadDashboard}>
              <Text style={styles.viewAll}>
                Refresh
              </Text>
            </TouchableOpacity>
          </View>

          {/* Request List */}
          {requests.map(request => (
            <View
              key={request.id}
              style={styles.requestCard}
            >
              <View style={styles.requestIconContainer}>
                <Text style={styles.requestIcon}>
                  {request.icon}
                </Text>
              </View>

              <View style={styles.requestContent}>

                <View style={styles.requestTitleRow}>
                  <Text style={styles.requestCategory}>
                    {request.category}
                  </Text>

                  <View
                    style={[
                      styles.statusBadge,
                      request.status === 'NEW'
                        ? styles.newStatus
                        : styles.contactedStatus,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        request.status === 'NEW'
                          ? styles.newStatusText
                          : styles.contactedStatusText,
                      ]}
                    >
                      {request.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.customerName}>
                  👤 {request.customer}
                </Text>

                <Text style={styles.location}>
                  📍 {request.location}
                </Text>

                <View style={styles.requestBottom}>
                  <Text style={styles.time}>
                    {request.publicId || request.time}
                  </Text>

                  <TouchableOpacity
                    style={styles.viewButton}
                    onPress={() =>
                      handleViewRequest(request)
                    }
                  >
                    <Text style={styles.viewButtonText}>
                      VIEW
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.viewButton}
                    onPress={() => updateStatus(request)}>
                    <Text style={styles.viewButtonText}>STATUS</Text>
                  </TouchableOpacity>
                </View>

              </View>
            </View>
          ))}

          {/* Quick Actions */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Quick Actions
              </Text>

              <Text style={styles.sectionSubtitle}>
                Manage your marketplace
              </Text>
            </View>
          </View>

          <View style={styles.actionsGrid}>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation?.navigate('AddProvider')
              }
            >
              <Text style={styles.actionIcon}>➕</Text>

              <Text style={styles.actionTitle}>
                Add Provider
              </Text>

              <Text style={styles.actionSubtitle}>
                Add new service provider
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation?.navigate('AdminCategories')
              }
            >
              <Text style={styles.actionIcon}>📂</Text>

              <Text style={styles.actionTitle}>
                Categories
              </Text>

              <Text style={styles.actionSubtitle}>
                Manage categories
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation?.navigate('AdminReports')
              }
            >
              <Text style={styles.actionIcon}>📊</Text>

              <Text style={styles.actionTitle}>
                Reports
              </Text>

              <Text style={styles.actionSubtitle}>
                View business reports
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation?.navigate('AdminSettings')
              }
            >
              <Text style={styles.actionIcon}>⚙️</Text>

              <Text style={styles.actionTitle}>
                Settings
              </Text>

              <Text style={styles.actionSubtitle}>
                Admin settings
              </Text>
            </TouchableOpacity>

          </View>

        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNavigation}>

          <TouchableOpacity
            style={styles.bottomItem}
            onPress={() =>
              navigation?.navigate('AdminDashboard')
            }
          >
            <Text style={styles.bottomIcon}>🏠</Text>
            <Text style={styles.bottomActiveText}>
              Home
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bottomItem}
            // This dashboard already renders the complete admin requirements
            // list. Refresh it here instead of navigating to an unregistered
            // route named AdminRequests.
            onPress={loadDashboard}
          >
            <Text style={styles.bottomIcon}>📋</Text>
            <Text style={styles.bottomText}>
              Requests
            </Text>
          </TouchableOpacity>

          {/* <TouchableOpacity
            style={styles.bottomItem}
            onPress={() =>
              navigation?.navigate('AdminCustomers')
            }
          >
            <Text style={styles.bottomIcon}>👥</Text>
            <Text style={styles.bottomText}>
              Customers
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bottomItem}
            onPress={() =>
              navigation?.navigate('AdminSettings')
            }
          >
            <Text style={styles.bottomIcon}>⚙️</Text>
            <Text style={styles.bottomText}>
              Settings
            </Text>
          </TouchableOpacity> */}

        </View>

      </View>
    </SafeAreaView>
  );
};

export default AdminDashboardScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F6F8FA',
  },

  container: {
    flex: 1,
  },

  header: {
    height: 100,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  headerButton: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerIcon: {
    fontSize: 21,
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 8,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 1,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  pigButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF4E6',
    justifyContent: 'center',
    alignItems: 'center',
  },

  pigButtonText: {fontSize: 21},

  iconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },

  notificationBadge: {
    position: 'absolute',
    right: 2,
    top: 1,
    minWidth: 17,
    height: 17,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },

  notificationText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },

  logoutButton: {
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoutText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '700',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },

  welcomeContainer: {
    marginBottom: 20,
  },

  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },

  welcomeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 5,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  statCard: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  statIcon: {
    fontSize: 25,
  },

  statSubtitle: {
    fontSize: 11,
    color: '#9CA3AF',
  },

  statValue: {
    fontSize: 27,
    fontWeight: '800',
    color: '#111827',
    marginTop: 12,
  },

  statTitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 3,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },

  sectionSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 3,
  },

  viewAll: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '700',
  },

  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  requestIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
  },

  requestIcon: {
    fontSize: 23,
  },

  requestContent: {
    flex: 1,
    marginLeft: 12,
  },

  requestTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  requestCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
  },

  newStatus: {
    backgroundColor: '#FFF7ED',
  },

  contactedStatus: {
    backgroundColor: '#EFF6FF',
  },

  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },

  newStatusText: {
    color: '#EA580C',
  },

  contactedStatusText: {
    color: '#2563EB',
  },

  customerName: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 7,
  },

  location: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3,
  },

  requestBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },

  time: {
    fontSize: 11,
    color: '#9CA3AF',
  },

  viewButton: {
    backgroundColor: '#15803D',
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 8,
  },

  viewButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },

  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  actionCard: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  actionIcon: {
    fontSize: 24,
  },

  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginTop: 10,
  },

  actionSubtitle: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
    lineHeight: 15,
  },

  bottomNavigation: {
    height: 100,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  bottomItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },

  bottomIcon: {
    fontSize: 20,
    marginBottom: 4,
  },

  bottomText: {
    fontSize: 10,
    color: '#6B7280',
  },

  bottomActiveText: {
    fontSize: 10,
    color: '#15803D',
    fontWeight: '700',
  },
});
