import React from 'react';
import {ActivityIndicator, Modal, StyleSheet, Text, View} from 'react-native';

import theme from '../constants/theme';

const ApiLoadingOverlay = ({visible}) => (
  <Modal
    animationType="fade"
    transparent
    visible={visible}
    statusBarTranslucent
    onRequestClose={() => {}}>
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.label}>Please wait…</Text>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    minWidth: 150,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 16,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    elevation: 8,
  },
  label: {
    marginTop: 12,
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ApiLoadingOverlay;
