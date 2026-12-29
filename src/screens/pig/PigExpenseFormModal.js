import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {formatPigDate, PIG_PAYMENT_METHODS} from './pigConstants';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function PigExpenseFormModal({visible, expense, categories = [], onAddCategory, onClose, onSave}) {
  const scrollViewRef = useRef(null);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [vendor, setVendor] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categorySaving, setCategorySaving] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    if (!visible) return;
    setCategory(expense?.category || categories[0]?.name || '');
    setAmount(expense ? String(expense.amount) : '');
    setDate(expense?.expenseDate || today());
    setVendor(expense?.vendor || '');
    setPaymentMethod(expense?.paymentMethod || 'Cash');
    setNotes(expense?.notes || '');
    setCategoryPickerOpen(false);
    setAddingCategory(false);
    setNewCategoryName('');
    setCalendarOpen(false);
    const initialDate = new Date(`${expense?.expenseDate || today()}T12:00:00`);
    setCalendarMonth(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  }, [visible, expense]);

  useEffect(() => {
    if (visible && !expense && !category && categories.length) setCategory(categories[0].name);
  }, [visible, expense, category, categories]);

  const addCategory = async () => {
    const cleanedName = newCategoryName.trim().replace(/\s+/g, ' ');
    if (!cleanedName || cleanedName.length > 24) {
      Alert.alert('Category name required', 'Enter a category name with 1 to 24 characters.');
      return;
    }
    if (!onAddCategory) return;
    setCategorySaving(true);
    try {
      const created = await onAddCategory(cleanedName);
      setCategory(created.name);
      setNewCategoryName('');
      setAddingCategory(false);
      setCategoryPickerOpen(false);
    } catch (error) {
      Alert.alert('Unable to add category', error.message);
    } finally {
      setCategorySaving(false);
    }
  };

  const moveCalendar = offset => setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() + offset, 1));

  const chooseDate = day => {
    const selectedDate = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    setDate(`${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`);
    setCalendarOpen(false);
  };

  const calendarCells = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const blanks = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    return [...Array(blanks).fill(null), ...Array.from({length: count}, (_, index) => index + 1)];
  };

  const save = async () => {
    const parsedAmount = Number(amount.replace(/,/g, '').trim());
    if (!category) {
      onClose('Add an expense category before recording an expense.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 999999999) {
      onClose('Enter an expense amount greater than zero.');
      return;
    }
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
      onClose('Enter the date as YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        category,
        amount: parsedAmount,
        expenseDate: date,
        vendor: vendor.trim(),
        paymentMethod,
        notes: notes.trim(),
      });
    } catch {
      // The screen displays the request error and leaves the form open.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onClose()}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{expense ? 'Edit expense' : 'Add expense'}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => onClose()}>
              <Text style={styles.close}>×</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            ref={scrollViewRef}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.formContent}>
            <Text style={styles.label}>Category *</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Expense category: ${category}`}
              disabled={!categories.length}
              accessibilityState={{expanded: categoryPickerOpen}}
              onPress={() => {setCategoryPickerOpen(open => !open); setCalendarOpen(false);}}
              style={styles.selectBox}>
              <Text style={styles.selectValue}>{category || 'No categories available'}</Text>
              <Text style={styles.selectArrow}>{categoryPickerOpen ? '⌃' : '⌄'}</Text>
            </TouchableOpacity>
            {categoryPickerOpen ? (
              <ScrollView
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
                style={styles.dropdown}
                contentContainerStyle={styles.dropdownContent}>
                {categories.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{selected: category === item.name}}
                    onPress={() => {setCategory(item.name); setCategoryPickerOpen(false);}}
                    style={[styles.dropdownOption, category === item.name && styles.dropdownOptionSelected]}>
                    <Text style={[styles.dropdownText, category === item.name && styles.chipTextSelected]}>{item.name}</Text>
                    {category === item.name ? <Text style={styles.checkmark}>✓</Text> : null}
                  </TouchableOpacity>
                ))}
                {addingCategory ? (
                  <View style={styles.addCategoryForm}>
                    <TextInput
                      autoFocus
                      value={newCategoryName}
                      onChangeText={setNewCategoryName}
                      placeholder="New category name"
                      maxLength={24}
                      returnKeyType="done"
                      onSubmitEditing={addCategory}
                      style={styles.addCategoryInput}
                    />
                    <View style={styles.addCategoryActions}>
                      <TouchableOpacity onPress={() => {setAddingCategory(false); setNewCategoryName('');}} style={styles.cancelCategoryButton}>
                        <Text style={styles.cancelCategoryText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity disabled={categorySaving} onPress={addCategory} style={[styles.confirmCategoryButton, categorySaving && styles.confirmCategoryButtonDisabled]}>
                        {categorySaving ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.confirmCategoryText}>Add category</Text>}
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => setAddingCategory(true)} style={styles.addCategoryRow}>
                    <Text style={styles.addCategoryText}>＋ Add a new category</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            ) : null}

            <Text style={styles.label}>Amount (₹) *</Text>
            <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" style={styles.input} />

            <Text style={styles.label}>Date *</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Expense date: ${formatPigDate(date)}`}
              accessibilityState={{expanded: calendarOpen}}
              onPress={() => {setCalendarOpen(open => !open); setCategoryPickerOpen(false);}}
              style={styles.selectBox}>
              <Text style={styles.selectValue}>{formatPigDate(date)}</Text>
              <Text style={styles.calendarIcon}>▦</Text>
            </TouchableOpacity>
            {calendarOpen ? (
              <View style={styles.calendar}>
                <View style={styles.calendarHeader}>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => moveCalendar(-1)} style={styles.monthArrow}><Text style={styles.monthArrowText}>‹</Text></TouchableOpacity>
                  <Text style={styles.calendarMonth}>{calendarMonth.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'})}</Text>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next month" onPress={() => moveCalendar(1)} style={styles.monthArrow}><Text style={styles.monthArrowText}>›</Text></TouchableOpacity>
                </View>
                <View style={styles.calendarGrid}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <Text key={`weekday-${index}`} style={styles.weekday}>{day}</Text>)}
                  {calendarCells().map((day, index) => {
                    const selected = day && date === `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    return day ? (
                      <TouchableOpacity key={`date-${day}`} accessibilityRole="button" accessibilityLabel={`Select ${day}`} accessibilityState={{selected: Boolean(selected)}} onPress={() => chooseDate(day)} style={[styles.dayCell, selected && styles.selectedDay]}>
                        <Text style={[styles.dayText, selected && styles.selectedDayText]}>{day}</Text>
                      </TouchableOpacity>
                    ) : <View key={`blank-${index}`} style={styles.dayCell} />;
                  })}
                </View>
              </View>
            ) : null}

            <Text style={styles.label}>Paid to / vendor</Text>
            <TextInput value={vendor} onChangeText={setVendor} placeholder="Optional" style={styles.input} maxLength={120} />

            <Text style={styles.label}>Payment method</Text>
            <View style={styles.chips}>
              {PIG_PAYMENT_METHODS.map(item => (
                <TouchableOpacity key={item} onPress={() => setPaymentMethod(item)} style={[styles.chip, paymentMethod === item && styles.chipSelected]}>
                  <Text style={[styles.chipText, paymentMethod === item && styles.chipTextSelected]}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              onFocus={() => setTimeout(() => scrollViewRef.current?.scrollToEnd({animated: true}), 250)}
              placeholder="What was this expense for?"
              style={[styles.input, styles.notes]}
              multiline
              maxLength={1000} />

            <TouchableOpacity disabled={saving} onPress={save} style={[styles.saveButton, saving && styles.disabled]}>
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>{expense ? 'Save changes' : 'Add expense'}</Text>}
            </TouchableOpacity>
            <TouchableOpacity disabled={saving} onPress={() => onClose()} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: {flex: 1},
  backdrop: {flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.48)', justifyContent: 'flex-end'},
  sheet: {maxHeight: '92%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28},
  titleRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  title: {fontSize: 21, fontWeight: '900', color: '#493E36'},
  close: {fontSize: 30, color: '#667085', paddingHorizontal: 8},
  label: {fontSize: 13, fontWeight: '800', color: '#5E4D43', marginTop: 14, marginBottom: 8},
  input: {minHeight: 48, borderWidth: 1, borderColor: '#E9D9D0', borderRadius: 13, paddingHorizontal: 13, color: '#493E36', backgroundColor: '#FFFEFD'},
  selectBox: {minHeight: 48, borderWidth: 1, borderColor: '#E9D9D0', borderRadius: 13, paddingHorizontal: 13, backgroundColor: '#FFFEFD', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  selectValue: {fontSize: 14, fontWeight: '700', color: '#493E36'},
  selectArrow: {fontSize: 19, color: '#D86E59'},
  calendarIcon: {fontSize: 18, color: '#D86E59'},
  dropdown: {maxHeight: 220, marginTop: 5, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0DED4', borderRadius: 13, overflow: 'hidden'},
  dropdownContent: {flexGrow: 0},
  addCategoryRow: {minHeight: 45, justifyContent: 'center', paddingHorizontal: 13, backgroundColor: '#F5F8F1'},
  addCategoryText: {fontSize: 12, color: '#3E7A4A', fontWeight: '900'},
  addCategoryForm: {padding: 10, backgroundColor: '#F5F8F1'},
  addCategoryInput: {minHeight: 42, paddingHorizontal: 11, borderWidth: 1, borderColor: '#E0E8DA', borderRadius: 10, color: '#493E36', backgroundColor: '#FFFFFF', fontSize: 12},
  addCategoryActions: {flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 8},
  cancelCategoryButton: {paddingHorizontal: 12, paddingVertical: 9},
  cancelCategoryText: {fontSize: 11, color: '#8A8179', fontWeight: '800'},
  confirmCategoryButton: {minWidth: 105, minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#355442'},
  confirmCategoryButtonDisabled: {opacity: 0.65},
  confirmCategoryText: {fontSize: 11, color: '#FFFFFF', fontWeight: '900'},
  dropdownOption: {minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: '#F8F0EB'},
  dropdownOptionSelected: {backgroundColor: '#FFF0E9'},
  dropdownText: {fontSize: 13, color: '#62534A'},
  checkmark: {fontSize: 14, color: '#D86E59', fontWeight: '900'},
  calendar: {marginTop: 7, borderWidth: 1, borderColor: '#F0DED4', borderRadius: 15, backgroundColor: '#FFFEFD', padding: 10},
  calendarHeader: {height: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  calendarMonth: {fontSize: 14, fontWeight: '900', color: '#493E36'},
  monthArrow: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center'},
  monthArrowText: {fontSize: 26, color: '#D86E59'},
  calendarGrid: {flexDirection: 'row', flexWrap: 'wrap'},
  weekday: {width: '14.2857%', height: 34, textAlign: 'center', textAlignVertical: 'center', fontSize: 11, fontWeight: '800', color: '#849087'},
  dayCell: {width: '14.2857%', height: 38, alignItems: 'center', justifyContent: 'center'},
  dayText: {fontSize: 12, color: '#344054'},
  selectedDay: {backgroundColor: '#E8765D', borderRadius: 20},
  selectedDayText: {fontWeight: '800', color: '#FFFFFF'},
  notes: {minHeight: 86, paddingTop: 12, textAlignVertical: 'top'},
  formContent: {paddingBottom: 14},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: '#F2F4F7'},
  chipSelected: {backgroundColor: '#FFF0E9', borderWidth: 1, borderColor: '#E7A18F'},
  chipText: {fontSize: 12, color: '#475467', fontWeight: '600'},
  chipTextSelected: {color: '#B85842'},
  saveButton: {minHeight: 52, borderRadius: 15, backgroundColor: '#E8765D', justifyContent: 'center', alignItems: 'center', marginTop: 22, shadowColor: '#B95E4A', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3},
  saveText: {fontSize: 15, color: '#FFFFFF', fontWeight: '800'},
  disabled: {opacity: 0.65},
  cancelButton: {minHeight: 44, justifyContent: 'center', alignItems: 'center'},
  cancelText: {color: '#667085', fontWeight: '700'},
});
