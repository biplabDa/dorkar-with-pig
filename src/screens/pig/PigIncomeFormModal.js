import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {formatPigDate} from './pigConstants';

const SOURCES = ['Pig sale', 'Manure', 'Breeding', 'Other'];
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function PigIncomeFormModal({visible, income, onClose, onSave}) {
  const [source, setSource] = useState(SOURCES[0]);
  const [amount, setAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState(today());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [buyer, setBuyer] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (visible) {
      setSource(income?.source || SOURCES[0]); setAmount(income ? String(income.amount) : ''); setIncomeDate(income?.incomeDate || today()); setBuyer(income?.buyer || ''); setNotes(income?.notes || ''); setCalendarOpen(false);
      const d = new Date(`${income?.incomeDate || today()}T12:00:00`);
      setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  }, [visible]);

  const chooseDate = day => {
    const selected = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    setIncomeDate(`${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}-${String(selected.getDate()).padStart(2, '0')}`);
    setCalendarOpen(false);
  };
  const calendarCells = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const blanks = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    return [...Array(blanks).fill(null), ...Array.from({length: days}, (_, index) => index + 1)];
  };

  const submit = async () => {
    const parsed = Number(amount.replace(/,/g, '').trim());
    const date = new Date(`${incomeDate}T00:00:00Z`);
    if (!Number.isFinite(parsed) || parsed <= 0 || Math.round(parsed * 100) !== parsed * 100) return Alert.alert('Check income details', 'Enter an income amount greater than zero.');
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== incomeDate) return Alert.alert('Check income details', 'Enter the date as YYYY-MM-DD.');
    setSaving(true);
    try { await onSave({source, amount: parsed, incomeDate, buyer: buyer.trim(), notes: notes.trim()}); }
    finally { setSaving(false); }
  };

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onClose()}>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.backdrop}><View style={styles.sheet}>
        <View style={styles.heading}><View><Text style={styles.eyebrow}>FARM CASHFLOW</Text><Text style={styles.title}>{income ? 'Edit income' : 'Record income'}</Text></View><TouchableOpacity onPress={() => onClose()}><Text style={styles.close}>×</Text></TouchableOpacity></View>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Income source</Text><View style={styles.chips}>{SOURCES.map(item => <TouchableOpacity key={item} onPress={() => setSource(item)} style={[styles.chip, item === source && styles.selected]}><Text style={[styles.chipText, item === source && styles.selectedText]}>{item}</Text></TouchableOpacity>)}</View>
          <Text style={styles.label}>Amount (₹)</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" style={styles.input}/>
          <Text style={styles.label}>Income date</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Income date: ${formatPigDate(incomeDate)}`} accessibilityState={{expanded: calendarOpen}} onPress={() => setCalendarOpen(open => !open)} style={styles.dateButton}>
            <Text style={styles.dateText}>{formatPigDate(incomeDate)}</Text><Text style={styles.calendarIcon}>▦</Text>
          </TouchableOpacity>
          {calendarOpen ? <View style={styles.calendar}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() - 1, 1))} style={styles.monthArrow}><Text style={styles.monthArrowText}>‹</Text></TouchableOpacity>
              <Text style={styles.calendarMonth}>{calendarMonth.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'})}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() + 1, 1))} style={styles.monthArrow}><Text style={styles.monthArrowText}>›</Text></TouchableOpacity>
            </View>
            <View style={styles.calendarGrid}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <Text key={`weekday-${index}`} style={styles.weekday}>{day}</Text>)}
              {calendarCells().map((day, index) => {
                const value = day ? `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
                const selected = value === incomeDate;
                return day ? <TouchableOpacity key={`date-${day}`} accessibilityRole="button" accessibilityLabel={`Select ${day}`} accessibilityState={{selected}} onPress={() => chooseDate(day)} style={[styles.dayCell, selected && styles.selectedDay]}><Text style={[styles.dayText, selected && styles.selectedDayText]}>{day}</Text></TouchableOpacity> : <View key={`blank-${index}`} style={styles.dayCell}/>;
              })}
            </View>
          </View> : null}
          <Text style={styles.label}>Buyer</Text><TextInput value={buyer} onChangeText={setBuyer} placeholder="Optional" maxLength={120} style={styles.input}/>
          <Text style={styles.label}>Notes</Text><TextInput value={notes} onChangeText={setNotes} placeholder="Optional details" maxLength={1000} multiline style={[styles.input, styles.notes]}/>
          <TouchableOpacity disabled={saving} onPress={submit} style={styles.save}>{saving ? <ActivityIndicator color="#fff"/> : <Text style={styles.saveText}>{income ? 'Save changes' : 'Save income'}</Text>}</TouchableOpacity>
        </ScrollView>
      </View></View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({fill: {flex: 1}, backdrop: {flex: 1, backgroundColor: 'rgba(15,23,42,.48)', justifyContent: 'flex-end'}, sheet: {maxHeight: '90%', backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, paddingBottom: 30}, heading: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8}, eyebrow: {fontSize: 9, letterSpacing: 1.2, color: '#67916B', fontWeight: '900'}, title: {fontSize: 22, color: '#493E36', fontWeight: '900', marginTop: 3}, close: {fontSize: 30, color: '#778078', paddingHorizontal: 8}, label: {fontSize: 12, color: '#5E4D43', fontWeight: '800', marginTop: 15, marginBottom: 8}, chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 7}, chip: {paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#F5F6F3'}, selected: {backgroundColor: '#E3EFDF'}, chipText: {fontSize: 11, color: '#736C65', fontWeight: '700'}, selectedText: {color: '#367447'}, input: {minHeight: 47, borderWidth: 1, borderColor: '#E9D9D0', borderRadius: 13, paddingHorizontal: 13, color: '#493E36', backgroundColor: '#FFFEFD'}, dateButton: {minHeight: 47, borderWidth: 1, borderColor: '#E9D9D0', borderRadius: 13, paddingHorizontal: 13, backgroundColor: '#FFFEFD', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, dateText: {fontSize: 14, fontWeight: '700', color: '#493E36'}, calendarIcon: {fontSize: 17, color: '#4E8E5B'}, calendar: {marginTop: 8, padding: 12, borderRadius: 15, backgroundColor: '#F8FAF6', borderWidth: 1, borderColor: '#E4EFE0'}, calendarHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9}, monthArrow: {width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5F2DF'}, monthArrowText: {fontSize: 23, lineHeight: 26, color: '#355442'}, calendarMonth: {fontSize: 13, color: '#493E36', fontWeight: '900'}, calendarGrid: {flexDirection: 'row', flexWrap: 'wrap'}, weekday: {width: '14.285%', textAlign: 'center', color: '#9A857A', fontSize: 10, fontWeight: '800', paddingVertical: 6}, dayCell: {width: '14.285%', height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10}, dayText: {fontSize: 12, color: '#493E36', fontWeight: '700'}, selectedDay: {backgroundColor: '#4E8E5B'}, selectedDayText: {color: '#FFFFFF'}, notes: {height: 80, textAlignVertical: 'top', paddingTop: 12}, save: {height: 50, borderRadius: 15, backgroundColor: '#4E8E5B', alignItems: 'center', justifyContent: 'center', marginTop: 21}, saveText: {color: '#fff', fontSize: 14, fontWeight: '900'}});
