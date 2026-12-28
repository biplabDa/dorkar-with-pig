import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';

import theme from '../../constants/theme';
import {apiRequest} from '../../services/api';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const FILTERS = ['All', 'Unread', 'Read'];

const getIcon = type => {
  switch (type) {
    case 'success':
      return '✓';
    case 'search':
      return '⌕';
    case 'provider':
      return '♙';
    case 'completed':
      return '✓';
    default:
      return '✦';
  }
};

const getIconColor = type => {
  switch (type) {
    case 'success':
      return '#16834B';
    case 'search':
      return '#D97706';
    case 'provider':
      return '#2563EB';
    case 'completed':
      return '#16834B';
    default:
      return '#7C3AED';
  }
};

const NotificationsScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');

  const loadNotifications = useCallback(async () => {
    try {
      const result = await apiRequest('/notifications');
      setNotifications(result.items || []);
    } catch (error) {
      Alert.alert('Unable to Load Notifications', error.message);
    }
  }, []);

  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadNotifications);
    return unsubscribe;
  }, [navigation, loadNotifications]);

  const unreadCount = notifications.filter(
    item => !item.read,
  ).length;

  const filteredNotifications = notifications.filter(item => {
    if (activeFilter === 'Unread') {
      return !item.read;
    }

    if (activeFilter === 'Read') {
      return item.read;
    }

    return true;
  });

  const markAllAsRead = async () => {
    try {
      await apiRequest('/notifications/read-all', {method: 'POST'});
      setNotifications(prev => prev.map(item => ({...item, read: true})));
    } catch (error) {
      Alert.alert('Unable to Update Notifications', error.message);
    }
  };

  const handleNotificationPress = async item => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === item.id
          ? {...notification, read: true}
          : notification,
      ),
    );

    try {
      await apiRequest(`/notifications/${item.id}/read`, {method: 'PATCH'});
      if (item.requirementId) {
        const result = await apiRequest(`/requirements/${item.requirementId}`);
        navigation.navigate('DealStatus', {requirement: result.item});
      }
    } catch (error) {
      Alert.alert('Unable to Open Notification', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="transparent"
        barStyle="dark-content"
        translucent
      />

      {/* Header */}
      <View style={[styles.header, {paddingTop: 16 + insets.top, paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right}]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>
            Stay updated with your requirements
          </Text>
        </View>

        <View style={styles.bellContainer}>
          <Text style={styles.bellIcon}>♧</Text>
          {unreadCount > 0 && <View style={styles.bellDot} />}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, {paddingBottom: 30 + insets.bottom, paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right}]}>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Text style={styles.summaryIconText}>🔔</Text>
          </View>

          <View style={styles.summaryTextContainer}>
            <Text style={styles.summaryTitle}>
              You have {unreadCount} unread
              {unreadCount === 1 ? ' notification' : ' notifications'}
            </Text>

            <Text style={styles.summarySubtitle}>
              Check the latest updates on your requests.
            </Text>
          </View>
        </View>

        {/* Filters */}
        <View style={styles.filterHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>

          <TouchableOpacity onPress={markAllAsRead}>
            <Text style={styles.markAllText}>Mark all as read</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterContainer}>
          {FILTERS.map(filter => {
            const selected = activeFilter === filter;

            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                style={[
                  styles.filterButton,
                  selected && styles.activeFilterButton,
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.activeFilterText,
                  ]}>
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Notification List */}
        {filteredNotifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔕</Text>
            <Text style={styles.emptyTitle}>
              No notifications found
            </Text>
            <Text style={styles.emptySubtitle}>
              You're all caught up!
            </Text>
          </View>
        ) : (
          filteredNotifications.map(item => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => handleNotificationPress(item)}
              style={[
                styles.notificationCard,
                !item.read && styles.unreadCard,
              ]}>

              <View
                style={[
                  styles.notificationIcon,
                  {
                    backgroundColor: `${getIconColor(item.type)}15`,
                  },
                ]}>
                <Text
                  style={[
                    styles.notificationIconText,
                    {color: getIconColor(item.type)},
                  ]}>
                  {getIcon(item.type)}
                </Text>
              </View>

              <View style={styles.notificationContent}>
                <View style={styles.notificationTitleRow}>
                  <Text style={styles.notificationTitle}>
                    {item.title}
                  </Text>

                  {!item.read && <View style={styles.unreadDot} />}
                </View>

                <Text style={styles.notificationMessage}>
                  {item.message}
                </Text>

                <View style={styles.notificationFooter}>
                  <Text style={styles.notificationTime}>
                    ◷ {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                  </Text>

                  {item.requirementId && (
                    <Text style={styles.requirementId}>
                      {item.requirementId}
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            You're all caught up with your notifications.
          </Text>
        </View>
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
    backgroundColor: theme.colors.white,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EAF6EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  backText: {
    fontSize: 30,
    color: theme.colors.primary,
    marginTop: -4,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
  },

  headerSubtitle: {
    fontSize: 11,
    color: theme.colors.gray,
    marginTop: 3,
  },

  bellContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bellIcon: {
    fontSize: 23,
    color: theme.colors.primary,
  },

  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },

  content: {
    padding: 16,
    paddingBottom: 30,
  },

  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF6EF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },

  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  summaryIconText: {
    fontSize: 21,
  },

  summaryTextContainer: {
    flex: 1,
  },

  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },

  summarySubtitle: {
    fontSize: 11,
    color: '#4B5563',
    marginTop: 4,
    lineHeight: 16,
  },

  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
  },

  markAllText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
  },

  filterContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#E9EEE9',
    padding: 4,
    borderRadius: 12,
  },

  filterButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 9,
  },

  activeFilterButton: {
    backgroundColor: theme.colors.primary,
  },

  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.gray,
  },

  activeFilterText: {
    color: theme.colors.white,
  },

  notificationCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  unreadCard: {
    backgroundColor: '#F5FBF7',
    borderColor: '#D8EEDF',
  },

  notificationIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  notificationIconText: {
    fontSize: 23,
    fontWeight: '700',
  },

  notificationContent: {
    flex: 1,
  },

  notificationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  notificationTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    marginLeft: 6,
  },

  notificationMessage: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
    marginTop: 5,
  },

  notificationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
  },

  notificationTime: {
    fontSize: 10,
    color: '#9CA3AF',
  },

  requirementId: {
    fontSize: 10,
    color: theme.colors.primary,
    fontWeight: '600',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
  },

  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.text,
  },

  emptySubtitle: {
    fontSize: 12,
    color: theme.colors.gray,
    marginTop: 6,
  },

  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  footerText: {
    fontSize: 11,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default NotificationsScreen;
