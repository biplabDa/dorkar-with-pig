import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View} from 'react-native';
import {formatPigDate} from './pigConstants';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function PigInvestmentFormModal({visible, partners = [], investment, onClose, onSave}) {
  const {width, height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = width < 360;
  const [partnerName, setPartnerName] = useState('');
  const [amount, setAmount] = useState('');
  const [contributionDate, setContributionDate] = useState(today());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (visible) {
      setPartnerName(investment?.partnerName || '');
      setAmount(investment ? String(investment.amount) : '');
      setContributionDate(investment?.contributionDate || today());
      setNotes(investment?.notes || '');
      setCalendarOpen(false);
      const d = new Date(`${investment?.contributionDate || today()}T12:00:00`);
      setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  }, [visible]);

  const chooseDate = day => {
    const selected = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    setContributionDate(`${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}-${String(selected.getDate()).padStart(2, '0')}`);
    setCalendarOpen(false);
  };
  const calendarCells = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const blanks = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    return [...Array(blanks).fill(null), ...Array.from({length: days}, (_, i) => i + 1)];
  };

  const submit = async () => {
    const parsed = Number(amount.replace(/,/g, '').trim());
    const date = new Date(`${contributionDate}T00:00:00Z`);
    if (!partnerName.trim()) return Alert.alert('Partner required', 'Enter the partner who made this contribution.');
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 999999999 || Math.round(parsed * 100) !== parsed * 100) return Alert.alert('Check contribution', 'Enter an amount greater than zero, with up to two decimal places.');
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== contributionDate) return Alert.alert('Check contribution', 'Enter the contribution date as YYYY-MM-DD.');
    setSaving(true);
    try { await onSave({partnerName: partnerName.trim(), amount: parsed, contributionDate, notes: notes.trim()}); }
    catch { /* The dashboard shows the request error and keeps this sheet open. */ }
    finally { setSaving(false); }
  };

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onClose()}>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.backdrop, {justifyContent: width > 560 ? 'center' : 'flex-end'}]}><View style={[styles.sheet, {width: Math.min(width, 560), maxHeight: Math.min(height * 0.92, 760), alignSelf: 'center', paddingHorizontal: compact ? 16 : 20, paddingBottom: Math.max(24, insets.bottom + 12)}]}>
        <View style={styles.heading}><View><Text style={styles.eyebrow}>PARTNER CAPITAL</Text><Text style={styles.title}>{investment ? 'Edit contribution' : 'Add contribution'}</Text></View><TouchableOpacity onPress={() => onClose()}><Text style={styles.close}>×</Text></TouchableOpacity></View>
        <Text style={styles.helper}>Record who invested, how much, and when.</Text>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.formContent}>
          <Text style={styles.label}>Partner name *</Text><TextInput value={partnerName} onChangeText={setPartnerName} placeholder="Enter partner name" maxLength={120} style={styles.input}/>
          {partners.length ? <View style={styles.suggestions}>{partners.map(name => <TouchableOpacity key={name} onPress={() => setPartnerName(name)} style={[styles.suggestion, partnerName === name && styles.suggestionSelected]}><Text style={[styles.suggestionText, partnerName === name && styles.suggestionTextSelected]}>{name}</Text></TouchableOpacity>)}</View> : null}
          <Text style={styles.label}>Investment amount (₹) *</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" style={styles.input}/>
          <Text style={styles.label}>Contribution date *</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Contribution date: ${formatPigDate(contributionDate)}`} accessibilityState={{expanded: calendarOpen}} onPress={() => setCalendarOpen(open => !open)} style={styles.dateButton}>
            <Text style={styles.dateText}>{formatPigDate(contributionDate)}</Text><Text style={styles.calendarIcon}>▦</Text>
          </TouchableOpacity>
          {calendarOpen ? <View style={styles.calendar}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() - 1, 1))} style={styles.monthArrow}><Text style={styles.monthArrowText}>‹</Text></TouchableOpacity>
              <Text style={styles.calendarMonth}>{calendarMonth.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'})}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() + 1, 1))} style={styles.monthArrow}><Text style={styles.monthArrowText}>›</Text></TouchableOpacity>
            </View>
            <View style={styles.calendarGrid}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => <Text key={`weekday-${i}`} style={styles.weekday}>{day}</Text>)}
              {calendarCells().map((day, i) => {
                const dateValue = day ? `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
                const selected = dateValue === contributionDate;
                return day ? <TouchableOpacity key={`day-${day}`} accessibilityRole="button" accessibilityLabel={`Select ${day}`} accessibilityState={{selected}} onPress={() => chooseDate(day)} style={[styles.dayCell, selected && styles.selectedDay]}><Text style={[styles.dayText, selected && styles.selectedDayText]}>{day}</Text></TouchableOpacity> : <View key={`blank-${i}`} style={styles.dayCell}/>;
              })}
            </View>
          </View> : null}
          <Text style={styles.label}>Note</Text><TextInput value={notes} onChangeText={setNotes} placeholder="Optional details" maxLength={1000} multiline style={[styles.input, styles.notes]}/>
          <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={submit} style={[styles.save, {minHeight: compact ? 50 : 56}]}>{saving ? <ActivityIndicator color="#fff"/> : <Text style={[styles.saveText, {fontSize: compact ? 14 : 15}]}>{investment ? 'Save changes' : 'Save contribution'}</Text>}</TouchableOpacity>
        </ScrollView>
      </View></View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  backdrop: {flex: 1, backgroundColor: 'rgba(15,23,42,.48)'},
  sheet: {backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingTop: 18, paddingBottom: 24, maxWidth: '100%'},
  heading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  eyebrow: {fontSize: 9, letterSpacing: 1.2, color: '#67916B', fontWeight: '900'},
  title: {fontSize: 22, color: '#493E36', fontWeight: '900', marginTop: 3},
  close: {fontSize: 30, color: '#778078', paddingHorizontal: 8},
  helper: {fontSize: 12, color: '#8A8179', marginTop: 7},
  formContent: {paddingBottom: 8},
  label: {fontSize: 12, color: '#5E4D43', fontWeight: '800', marginTop: 15, marginBottom: 8},
  input: {minHeight: 47, borderWidth: 1, borderColor: '#E9D9D0', borderRadius: 13, paddingHorizontal: 13, color: '#493E36', backgroundColor: '#FFFEFD'},
  dateButton: {minHeight: 47, borderWidth: 1, borderColor: '#E9D9D0', borderRadius: 13, paddingHorizontal: 13, backgroundColor: '#FFFEFD', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  dateText: {fontSize: 14, fontWeight: '700', color: '#493E36'}, calendarIcon: {fontSize: 17, color: '#4E8E5B'},
  calendar: {marginTop: 8, padding: 12, borderRadius: 15, backgroundColor: '#F8FAF6', borderWidth: 1, borderColor: '#E4EFE0'},
  calendarHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9},
  monthArrow: {width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5F2DF'},
  monthArrowText: {fontSize: 23, lineHeight: 26, color: '#355442'}, calendarMonth: {fontSize: 13, color: '#493E36', fontWeight: '900'},
  calendarGrid: {flexDirection: 'row', flexWrap: 'wrap'}, weekday: {width: '14.285%', textAlign: 'center', color: '#9A857A', fontSize: 10, fontWeight: '800', paddingVertical: 6},
  dayCell: {width: '14.285%', height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10}, dayText: {fontSize: 12, color: '#493E36', fontWeight: '700'}, selectedDay: {backgroundColor: '#4E8E5B'}, selectedDayText: {color: '#FFFFFF'},
  suggestions: {flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8}, suggestion: {paddingVertical: 7, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#F3F5F1'}, suggestionSelected: {backgroundColor: '#E3EFDF'}, suggestionText: {fontSize: 11, color: '#736C65', fontWeight: '700'}, suggestionTextSelected: {color: '#367447'},
  notes: {height: 80, textAlignVertical: 'top', paddingTop: 12},
  save: {width: '100%', alignSelf: 'stretch', borderRadius: 15, backgroundColor: '#4E8E5B', alignItems: 'center', justifyContent: 'center', marginTop: 21, paddingHorizontal: 14},
  saveText: {color: '#fff', fontWeight: '900', textAlign: 'center'},
});
