import React, {useEffect, useState} from 'react';
import {Modal, StyleSheet, Text, TouchableOpacity, View} from 'react-native';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function PigMonthPickerModal({visible, value, onSelect, onClose}) {
  const [year, setYear] = useState(Number(value.slice(0, 4)) || new Date().getFullYear());
  const selectedMonth = Number(value.slice(5, 7)) - 1;

  useEffect(() => {
    if (visible) setYear(Number(value.slice(0, 4)) || new Date().getFullYear());
  }, [visible, value]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.headingRow}>
            <View>
              <Text style={styles.eyebrow}>EXPENSE REPORT</Text>
              <Text style={styles.title}>Choose a month</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close month picker" onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>×</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.yearRow}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous year" onPress={() => setYear(current => current - 1)} style={styles.yearArrow}>
              <Text style={styles.arrowText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.year}>{year}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next year" onPress={() => setYear(current => current + 1)} style={styles.yearArrow}>
              <Text style={styles.arrowText}>›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.monthGrid}>
            {MONTHS.map((month, index) => {
              const isSelected = year === Number(value.slice(0, 4)) && index === selectedMonth;
              return (
                <TouchableOpacity
                  key={month}
                  accessibilityRole="button"
                  accessibilityState={{selected: isSelected}}
                  onPress={() => onSelect(`${year}-${String(index + 1).padStart(2, '0')}`)}
                  style={[styles.monthButton, isSelected && styles.monthButtonSelected]}>
                  <Text style={[styles.monthText, isSelected && styles.monthTextSelected]}>{month.slice(0, 3)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(40, 43, 35, 0.5)'},
  card: {borderRadius: 24, backgroundColor: '#FFFEFD', padding: 20, shadowColor: '#392F2A', shadowOffset: {width: 0, height: 8}, shadowOpacity: 0.2, shadowRadius: 14, elevation: 8},
  headingRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  eyebrow: {fontSize: 9, letterSpacing: 1.2, fontWeight: '900', color: '#D86E59'},
  title: {fontSize: 20, fontWeight: '900', color: '#493E36', marginTop: 4},
  closeButton: {width: 34, height: 34, borderRadius: 12, backgroundColor: '#FFF0E9', alignItems: 'center', justifyContent: 'center'},
  closeText: {fontSize: 24, color: '#B85842', lineHeight: 26},
  yearRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 13, paddingHorizontal: 5},
  yearArrow: {width: 40, height: 40, borderRadius: 14, backgroundColor: '#E7EFD9', alignItems: 'center', justifyContent: 'center'},
  arrowText: {fontSize: 28, color: '#355442', lineHeight: 32},
  year: {fontSize: 21, fontWeight: '900', color: '#493E36'},
  monthGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  monthButton: {width: '31%', height: 48, marginBottom: 9, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF2E9', borderWidth: 1, borderColor: '#F8E5D9'},
  monthButtonSelected: {backgroundColor: '#E8765D', borderColor: '#E8765D'},
  monthText: {fontSize: 13, fontWeight: '800', color: '#735D51'},
  monthTextSelected: {color: '#FFFFFF'},
  cancelButton: {height: 43, alignItems: 'center', justifyContent: 'center', marginTop: 4},
  cancelText: {fontSize: 13, fontWeight: '800', color: '#8E7D72'},
});
