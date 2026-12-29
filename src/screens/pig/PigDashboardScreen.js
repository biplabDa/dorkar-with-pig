import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import * as XLSX from 'xlsx';
import PigExpenseFormModal from './PigExpenseFormModal';
import PigIncomeFormModal from './PigIncomeFormModal';
import PigInvestmentFormModal from './PigInvestmentFormModal';
import PigMonthPickerModal from './PigMonthPickerModal';
import {createPigExpense, createPigExpenseCategory, createPigIncome, createPigInvestment, deletePigExpense, deletePigIncome, deletePigInvestment, getPigExpenseCategories, getPigExpenses, getPigExport, getPigIncome, getPigInvestments, getPigSummary, updatePigExpense, updatePigIncome, updatePigInvestment} from './pigApi';
import {currentPigMonth, formatPigDate, formatRupees} from './pigConstants';

const FARM_SECTIONS = [
  {key: 'overview', title: 'Overview', subtitle: 'Farm at a glance', route: 'PigFarm'},
  {key: 'partners', title: 'Partner investments', subtitle: 'Contributions by partner and date', route: 'PigFarmPartners'},
  {key: 'expenses', title: 'Expenses', subtitle: 'Farm costs and categories', route: 'PigFarmExpenses'},
  {key: 'categories', title: 'Expense categories', subtitle: 'Add, rename or remove cost categories', route: 'PigFarmCategories'},
  {key: 'income', title: 'Farm income', subtitle: 'Sales and other revenue', route: 'PigFarmIncome'},
  {key: 'reports', title: 'Reports', subtitle: 'Monthly cashflow breakdown', route: 'PigFarmReports'},
];

export default function PigDashboardScreen({navigation, route}) {
  const {width} = useWindowDimensions();
  const [menuVisible, setMenuVisible] = useState(false);
  const section = route?.params?.section || 'overview';
  const currentSection = FARM_SECTIONS.find(item => item.key === section) || FARM_SECTIONS[0];
  const showOverview = section === 'overview';
  const showPartners = section === 'partners';
  const showExpenses = section === 'expenses';
  const showIncome = section === 'income';
  const showReports = section === 'reports';
  const [month, setMonth] = useState(currentPigMonth());
  const [summary, setSummary] = useState({monthTotal: 0, allTimeTotal: 0, categories: []});
  const [expenses, setExpenses] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseOffset, setExpenseOffset] = useState(0);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [expenseHasMore, setExpenseHasMore] = useState(false);
  const [loadingMoreExpenses, setLoadingMoreExpenses] = useState(false);
  const [income, setIncome] = useState([]);
  const [incomeSearch, setIncomeSearch] = useState('');
  const [incomeOffset, setIncomeOffset] = useState(0);
  const [incomeTotal, setIncomeTotal] = useState(0);
  const [incomeHasMore, setIncomeHasMore] = useState(false);
  const [loadingMoreIncome, setLoadingMoreIncome] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
  const [incomeVisible, setIncomeVisible] = useState(false);
  const [investments, setInvestments] = useState([]);
  const [partnerTotals, setPartnerTotals] = useState([]);
  const [investmentSummary, setInvestmentSummary] = useState({allTimeTotal: 0, allTimeCount: 0});
  const [investmentVisible, setInvestmentVisible] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState(null);
  const [investmentSearch, setInvestmentSearch] = useState('');
  const [investmentOffset, setInvestmentOffset] = useState(0);
  const [investmentTotal, setInvestmentTotal] = useState(0);
  const [investmentHasMore, setInvestmentHasMore] = useState(false);
  const [loadingMoreInvestments, setLoadingMoreInvestments] = useState(false);
  const loadingMoreRef = useRef(false);
  const loadingMoreExpensesRef = useRef(false);
  const loadingMoreIncomeRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async (showSpinner = true, monthToLoad = month) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthToLoad)) {
      Alert.alert('Invalid month', 'Use YYYY-MM format, for example 2026-12.');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const [nextSummary, nextExpenses, nextIncome, nextInvestments, nextCategories] = await Promise.all([getPigSummary(monthToLoad), getPigExpenses(monthToLoad, {search: expenseSearch, limit: 30, offset: 0}), getPigIncome(monthToLoad, {search: incomeSearch, limit: 30, offset: 0}), getPigInvestments(monthToLoad, {search: investmentSearch, limit: 30, offset: 0}), getPigExpenseCategories().catch(() => ({items: []}))]);
      setSummary(nextSummary);
      setExpenses(nextExpenses.items || []);
      setExpenseCategories(nextCategories.items || []);
      setExpenseOffset(nextExpenses.nextOffset || 0);
      setExpenseTotal(nextExpenses.total || 0);
      setExpenseHasMore(Boolean(nextExpenses.hasMore));
      setIncome(nextIncome.items || []);
      setIncomeOffset(nextIncome.nextOffset || 0);
      setIncomeTotal(nextIncome.total || 0);
      setIncomeHasMore(Boolean(nextIncome.hasMore));
      setInvestments(nextInvestments.items || []);
      setInvestmentOffset(nextInvestments.nextOffset || 0);
      setInvestmentTotal(nextInvestments.total || 0);
      setInvestmentHasMore(Boolean(nextInvestments.hasMore));
      setPartnerTotals(nextInvestments.partners || []);
      setInvestmentSummary({allTimeTotal: nextInvestments.allTimeTotal || 0, allTimeCount: nextInvestments.allTimeCount || 0});
    } catch (error) {
      console.log('Error loading pig farm expenses', error);
      Alert.alert('Unable to load pig farm expenses', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, investmentSearch, expenseSearch, incomeSearch]);

  const loadMoreInvestments = useCallback(async () => {
    if (section !== 'partners' || !investmentHasMore || loading || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMoreInvestments(true);
    try {
      const result = await getPigInvestments(month, {search: investmentSearch, limit: 30, offset: investmentOffset});
      setInvestments(current => [...current, ...(result.items || [])]);
      setInvestmentTotal(result.total || 0);
      setInvestmentOffset(result.nextOffset || investmentOffset);
      setInvestmentHasMore(Boolean(result.hasMore));
    } catch (error) {
      Alert.alert('Unable to load more contributions', error.message);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMoreInvestments(false);
    }
  }, [section, investmentHasMore, loading, month, investmentSearch, investmentOffset]);

  const loadMoreExpenses = useCallback(async () => {
    if (!['expenses', 'reports'].includes(section) || !expenseHasMore || loading || loadingMoreExpensesRef.current) return;
    loadingMoreExpensesRef.current = true;
    setLoadingMoreExpenses(true);
    try {
      const result = await getPigExpenses(month, {search: expenseSearch, limit: 30, offset: expenseOffset});
      setExpenses(current => [...current, ...(result.items || [])]);
      setExpenseTotal(result.total || 0);
      setExpenseOffset(result.nextOffset || expenseOffset);
      setExpenseHasMore(Boolean(result.hasMore));
    } catch (error) {
      Alert.alert('Unable to load more expenses', error.message);
    } finally {
      loadingMoreExpensesRef.current = false;
      setLoadingMoreExpenses(false);
    }
  }, [section, expenseHasMore, loading, month, expenseSearch, expenseOffset]);

  const loadMoreIncome = useCallback(async () => {
    if (section !== 'income' || !incomeHasMore || loading || loadingMoreIncomeRef.current) return;
    loadingMoreIncomeRef.current = true;
    setLoadingMoreIncome(true);
    try {
      const result = await getPigIncome(month, {search: incomeSearch, limit: 30, offset: incomeOffset});
      setIncome(current => [...current, ...(result.items || [])]);
      setIncomeTotal(result.total || 0);
      setIncomeOffset(result.nextOffset || incomeOffset);
      setIncomeHasMore(Boolean(result.hasMore));
    } catch (error) {
      Alert.alert('Unable to load more income', error.message);
    } finally {
      loadingMoreIncomeRef.current = false;
      setLoadingMoreIncome(false);
    }
  }, [section, incomeHasMore, loading, month, incomeSearch, incomeOffset]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => load());
    return unsubscribe;
  }, [navigation, load]);

  const saveExpense = async payload => {
    try {
      if (editingExpense) await updatePigExpense(editingExpense.id, payload);
      else await createPigExpense(payload);
      setFormVisible(false);
      setEditingExpense(null);
      await load(false);
    } catch (error) {
      Alert.alert('Unable to save expense', error.message);
      throw error;
    }
  };

  const addExpenseCategory = async name => {
    const result = await createPigExpenseCategory(name);
    setExpenseCategories(current => [...current, result.item].sort((first, second) => first.name.localeCompare(second.name)));
    return result.item;
  };

  const saveIncome = async payload => {
    try {
      if (editingIncome) await updatePigIncome(editingIncome.id, payload);
      else await createPigIncome(payload);
      setIncomeVisible(false);
      setEditingIncome(null);
      await load(false);
    } catch (error) {
      Alert.alert('Unable to save income', error.message);
    }
  };

  const confirmDeleteIncome = item => Alert.alert(
    'Delete income entry?',
    `${item.source} · ${formatRupees(item.amount)} will be removed from farm records.`,
    [
      {text: 'Keep', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deletePigIncome(item.id);
          await load(false);
        } catch (error) {
          Alert.alert('Unable to delete income', error.message);
        }
      }},
    ],
  );

  const exportLedger = async () => {
    setExporting(true);
    try {
      const data = await getPigExport(month);
      const workbook = XLSX.utils.book_new();
      Object.entries(data.sheets || {}).forEach(([sheetName, rows]) => {
        const dataRows = rows || [];
        const headers = data.headers?.[sheetName] || (dataRows.length ? Object.keys(dataRows[0]) : []);
        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows.map(row => headers.map(header => row[header] ?? ''))]);
        worksheet['!cols'] = headers.map(header => ({wch: Math.min(32, Math.max(14, header.length + 3))}));
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      });
      const workbookBase64 = XLSX.write(workbook, {bookType: 'xlsx', type: 'base64'});
      const filePath = `${RNFS.CachesDirectoryPath}/${data.filename}`;
      await RNFS.writeFile(filePath, workbookBase64, 'base64');
      await Share.open({
        title: 'Pig farm Excel workbook',
        url: `file://${filePath}`,
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename: data.filename,
        ...(Platform.OS === 'ios' ? {saveToFiles: true} : {}),
        failOnCancel: false,
      });
    } catch (error) {
      Alert.alert('Unable to export farm records', error.message);
    } finally {
      setExporting(false);
    }
  };

  const saveInvestment = async payload => {
    try {
      if (editingInvestment) await updatePigInvestment(editingInvestment.id, payload);
      else await createPigInvestment(payload);
      setInvestmentVisible(false);
      setEditingInvestment(null);
      await load(false);
    } catch (error) {
      Alert.alert('Unable to save partner investment', error.message);
      throw error;
    }
  };

  const confirmDeleteInvestment = investment => Alert.alert(
    'Delete contribution?',
    `${investment.partnerName} · ${formatRupees(investment.amount)} will be removed from the partner ledger.`,
    [
      {text: 'Keep', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deletePigInvestment(investment.id);
          await load(false);
        } catch (error) {
          Alert.alert('Unable to delete contribution', error.message);
        }
      }},
    ],
  );

  const closeForm = message => {
    if (message) {
      Alert.alert('Check expense details', message);
      return;
    }
    setFormVisible(false);
    setEditingExpense(null);
  };

  const confirmDelete = expense => Alert.alert(
    'Delete expense?',
    `${expense.category} · ${formatRupees(expense.amount)} will be removed from your records.`,
    [
      {text: 'Keep', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deletePigExpense(expense.id);
          await load(false);
        } catch (error) {
          Alert.alert('Unable to delete expense', error.message);
        }
      }},
    ],
  );
  const reportingMonth = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', {month: 'long', year: 'numeric'});
  const openSection = key => {
    const target = FARM_SECTIONS.find(item => item.key === key);
    if (target && target.route !== route?.name) navigation.navigate(target.route, key === 'overview' ? undefined : {section: key});
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#355442" />
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open farm menu" onPress={() => setMenuVisible(true)} style={styles.backButton}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>PIG FARM · {currentSection.title.toUpperCase()}</Text>
          <Text style={styles.title}>{currentSection.title}</Text>
        </View>
        <View style={styles.headerPig}><Text style={styles.pig}>🐖</Text></View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, {width: '100%', maxWidth: 780, alignSelf: 'center', paddingHorizontal: Math.max(15, Math.min(30, width * 0.045))}]}
        onScroll={({nativeEvent}) => {
          const distanceToBottom = nativeEvent.contentSize.height - nativeEvent.layoutMeasurement.height - nativeEvent.contentOffset.y;
          if (distanceToBottom < 260) loadMoreInvestments();
          if (distanceToBottom < 260) loadMoreExpenses();
          if (distanceToBottom < 260) loadMoreIncome();
        }}
        onContentSizeChange={(_, contentHeight) => {
          if (showPartners && contentHeight < 900) loadMoreInvestments();
          if ((showExpenses || showReports) && contentHeight < 900) loadMoreExpenses();
          if (showIncome && contentHeight < 900) loadMoreIncome();
        }}
        scrollEventThrottle={250}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true); load(false);}} tintColor="#176B3A" />}>
        <View style={styles.intro}>
          <View style={styles.heroCopy}>
            <View style={styles.heroBadge}><Text style={styles.heroBadgeText}>✦  FARM LEDGER</Text></View>
            <Text style={styles.introTitle}>{showOverview ? 'Grow your farm,\ntrack every return.' : currentSection.title}</Text>
            <Text style={styles.introSubtitle}>{showOverview ? 'Choose a section from the menu to manage your farm records.' : currentSection.subtitle}</Text>
          </View>
          <View style={styles.heroArt}><Text style={styles.heroPig}>🐷</Text><Text style={styles.heroSparkle}>✦</Text></View>
        </View>

        <View style={styles.monthRow}>
          <View>
            <Text style={styles.monthLabel}>REPORTING MONTH</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Choose reporting month, currently ${reportingMonth}`}
              onPress={() => setMonthPickerVisible(true)}
              style={styles.monthInput}>
              <Text style={styles.monthInputText}>{reportingMonth}</Text>
              <Text style={styles.monthCalendarIcon}>▦</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.refreshButton} onPress={() => load()} accessibilityRole="button" accessibilityLabel="Refresh expense report">
            <Text style={styles.refreshText}>↻</Text>
          </TouchableOpacity>
        </View>

        {(showOverview || showPartners) ? <View style={styles.investmentPanel}>
          <View style={styles.investmentHeading}>
            <View><Text style={styles.investmentEyebrow}>PARTNER CAPITAL</Text><Text style={styles.investmentTotal}>{formatRupees(investmentSummary.allTimeTotal)}</Text><Text style={styles.investmentCaption}>{investmentSummary.allTimeCount} dated contributions · {partnerTotals.length} partners</Text></View>
            <TouchableOpacity accessibilityRole="button" onPress={() => setInvestmentVisible(true)} style={styles.investmentAdd}><Text style={styles.investmentAddText}>＋ Add</Text></TouchableOpacity>
          </View>
          {partnerTotals.length ? <View style={styles.partnerChips}>{partnerTotals.map((partner, index) => <View key={partner.partnerName} style={styles.partnerChip}><View style={[styles.partnerAvatar, {backgroundColor: ['#FFE1D2', '#E4ECCD', '#E6E2F7', '#D9ECEB'][index % 4]}]}><Text style={styles.partnerInitial}>{partner.partnerName.slice(0, 1).toUpperCase()}</Text></View><View style={styles.partnerChipCopy}><Text style={styles.partnerName} numberOfLines={1}>{partner.partnerName}</Text><Text style={styles.partnerAmount}>{formatRupees(partner.total)} total</Text></View></View>)}</View> : <Text style={styles.partnerEmpty}>Add your first contribution to start the partner ledger.</Text>}
        </View> : null}

        {showOverview ? <>
          <View style={styles.overviewSectionHeading}><Text style={styles.overviewSectionTitle}>Lifetime performance</Text><Text style={styles.overviewSectionHint}>All recorded farm activity</Text></View>
          <View style={styles.lifetimeGrid}>
            <View style={[styles.lifetimeCard, styles.lifetimeCost, width < 390 && styles.lifetimeCardCompact]}><Text style={styles.lifetimeLabel}>FARM COSTS</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={styles.lifetimeValue}>{formatRupees(summary.allTimeTotal)}</Text></View>
            <View style={[styles.lifetimeCard, styles.lifetimeSales, width < 390 && styles.lifetimeCardCompact]}><Text style={styles.lifetimeLabel}>SALES INCOME</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={styles.lifetimeValue}>{formatRupees(summary.allTimeIncome)}</Text></View>
            <View style={[styles.lifetimeCard, styles.lifetimeNet, width < 390 && styles.lifetimeCardCompact, width < 390 && styles.lifetimeNetCompact]}><Text style={styles.lifetimeLabel}>NET CASHFLOW</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={styles.lifetimeValue}>{formatRupees(summary.allTimeNet)}</Text></View>
          </View>
          <View style={styles.quickLinks}>
            <TouchableOpacity style={styles.quickLink} onPress={() => openSection('partners')}><Text style={styles.quickLinkIcon}>👥</Text><Text style={styles.quickLinkText}>Partners</Text></TouchableOpacity>
            <TouchableOpacity style={styles.quickLink} onPress={() => openSection('expenses')}><Text style={styles.quickLinkIcon}>🧾</Text><Text style={styles.quickLinkText}>Expenses</Text></TouchableOpacity>
            <TouchableOpacity style={styles.quickLink} onPress={() => openSection('income')}><Text style={styles.quickLinkIcon}>↗</Text><Text style={styles.quickLinkText}>Income</Text></TouchableOpacity>
            <TouchableOpacity style={styles.quickLink} onPress={() => openSection('reports')}><Text style={styles.quickLinkIcon}>▥</Text><Text style={styles.quickLinkText}>Reports</Text></TouchableOpacity>
          </View>
          <View style={styles.overviewSectionHeading}><Text style={styles.overviewSectionTitle}>This month</Text><Text style={styles.overviewSectionHint}>{reportingMonth}</Text></View>
        </> : null}

        {(showOverview || showReports) ? <View style={[styles.summaryRow, width < 390 && styles.summaryStack]}>
          <View style={[styles.summaryCard, styles.monthCard, width < 390 && styles.summaryStackCard]}>
            <Text style={[styles.summaryLabel, styles.summaryLabelLight]}>FARM COSTS · THIS MONTH</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={[styles.summaryAmount, styles.summaryAmountLight]}>{formatRupees(summary.monthTotal)}</Text>
            <Text style={[styles.summaryHint, styles.summaryHintLight]}>{summary.monthCount || 0} recorded expenses</Text>
          </View>
          <View style={[styles.summaryCard, styles.allTimeCard, width < 390 && styles.summaryStackCard]}>
            <Text style={[styles.summaryLabel, styles.summaryLabelLight]}>SALES · THIS MONTH</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={[styles.summaryAmount, styles.summaryAmountLight]}>{formatRupees(summary.monthIncome)}</Text>
            <Text style={[styles.summaryHint, styles.summaryHintLight]}>{summary.monthIncomeCount || 0} income entries</Text>
          </View>
        </View> : null}

        {(showOverview || showReports) ? <View style={styles.netCard}>
          <View style={styles.netCopy}><Text style={styles.netLabel}>NET THIS MONTH</Text><Text style={styles.netHint}>Sales income minus farm costs</Text></View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={[styles.netAmount, (summary.monthNet || 0) < 0 && styles.lossAmount]}>{formatRupees(summary.monthNet)}</Text>
        </View> : null}

        {showReports ? <View style={styles.exportCard}><View style={styles.exportCopy}><Text style={styles.exportTitle}>Export farm workbook</Text><Text style={styles.exportHint}>Expenses, income and partner investments for {reportingMonth}</Text></View><TouchableOpacity accessibilityRole="button" disabled={exporting} onPress={exportLedger} style={[styles.exportButton, exporting && styles.exportButtonDisabled]}>{exporting ? <ActivityIndicator color="#FFFFFF" size="small"/> : <Text style={styles.exportButtonText}>Export Excel file</Text>}</TouchableOpacity><Text style={styles.exportFootnote}>{Platform.OS === 'ios' ? 'Excel workbook with separate sheets · save a copy to Files' : 'Excel workbook with separate sheets · choose an app to save or share the file'}</Text></View> : null}

        {showPartners ? <><View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Partner contributions</Text>
            <Text style={styles.sectionSubtitle}>{investmentSearch ? `${investmentTotal} matching contributions` : `${investmentTotal} contributions`} · {reportingMonth}</Text>
          </View>
          <TouchableOpacity style={styles.incomeButton} onPress={() => {setEditingInvestment(null); setInvestmentVisible(true);}}><Text style={styles.addButtonText}>＋  Add contribution</Text></TouchableOpacity>
        </View>
        <View style={styles.investmentSearchRow}><TextInput value={investmentSearch} onChangeText={setInvestmentSearch} onSubmitEditing={() => load(true)} returnKeyType="search" placeholder="Search partner or note" style={styles.investmentSearchInput}/><TouchableOpacity accessibilityRole="button" onPress={() => load(true)} style={styles.investmentSearchButton}><Text style={styles.investmentSearchButtonText}>Search</Text></TouchableOpacity></View>
        {investments.map(item => <View key={item.id} style={styles.investmentEntry}><View style={styles.investmentEntryIcon}><Text style={styles.investmentEntryInitial}>{item.partnerName.slice(0, 1).toUpperCase()}</Text></View><View style={styles.investmentEntryCopy}><Text style={styles.expenseCategory}>{item.partnerName}</Text><Text style={styles.expenseMeta}>{formatPigDate(item.contributionDate)}{item.notes ? `  ·  ${item.notes}` : ''}</Text></View><Text style={styles.investmentEntryAmount}>{formatRupees(item.amount)}</Text><View style={styles.investmentActions}><TouchableOpacity accessibilityRole="button" onPress={() => {setEditingInvestment(item); setInvestmentVisible(true);}}><Text style={styles.actionText}>Edit</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={() => confirmDeleteInvestment(item)}><Text style={styles.deleteText}>Delete</Text></TouchableOpacity></View></View>)}
        {loadingMoreInvestments ? <ActivityIndicator style={styles.loader} color="#4E8E5B"/> : null}
        {!investments.length && !loading ? <View style={styles.emptyCategories}><Text style={styles.emptyText}>{investmentSearch ? 'No contributions match your search.' : `No partner contributions for ${reportingMonth}.`}</Text></View> : null}</> : null}

        {(showExpenses || showReports) ? <><View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Spending by category</Text>
            <Text style={styles.sectionSubtitle}>Selected month</Text>
          </View>
        </View>

        {summary.categories?.length ? (
          <View style={styles.categoryCard}>
            {summary.categories.map((item, index) => (
              <View key={item.category} style={[styles.categoryLine, index > 0 && styles.categoryDivider]}>
                <View style={styles.categoryNameWrap}>
                  <View style={styles.categoryDot} />
                  <Text style={styles.categoryName}>{item.category}</Text>
                  <Text style={styles.categoryCount}>{item.count}</Text>
                </View>
                <Text style={styles.categoryAmount}>{formatRupees(item.total)}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCategories}><Text style={styles.emptyText}>No expenses in this month yet.</Text></View>
        )}

        {showExpenses ? <View style={styles.investmentSearchRow}><TextInput value={expenseSearch} onChangeText={setExpenseSearch} onSubmitEditing={() => load(true)} returnKeyType="search" placeholder="Search category, vendor or note" style={styles.investmentSearchInput}/><TouchableOpacity accessibilityRole="button" onPress={() => load(true)} style={styles.investmentSearchButton}><Text style={styles.investmentSearchButtonText}>Search</Text></TouchableOpacity></View> : null}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Expenses</Text>
            <Text style={styles.sectionSubtitle}>{expenseTotal} {expenseSearch ? 'matching ' : ''}entries for {month}</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={() => {setEditingExpense(null); setFormVisible(true);}}>
            <Text style={styles.addButtonText}>＋  Add expense</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator style={styles.loader} color="#176B3A" size="large" /> : expenses.length ? expenses.map(expense => (
          <View key={expense.id} style={styles.expenseCard}>
            <View style={styles.expenseIcon}><Text style={styles.expenseIconText}>✨</Text></View>
            <View style={styles.expenseBody}>
              <View style={styles.expenseTop}>
                <Text style={styles.expenseCategory}>{expense.category}</Text>
                <Text style={styles.expenseAmount}>{formatRupees(expense.amount)}</Text>
              </View>
              <Text style={styles.expenseMeta}>{formatPigDate(expense.expenseDate)}{expense.vendor ? `  ·  ${expense.vendor}` : ''}</Text>
              {expense.notes ? <Text style={styles.expenseNotes} numberOfLines={2}>{expense.notes}</Text> : null}
              <View style={styles.expenseActions}>
                <Text style={styles.paymentMethod}>{expense.paymentMethod}</Text>
                <TouchableOpacity onPress={() => {setEditingExpense(expense); setFormVisible(true);}}><Text style={styles.actionText}>Edit</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => confirmDelete(expense)}><Text style={styles.deleteText}>Delete</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        )) : !loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyPig}>🐷</Text>
            <Text style={styles.emptyTitle}>{expenseSearch ? 'No matching expenses' : `No expenses for ${month}`}</Text>
            <Text style={styles.emptyText}>{expenseSearch ? 'Try another category, vendor or note.' : 'Add your first farm cost to start tracking monthly spend.'}</Text>
            {!expenseSearch ? <TouchableOpacity style={styles.emptyAddButton} onPress={() => {setEditingExpense(null); setFormVisible(true);}}><Text style={styles.addButtonText}>＋ Add first expense</Text></TouchableOpacity> : null}
          </View>
        ) : null}</> : null}
        {loadingMoreExpenses ? <ActivityIndicator style={styles.loader} color="#E8765D"/> : null}

        {showIncome ? <><View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Farm income</Text><Text style={styles.sectionSubtitle}>{incomeTotal} {incomeSearch ? 'matching ' : ''}entries · lifetime {formatRupees(summary.allTimeIncome)}</Text></View>
          <TouchableOpacity style={styles.incomeButton} onPress={() => {setEditingIncome(null); setIncomeVisible(true);}}><Text style={styles.addButtonText}>＋  Add income</Text></TouchableOpacity>
        </View>
        <View style={styles.investmentSearchRow}><TextInput value={incomeSearch} onChangeText={setIncomeSearch} onSubmitEditing={() => load(true)} returnKeyType="search" placeholder="Search source, buyer or note" style={styles.investmentSearchInput}/><TouchableOpacity accessibilityRole="button" onPress={() => load(true)} style={styles.investmentSearchButton}><Text style={styles.investmentSearchButtonText}>Search</Text></TouchableOpacity></View>
        {income.map(item => <View key={item.id} style={styles.incomeCard}><View style={styles.incomeIcon}><Text style={styles.expenseIconText}>↗</Text></View><View style={styles.incomeBody}><Text style={styles.expenseCategory}>{item.source}</Text><Text style={styles.expenseMeta}>{formatPigDate(item.incomeDate)}{item.buyer ? `  ·  ${item.buyer}` : ''}</Text>{item.notes ? <Text style={styles.expenseNotes} numberOfLines={2}>{item.notes}</Text> : null}</View><Text style={styles.incomeAmount}>+{formatRupees(item.amount)}</Text><View style={styles.investmentActions}><TouchableOpacity accessibilityRole="button" onPress={() => {setEditingIncome(item); setIncomeVisible(true);}}><Text style={styles.actionText}>Edit</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={() => confirmDeleteIncome(item)}><Text style={styles.deleteText}>Delete</Text></TouchableOpacity></View></View>)}
        {loadingMoreIncome ? <ActivityIndicator style={styles.loader} color="#4E8E5B"/> : null}
        {!income.length && !loading ? <View style={styles.emptyCategories}><Text style={styles.emptyText}>{incomeSearch ? 'No income entries match your search.' : 'No sales income recorded for this month.'}</Text></View> : null}</> : null}
      </ScrollView>

      <PigExpenseFormModal visible={formVisible} expense={editingExpense} categories={expenseCategories} onAddCategory={addExpenseCategory} onClose={closeForm} onSave={saveExpense} />
      <PigIncomeFormModal visible={incomeVisible} income={editingIncome} onClose={() => {setIncomeVisible(false); setEditingIncome(null);}} onSave={saveIncome} />
      <PigInvestmentFormModal visible={investmentVisible} partners={partnerTotals.map(partner => partner.partnerName)} investment={editingInvestment} onClose={() => {setInvestmentVisible(false); setEditingInvestment(null);}} onSave={saveInvestment} />
      <PigMonthPickerModal
        visible={monthPickerVisible}
        value={month}
        onClose={() => setMonthPickerVisible(false)}
        onSelect={selectedMonth => {
          setMonth(selectedMonth);
          setMonthPickerVisible(false);
          load(true, selectedMonth);
        }}
      />
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <View style={styles.menuBackdrop}>
          <View style={styles.menuSheet}>
            <View style={styles.menuHeading}><View style={styles.menuPig}><Text style={{fontSize: 25}}>🐖</Text></View><View style={{flex: 1}}><Text style={styles.menuTitle}>Pig farm</Text><Text style={styles.menuSubtitle}>Choose what to manage</Text></View><TouchableOpacity onPress={() => setMenuVisible(false)} accessibilityLabel="Close farm menu"><Text style={styles.menuClose}>×</Text></TouchableOpacity></View>
            {FARM_SECTIONS.map(item => <TouchableOpacity key={item.key} onPress={() => {setMenuVisible(false); if (item.route !== route?.name) navigation.navigate(item.route, item.key === 'overview' ? undefined : {section: item.key});}} style={[styles.menuItem, section === item.key && styles.menuItemActive]}><Text style={[styles.menuItemTitle, section === item.key && styles.menuItemTitleActive]}>{item.title}</Text><Text style={styles.menuItemSubtitle}>{item.subtitle}</Text><Text style={styles.menuChevron}>›</Text></TouchableOpacity>)}
            <TouchableOpacity onPress={() => {setMenuVisible(false); navigation.navigate('AdminDashboard');}} style={styles.menuAdmin}><Text style={styles.menuAdminText}>‹  Back to admin dashboard</Text></TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.menuOutside} activeOpacity={1} onPress={() => setMenuVisible(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#FFF8F1'},
  header: {height: 78, flexShrink: 0, zIndex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, backgroundColor: '#355442'},
  scrollView: {flex: 1},
  backButton: {width: 38, height: 42, justifyContent: 'center'},
  backText: {fontSize: 34, color: '#FFFFFF', lineHeight: 38},
  menuIcon: {fontSize: 23, color: '#FFFFFF', fontWeight: '700'},
  headerCopy: {flex: 1, marginLeft: 8},
  eyebrow: {fontSize: 9, letterSpacing: 1.4, color: '#C3D7A5', fontWeight: '800'},
  title: {fontSize: 18, fontWeight: '800', color: '#FFFFFF', marginTop: 2},
  headerPig: {width: 46, height: 46, borderRadius: 16, backgroundColor: '#F4B9A7', alignItems: 'center', justifyContent: 'center', transform: [{rotate: '5deg'}]},
  pig: {fontSize: 27},
  content: {paddingHorizontal: 17, paddingTop: 17, paddingBottom: 38},
  intro: {minHeight: 166, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17, padding: 18, borderRadius: 24, backgroundColor: '#FFE1D2', overflow: 'hidden'},
  heroCopy: {flex: 1, paddingRight: 2, zIndex: 1},
  heroBadge: {alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#FFF7E8', marginBottom: 10},
  heroBadgeText: {fontSize: 9, letterSpacing: 0.8, color: '#B85842', fontWeight: '900'},
  introTitle: {fontSize: 22, lineHeight: 27, color: '#573A35', fontWeight: '900'},
  introSubtitle: {fontSize: 11, lineHeight: 16, color: '#7F5C53', marginTop: 7, maxWidth: 210},
  heroArt: {width: 82, height: 94, alignItems: 'center', justifyContent: 'center', borderRadius: 28, backgroundColor: '#F7B5A1', transform: [{rotate: '7deg'}]},
  heroPig: {fontSize: 50, transform: [{rotate: '-7deg'}]},
  heroSparkle: {position: 'absolute', top: 4, right: 8, color: '#FFF7E8', fontSize: 23},
  monthRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14},
  monthLabel: {fontSize: 9, letterSpacing: 1.1, color: '#956B5D', fontWeight: '900'},
  monthInput: {height: 42, minWidth: 158, marginTop: 5, paddingHorizontal: 12, borderRadius: 13, borderWidth: 1, borderColor: '#F0D5C7', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  monthInputText: {fontSize: 13, color: '#573A35', fontWeight: '800'},
  monthCalendarIcon: {fontSize: 16, color: '#D86E59', marginLeft: 8},
  refreshButton: {width: 42, height: 42, borderRadius: 14, backgroundColor: '#E0ECCD', alignItems: 'center', justifyContent: 'center'},
  refreshText: {fontSize: 24, color: '#355442'},
  summaryRow: {flexDirection: 'row', gap: 10},
  summaryStack: {flexDirection: 'column', alignItems: 'stretch'},
  summaryStackCard: {flex: 0, width: '100%'},
  overviewSectionHeading: {marginTop: 21, marginBottom: 11},
  overviewSectionTitle: {fontSize: 16, color: '#493E36', fontWeight: '900'},
  overviewSectionHint: {fontSize: 10, color: '#9A857A', marginTop: 3},
  lifetimeGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 9},
  lifetimeCard: {width: '31.5%', minHeight: 77, padding: 11, borderRadius: 16, justifyContent: 'center'},
  lifetimeCardCompact: {width: '48.5%'},
  lifetimeNetCompact: {width: '100%'},
  lifetimeCost: {backgroundColor: '#FFF0E9'},
  lifetimeSales: {backgroundColor: '#EAF3E6'},
  lifetimeNet: {backgroundColor: '#EEEAF8'},
  lifetimeLabel: {fontSize: 8, letterSpacing: 0.5, color: '#7F766D', fontWeight: '900'},
  lifetimeValue: {fontSize: 14, color: '#493E36', fontWeight: '900', marginTop: 7},
  quickLinks: {flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 17},
  quickLink: {flex: 1, minHeight: 70, borderRadius: 15, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F0E7DD'},
  quickLinkIcon: {fontSize: 18},
  quickLinkText: {fontSize: 10, color: '#493E36', fontWeight: '800', marginTop: 5},
  exportCard: {marginTop: 15, padding: 15, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EFE0'},
  exportCopy: {marginBottom: 13},
  exportTitle: {fontSize: 14, color: '#355442', fontWeight: '900'},
  exportHint: {fontSize: 11, color: '#8A8179', marginTop: 4, lineHeight: 16},
  exportButton: {minHeight: 48, width: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#355442'},
  exportButtonDisabled: {opacity: 0.65},
  exportButtonText: {fontSize: 13, color: '#FFFFFF', fontWeight: '900'},
  exportFootnote: {fontSize: 10, color: '#9A857A', textAlign: 'center', marginTop: 9},
  netCard: {marginTop: 10, minHeight: 70, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 18, backgroundColor: '#E4F1DE', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  netCopy: {flex: 1, minWidth: 0, paddingRight: 12},
  netLabel: {fontSize: 10, letterSpacing: 1, color: '#496D45', fontWeight: '900'},
  netHint: {fontSize: 10, color: '#71866B', marginTop: 5},
  netAmount: {flexShrink: 1, maxWidth: '48%', fontSize: 20, color: '#2D7041', fontWeight: '900', textAlign: 'right'},
  lossAmount: {color: '#C75B48'},
  summaryCard: {flex: 1, minHeight: 126, borderRadius: 20, padding: 15, justifyContent: 'center', shadowColor: '#684D40', shadowOffset: {width: 0, height: 5}, shadowOpacity: 0.12, shadowRadius: 9, elevation: 3},
  monthCard: {backgroundColor: '#E8765D'},
  allTimeCard: {backgroundColor: '#7668B5'},
  summaryLabel: {fontSize: 9, letterSpacing: 1.1, fontWeight: '900'},
  summaryAmount: {fontSize: 20, fontWeight: '900', marginTop: 12},
  summaryHint: {fontSize: 10, marginTop: 6},
  summaryLabelLight: {color: '#FFE9DD'},
  summaryAmountLight: {color: '#FFFFFF'},
  summaryHintLight: {color: '#EEEAFE'},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 25, marginBottom: 12},
  sectionTitle: {fontSize: 16, fontWeight: '900', color: '#493E36'},
  sectionSubtitle: {fontSize: 11, color: '#9A857A', marginTop: 3},
  categoryCard: {backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 14, borderWidth: 1, borderColor: '#F2E6DC', shadowColor: '#684D40', shadowOffset: {width: 0, height: 3}, shadowOpacity: 0.06, shadowRadius: 7, elevation: 2},
  categoryLine: {minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  categoryDivider: {borderTopWidth: 1, borderTopColor: '#F0F2F0'},
  categoryNameWrap: {flexDirection: 'row', alignItems: 'center'},
  categoryDot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#F2A65A', marginRight: 9},
  categoryName: {fontSize: 12, color: '#493E36', fontWeight: '700'},
  categoryCount: {fontSize: 10, color: '#AF9D91', marginLeft: 7},
  categoryAmount: {fontSize: 12, color: '#5F8D62', fontWeight: '900'},
  emptyCategories: {padding: 18, borderRadius: 17, backgroundColor: '#FFF0E4'},
  emptyText: {fontSize: 12, lineHeight: 18, color: '#9A857A', textAlign: 'center'},
  addButton: {paddingHorizontal: 14, paddingVertical: 11, borderRadius: 14, backgroundColor: '#E8765D', shadowColor: '#B95E4A', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3},
  addButtonText: {color: '#FFFFFF', fontSize: 12, fontWeight: '900'},
  loader: {marginTop: 32},
  expenseCard: {flexDirection: 'row', padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F2E6DC', marginBottom: 10, shadowColor: '#684D40', shadowOffset: {width: 0, height: 3}, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2},
  expenseIcon: {width: 44, height: 44, borderRadius: 15, backgroundColor: '#FFE8DC', alignItems: 'center', justifyContent: 'center', marginRight: 11},
  expenseIconText: {fontSize: 20},
  expenseBody: {flex: 1},
  expenseTop: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  expenseCategory: {fontSize: 13, color: '#493E36', fontWeight: '900'},
  expenseAmount: {fontSize: 14, color: '#E06C52', fontWeight: '900'},
  expenseMeta: {fontSize: 10, color: '#A18B7F', marginTop: 4},
  expenseNotes: {fontSize: 11, lineHeight: 16, color: '#786A60', marginTop: 6},
  expenseActions: {flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10},
  paymentMethod: {flex: 1, fontSize: 10, color: '#8A978E'},
  actionText: {fontSize: 11, color: '#588B63', fontWeight: '800'},
  deleteText: {fontSize: 11, color: '#B42318', fontWeight: '700'},
  emptyCard: {padding: 24, alignItems: 'center', borderRadius: 22, backgroundColor: '#FFF0E4', borderWidth: 1, borderColor: '#F5DED0'},
  emptyPig: {fontSize: 42},
  emptyTitle: {fontSize: 15, fontWeight: '900', color: '#493E36', marginTop: 10},
  emptyAddButton: {marginTop: 15, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: '#E8765D'},
  incomeButton: {paddingHorizontal: 13, paddingVertical: 11, borderRadius: 14, backgroundColor: '#4E8E5B'},
  incomeCard: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', padding: 13, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EFE0', marginBottom: 9},
  incomeIcon: {width: 40, height: 40, borderRadius: 14, backgroundColor: '#E5F2DF', alignItems: 'center', justifyContent: 'center', marginRight: 10},
  incomeBody: {flex: 1},
  incomeAmount: {fontSize: 13, color: '#39834A', fontWeight: '900'},
  investmentPanel: {marginBottom: 17, padding: 16, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EFE0', shadowColor: '#355442', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2},
  investmentHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  investmentEyebrow: {fontSize: 9, letterSpacing: 1.1, fontWeight: '900', color: '#6C8E63'},
  investmentTotal: {fontSize: 24, fontWeight: '900', color: '#355442', marginTop: 4},
  investmentCaption: {fontSize: 10, color: '#8A978E', marginTop: 3},
  investmentAdd: {paddingVertical: 10, paddingHorizontal: 14, borderRadius: 13, backgroundColor: '#355442'},
  investmentAddText: {fontSize: 12, color: '#FFFFFF', fontWeight: '900'},
  partnerChips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 15},
  partnerChip: {flexDirection: 'row', alignItems: 'center', minWidth: '47%', maxWidth: '100%', flexGrow: 1, padding: 9, borderRadius: 14, backgroundColor: '#F8FAF6'},
  partnerAvatar: {width: 33, height: 33, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 8},
  partnerInitial: {fontSize: 13, color: '#355442', fontWeight: '900'},
  partnerChipCopy: {flex: 1},
  partnerName: {fontSize: 11, color: '#493E36', fontWeight: '800'},
  partnerAmount: {fontSize: 10, color: '#55805A', fontWeight: '800', marginTop: 3},
  partnerEmpty: {fontSize: 11, color: '#9A857A', marginTop: 14, textAlign: 'center'},
  investmentSearchRow: {flexDirection: 'row', gap: 8, marginBottom: 13},
  investmentSearchInput: {flex: 1, minHeight: 45, borderWidth: 1, borderColor: '#E5E9DF', borderRadius: 13, paddingHorizontal: 12, backgroundColor: '#FFFFFF', color: '#493E36', fontSize: 12},
  investmentSearchButton: {minWidth: 72, paddingHorizontal: 14, borderRadius: 13, backgroundColor: '#355442', alignItems: 'center', justifyContent: 'center'},
  investmentSearchButtonText: {color: '#FFFFFF', fontSize: 12, fontWeight: '900'},
  investmentEntry: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', padding: 13, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EFE0', marginBottom: 9},
  investmentEntryIcon: {width: 40, height: 40, borderRadius: 14, backgroundColor: '#E5F2DF', alignItems: 'center', justifyContent: 'center', marginRight: 10},
  investmentEntryInitial: {fontSize: 14, color: '#397249', fontWeight: '900'},
  investmentEntryCopy: {flex: 1},
  investmentEntryAmount: {fontSize: 13, color: '#355442', fontWeight: '900'},
  investmentActions: {width: '100%', flexDirection: 'row', justifyContent: 'flex-end', gap: 18, paddingTop: 10, marginTop: 9, borderTopWidth: 1, borderTopColor: '#F0F2ED'},
  menuBackdrop: {flex: 1, flexDirection: 'row', backgroundColor: 'rgba(16, 30, 22, 0.46)'},
  menuOutside: {flex: 1},
  menuSheet: {width: '84%', maxWidth: 360, height: '100%', backgroundColor: '#FFFDF9', paddingHorizontal: 18, paddingTop: 58, paddingBottom: 24, borderTopRightRadius: 28, borderBottomRightRadius: 28},
  menuHeading: {flexDirection: 'row', alignItems: 'center', marginBottom: 26},
  menuPig: {width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE1D2', marginRight: 12},
  menuTitle: {fontSize: 18, color: '#355442', fontWeight: '900'},
  menuSubtitle: {fontSize: 11, color: '#8A978E', marginTop: 3},
  menuClose: {fontSize: 29, color: '#778078', paddingHorizontal: 6},
  menuItem: {position: 'relative', paddingVertical: 14, paddingHorizontal: 14, borderRadius: 16, marginBottom: 7, backgroundColor: '#F7F8F4'},
  menuItemActive: {backgroundColor: '#E6F0E1', borderWidth: 1, borderColor: '#D6E6CF'},
  menuItemTitle: {fontSize: 14, color: '#493E36', fontWeight: '900'},
  menuItemTitleActive: {color: '#355442'},
  menuItemSubtitle: {fontSize: 10, color: '#8A8179', marginTop: 4, paddingRight: 20},
  menuChevron: {position: 'absolute', right: 13, top: 17, fontSize: 22, color: '#97A291'},
  menuAdmin: {marginTop: 'auto', paddingVertical: 15, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: '#E8E9E3'},
  menuAdminText: {fontSize: 12, color: '#6E7E6C', fontWeight: '800'},
});
