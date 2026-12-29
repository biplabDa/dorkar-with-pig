import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {createPigExpenseCategory, deletePigExpenseCategory, getPigExpenseCategories, updatePigExpenseCategory} from './pigApi';

export default function PigExpenseCategoriesScreen({navigation}) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getPigExpenseCategories();
      setCategories(result.items || []);
    } catch (error) {
      Alert.alert('Unable to load expense categories', error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadCategories);
    return unsubscribe;
  }, [navigation, loadCategories]);

  const openForm = category => {
    setEditing(category || null);
    setName(category?.name || '');
    setModalVisible(true);
  };

  const save = async () => {
    const cleanedName = name.trim().replace(/\s+/g, ' ');
    if (!cleanedName || cleanedName.length > 24) {
      Alert.alert('Category name required', 'Enter a category name with 1 to 24 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editing) await updatePigExpenseCategory(editing.id, cleanedName);
      else await createPigExpenseCategory(cleanedName);
      setModalVisible(false);
      await loadCategories();
    } catch (error) {
      Alert.alert('Unable to save category', error.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = category => Alert.alert(
    'Delete expense category?',
    `Delete “${category.name}”? Categories used by existing expenses cannot be deleted.`,
    [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deletePigExpenseCategory(category.id);
          await loadCategories();
        } catch (error) {
          Alert.alert('Unable to delete category', error.message);
        }
      }},
    ],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#355442" />
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>PIG FARM · SETTINGS</Text>
          <Text style={styles.title}>Expense categories</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <View style={styles.introCopy}>
            <Text style={styles.introTitle}>Organize farm costs</Text>
            <Text style={styles.introText}>Categories appear in the expense form and monthly reports.</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" onPress={() => openForm(null)} style={styles.addButton}>
            <Text style={styles.addButtonText}>＋ Add</Text>
          </TouchableOpacity>
        </View>
        {loading ? <ActivityIndicator style={styles.loader} size="large" color="#4E8E5B" /> : categories.length ? categories.map((category, index) => (
          <View key={category.id} style={styles.categoryCard}>
            <View style={[styles.categoryIcon, {backgroundColor: ['#FFE7DC', '#E7F0DF', '#EAE6F8', '#DFF0EE'][index % 4]}]}>
              <Text style={styles.categoryIconText}>{category.name.slice(0, 1).toUpperCase()}</Text>
            </View>
            <Text style={styles.categoryName} numberOfLines={1}>{category.name}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Edit ${category.name}`} onPress={() => openForm(category)} style={styles.actionButton}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Delete ${category.name}`} onPress={() => remove(category)} style={styles.actionButton}>
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )) : <View style={styles.emptyCard}><Text style={styles.emptyText}>No expense categories yet. Add one to start recording farm costs.</Text></View>}
      </ScrollView>

      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeading}>
              <Text style={styles.modalTitle}>{editing ? 'Edit category' : 'Add category'}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => setModalVisible(false)}>
                <Text style={styles.closeText}>×</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Category name</Text>
            <TextInput
              autoFocus
              value={name}
              onChangeText={setName}
              placeholder="For example, Bedding"
              maxLength={24}
              returnKeyType="done"
              onSubmitEditing={save}
              style={styles.input}
            />
            <Text style={styles.charCount}>{name.length}/24 characters</Text>
            <TouchableOpacity disabled={saving} onPress={save} style={[styles.saveButton, saving && styles.saveButtonDisabled]}>
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>{editing ? 'Save changes' : 'Add category'}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#FFF8F1'},
  header: {height: 78, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, backgroundColor: '#355442'},
  backButton: {width: 40, height: 44, justifyContent: 'center'},
  backText: {fontSize: 36, color: '#FFFFFF', lineHeight: 40},
  headerCopy: {flex: 1, marginLeft: 8},
  eyebrow: {fontSize: 9, letterSpacing: 1.3, color: '#C3D7A5', fontWeight: '800'},
  title: {fontSize: 18, fontWeight: '800', color: '#FFFFFF', marginTop: 2},
  content: {padding: 17, paddingBottom: 36},
  intro: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, marginBottom: 14, borderRadius: 20, backgroundColor: '#EAF3E6'},
  introCopy: {flex: 1, paddingRight: 10},
  introTitle: {fontSize: 15, color: '#355442', fontWeight: '900'},
  introText: {fontSize: 11, lineHeight: 16, color: '#71866B', marginTop: 5},
  addButton: {paddingHorizontal: 13, paddingVertical: 11, borderRadius: 13, backgroundColor: '#355442'},
  addButtonText: {fontSize: 12, color: '#FFFFFF', fontWeight: '900'},
  loader: {marginTop: 36},
  categoryCard: {minHeight: 68, flexDirection: 'row', alignItems: 'center', padding: 11, marginBottom: 9, borderRadius: 16, borderWidth: 1, borderColor: '#F0E7DD', backgroundColor: '#FFFFFF'},
  categoryIcon: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, marginRight: 10},
  categoryIconText: {fontSize: 15, color: '#355442', fontWeight: '900'},
  categoryName: {flex: 1, fontSize: 13, color: '#493E36', fontWeight: '800'},
  actionButton: {paddingHorizontal: 8, paddingVertical: 9},
  editText: {fontSize: 11, color: '#588B63', fontWeight: '800'},
  deleteText: {fontSize: 11, color: '#B42318', fontWeight: '800'},
  emptyCard: {padding: 22, borderRadius: 17, backgroundColor: '#FFF0E4'},
  emptyText: {fontSize: 12, lineHeight: 18, color: '#9A857A', textAlign: 'center'},
  modalBackdrop: {flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(16, 30, 22, 0.5)'},
  modalCard: {padding: 18, borderRadius: 22, backgroundColor: '#FFFDF9'},
  modalHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18},
  modalTitle: {fontSize: 17, color: '#355442', fontWeight: '900'},
  closeText: {fontSize: 28, color: '#778078', paddingHorizontal: 4},
  inputLabel: {fontSize: 10, color: '#8A8179', fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 7},
  input: {minHeight: 48, paddingHorizontal: 13, borderWidth: 1, borderColor: '#E5E9DF', borderRadius: 13, color: '#493E36', backgroundColor: '#FFFFFF', fontSize: 14},
  charCount: {fontSize: 10, color: '#9A857A', textAlign: 'right', marginTop: 5},
  saveButton: {minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16, borderRadius: 14, backgroundColor: '#355442'},
  saveButtonDisabled: {opacity: 0.65},
  saveButtonText: {fontSize: 13, color: '#FFFFFF', fontWeight: '900'},
});
