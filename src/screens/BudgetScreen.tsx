import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, FontSizes, Shadow, Spacing } from '../constants/theme';
import { CATEGORY_ICONS } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatCurrency } from '../utils/currency';
import { Budget, TransactionCategory } from '../types';
import { format } from '../utils/dateUtils';
import SpendingBarChart from '../components/charts/SpendingBarChart';
import AddTransactionModal from '../components/transactions/AddTransactionModal';

type BudgetFilter = 'all' | 'below' | 'over';

const CATEGORIES_FOR_BUDGET: TransactionCategory[] = [
  'groceries', 'dining', 'transport', 'entertainment', 'home',
  'health', 'shopping', 'utilities', 'education', 'other',
];

export default function BudgetScreen() {
  const {
    budgets, addBudget, deleteBudget, getBudgetSpent,
    userProfile, getTotalExpenses, getSpendingTrend,
  } = useFinanceStore();

  const [filter, setFilter] = useState<BudgetFilter>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [newCategory, setNewCategory] = useState<TransactionCategory>('groceries');
  const [newLimit, setNewLimit] = useState('');
  const [showSmartCard, setShowSmartCard] = useState(true);

  const currency = userProfile.currency;
  const thisMonth = format(new Date(), 'YYYY-MM');
  const monthName = new Date().toLocaleString('default', { month: 'long' });

  const totalExpenses = getTotalExpenses(thisMonth);
  const trendData = getSpendingTrend(7).map((d, i) => ({
    label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d.date).getDay()],
    amount: d.amount,
  }));

  const budgetsWithSpent = budgets.map((b) => ({
    ...b,
    spent: getBudgetSpent(b.id),
  }));

  const filtered = budgetsWithSpent.filter((b) => {
    if (filter === 'below') return b.spent <= b.limit;
    if (filter === 'over') return b.spent > b.limit;
    return true;
  });

  const totalBudget = budgets.reduce((a, b) => a + b.limit, 0);
  const overBudgetCount = budgetsWithSpent.filter((b) => b.spent > b.limit).length;

  function handleAddBudget() {
    if (!newLimit || isNaN(parseFloat(newLimit))) {
      Alert.alert('Invalid', 'Please enter a valid budget limit.');
      return;
    }
    addBudget({
      category: newCategory,
      limit: parseFloat(newLimit),
      period: 'monthly',
      month: thisMonth,
    });
    setNewCategory('groceries');
    setNewLimit('');
    setShowAddModal(false);
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSub}>PERFORMANCE ANALYSIS</Text>
            <Text style={styles.headerTitle}>Budget Overview</Text>
          </View>
          <TouchableOpacity style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Smart Prediction Card */}
        <LinearGradient colors={[Colors.primaryDark, Colors.primary]} style={styles.smartCard}>
          <View style={styles.smartRow}>
            <View>
              <Text style={styles.smartLabel}>ESTIMATED MONTH EST.</Text>
              <Text style={styles.smartAmount}>{formatCurrency(5910, currency)}</Text>
              <View style={styles.smartBadge}>
                <Ionicons name="trending-down" size={10} color={Colors.success} />
                <Text style={styles.smartBadgeText}> $82 LOWER THAN LAST MONTH</Text>
              </View>
            </View>
            <View style={styles.onTrackBadge}>
              <Text style={styles.onTrackText}>ON TRACK</Text>
            </View>
          </View>

          <View style={styles.spendingTrendSection}>
            <View style={styles.smartTrendRow}>
              <Text style={styles.trendLabel}>Spending Trend</Text>
              <Ionicons name="ellipsis-horizontal" size={16} color="rgba(255,255,255,0.5)" />
            </View>
            <View style={styles.miniChart}>
              {[40, 70, 50, 90, 60, 80, 45].map((h, i) => (
                <View
                  key={i}
                  style={[
                    styles.miniBar,
                    { height: h * 0.7, backgroundColor: i === 3 ? Colors.success : 'rgba(255,255,255,0.25)' }
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={styles.budgetProgress}>
            <Text style={styles.budgetProgressLabel}>Budget Remaining</Text>
            <View style={styles.budgetProgressBar}>
              <View style={[styles.budgetProgressFill, { width: `${Math.max(0, Math.min(100, 100 - (totalExpenses / Math.max(totalBudget, 1)) * 100))}%` }]} />
            </View>
            <View style={styles.budgetProgressNums}>
              <Text style={styles.budgetProgressAmt}>{formatCurrency(totalBudget - totalExpenses, currency)}</Text>
              <Text style={styles.budgetProgressOf}>of {formatCurrency(totalBudget, currency)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Month + Edit Buttons */}
        <View style={styles.monthRow}>
          <Text style={styles.monthTitle}>{monthName} Budgets</Text>
          <TouchableOpacity style={styles.editBtn} onPress={() => setShowAddModal(true)}>
            <Ionicons name="add" size={14} color={Colors.primary} />
            <Text style={styles.editBtnText}> Edit Budgets</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterTabs}>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterTabText, filter === 'all' && styles.filterTabTextActive]}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'below' && styles.filterTabActive]}
            onPress={() => setFilter('below')}
          >
            <Text style={[styles.filterTabText, filter === 'below' && styles.filterTabTextActive]}>Below Limit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'over' && styles.filterTabActive, filter === 'over' && styles.filterTabOver]}
            onPress={() => setFilter('over')}
          >
            <Text style={[styles.filterTabText, filter === 'over' && styles.filterTabTextOver]}>Over Limit</Text>
          </TouchableOpacity>
        </View>

        {/* Sort hint */}
        <TouchableOpacity style={styles.sortRow}>
          <Ionicons name="swap-vertical" size={14} color={Colors.textMuted} />
          <Text style={styles.sortText}>Sort by: Usage %</Text>
        </TouchableOpacity>

        {/* Budget Cards */}
        {filtered.map((budget) => {
          const cat = CATEGORY_ICONS[budget.category] || CATEGORY_ICONS.other;
          const pct = Math.min((budget.spent / budget.limit) * 100, 100);
          const isOver = budget.spent > budget.limit;
          const remaining = budget.limit - budget.spent;

          return (
            <TouchableOpacity
              key={budget.id}
              style={[styles.budgetCard, isOver && styles.budgetCardOver]}
              onLongPress={() => Alert.alert(
                'Delete Budget',
                `Delete ${budget.category} budget?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteBudget(budget.id) },
                ]
              )}
            >
              <View style={styles.budgetCardHeader}>
                <View style={[styles.budgetIcon, { backgroundColor: cat.bg }]}>
                  <Ionicons name={cat.icon as any} size={18} color={cat.color} />
                </View>
                <View style={styles.budgetInfo}>
                  <Text style={styles.budgetCategoryLabel}>{budget.category.toUpperCase()}</Text>
                  <Text style={styles.budgetAmount}>{formatCurrency(budget.spent, currency)}</Text>
                  <Text style={styles.budgetOf}>of {formatCurrency(budget.limit, currency)} limit</Text>
                </View>
                {isOver && (
                  <View style={styles.overBadge}>
                    <Text style={styles.overBadgeText}>▲ OVER LIMIT</Text>
                  </View>
                )}
              </View>

              <View style={styles.budgetBarBg}>
                <View style={[
                  styles.budgetBarFill,
                  {
                    width: `${pct}%`,
                    backgroundColor: isOver ? Colors.error : pct > 80 ? Colors.warning : Colors.primary,
                  }
                ]} />
              </View>

              <View style={styles.budgetFooter}>
                <Text style={styles.budgetPct}>{Math.round(pct)}% SPENT</Text>
                <Text style={[styles.budgetRemaining, { color: isOver ? Colors.error : Colors.successDark }]}>
                  {isOver
                    ? `${formatCurrency(Math.abs(remaining), currency)} OVER`
                    : `+${formatCurrency(remaining, currency)} LEFT`}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Smart Allocation */}
        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.allocCard}>
          <View style={styles.allocCircle}>
            <Text style={styles.allocPct}>75%</Text>
            <Text style={styles.allocGoalText}>GOAL</Text>
          </View>
          <View style={styles.allocTextContent}>
            <Text style={styles.allocTitle}>Smart Allocation{'\n'}Detected</Text>
            <Text style={styles.allocDesc}>
              We noticed you've spent 40% less on Transport this month. Would you like to re-allocate $150 towards your "Vacation Fund"?
            </Text>
            <TouchableOpacity style={styles.allocBtn}>
              <Text style={styles.allocBtnText}>Allocate Now</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* New Category Button */}
        <TouchableOpacity style={styles.newCatBtn} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add-circle-outline" size={22} color={Colors.textMuted} />
          <Text style={styles.newCatText}>New Category</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add Budget Modal */}
      <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Budget</Text>
            <TouchableOpacity onPress={handleAddBudget}>
              <Text style={styles.modalSaveText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
            <Text style={styles.fieldLabel}>CATEGORY</Text>
            <View style={styles.catGrid}>
              {CATEGORIES_FOR_BUDGET.map((cat) => {
                const cfg = CATEGORY_ICONS[cat] || CATEGORY_ICONS.other;
                const isSelected = newCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catBtn, isSelected && { backgroundColor: cfg.bg, borderColor: cfg.color, borderWidth: 1.5 }]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <View style={[styles.catIcon, { backgroundColor: isSelected ? cfg.bg : Colors.borderLight }]}>
                      <Ionicons name={cfg.icon as any} size={16} color={isSelected ? cfg.color : Colors.textMuted} />
                    </View>
                    <Text style={[styles.catLabel, isSelected && { color: cfg.color }]}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>MONTHLY LIMIT ({userProfile.currency})</Text>
            <View style={styles.limitInput}>
              <Text style={styles.limitSymbol}>{userProfile.currencySymbol}</Text>
              <TextInput
                style={styles.limitInputField}
                value={newLimit}
                onChangeText={setNewLimit}
                placeholder="0.00"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
              />
            </View>

            <TouchableOpacity style={styles.saveModalBtn} onPress={handleAddBudget}>
              <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.saveModalBtnGrad}>
                <Text style={styles.saveModalBtnText}>Add Budget Category</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <AddTransactionModal visible={showTxModal} onClose={() => setShowTxModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 90 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 20, paddingTop: 54, paddingBottom: 16, backgroundColor: Colors.surface,
  },
  headerSub: { fontSize: 10, color: Colors.textMuted, letterSpacing: 1.5, fontWeight: '700', marginBottom: 4 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  bellBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center',
  },
  smartCard: { margin: 16, borderRadius: 20, padding: 20 },
  smartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  smartLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)', letterSpacing: 1, fontWeight: '700', marginBottom: 4 },
  smartAmount: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 6 },
  smartBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(78,222,163,0.2)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3,
  },
  smartBadgeText: { color: Colors.success, fontSize: 9, fontWeight: '700' },
  onTrackBadge: {
    backgroundColor: 'rgba(78,222,163,0.25)', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(78,222,163,0.4)',
  },
  onTrackText: { color: Colors.success, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  spendingTrendSection: { marginBottom: 16 },
  smartTrendRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  trendLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  miniChart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 50 },
  miniBar: { flex: 1, borderRadius: 3, minHeight: 6 },
  budgetProgress: {},
  budgetProgressLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginBottom: 6 },
  budgetProgressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, marginBottom: 8 },
  budgetProgressFill: { height: '100%', backgroundColor: Colors.success, borderRadius: 3 },
  budgetProgressNums: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetProgressAmt: { color: '#fff', fontSize: 14, fontWeight: '700' },
  budgetProgressOf: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  monthRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 12,
  },
  monthTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  editBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: Colors.border,
  },
  editBtnText: { color: Colors.primary, fontSize: 12, fontWeight: '600' },
  filterTabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 8 },
  filterTab: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  filterTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterTabOver: { backgroundColor: Colors.error, borderColor: Colors.error },
  filterTabText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  filterTabTextActive: { color: '#fff' },
  filterTabTextOver: { color: '#fff' },
  sortRow: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 20, marginBottom: 12,
  },
  sortText: { fontSize: 11, color: Colors.textMuted },
  budgetCard: {
    backgroundColor: Colors.surface, borderRadius: 18, padding: 16,
    marginHorizontal: 16, marginBottom: 12, ...Shadow.sm,
    borderWidth: 1, borderColor: Colors.borderLight,
  },
  budgetCardOver: { borderColor: Colors.error, borderWidth: 1.5 },
  budgetCardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  budgetIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  budgetInfo: { flex: 1 },
  budgetCategoryLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '700', letterSpacing: 1, marginBottom: 2 },
  budgetAmount: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  budgetOf: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  overBadge: {
    backgroundColor: Colors.errorLight, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  overBadgeText: { color: Colors.error, fontSize: 9, fontWeight: '800' },
  budgetBarBg: { height: 6, backgroundColor: Colors.borderLight, borderRadius: 3, marginBottom: 8 },
  budgetBarFill: { height: '100%', borderRadius: 3 },
  budgetFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetPct: { fontSize: 11, color: Colors.textMuted, fontWeight: '700' },
  budgetRemaining: { fontSize: 11, fontWeight: '700' },
  allocCard: {
    margin: 16, borderRadius: 20, padding: 20, gap: 16,
    flexDirection: 'column', alignItems: 'center',
  },
  allocCircle: {
    width: 90, height: 90, borderRadius: 45,
    borderWidth: 7, borderColor: Colors.success,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  allocPct: { color: '#fff', fontSize: 20, fontWeight: '800' },
  allocGoalText: { color: Colors.success, fontSize: 9, fontWeight: '700' },
  allocTextContent: { alignItems: 'center' },
  allocTitle: { color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  allocDesc: { color: 'rgba(255,255,255,0.7)', fontSize: 12, textAlign: 'center', lineHeight: 18, marginBottom: 14 },
  allocBtn: {
    backgroundColor: '#fff', borderRadius: 20,
    paddingHorizontal: 24, paddingVertical: 10,
  },
  allocBtnText: { color: Colors.primary, fontSize: 13, fontWeight: '700' },
  newCatBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderStyle: 'dashed', borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 16, margin: 16, padding: 20,
    backgroundColor: Colors.surface,
  },
  newCatText: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  modalSaveText: { color: Colors.primary, fontSize: 15, fontWeight: '700' },
  fieldLabel: { fontSize: 10, color: Colors.textMuted, letterSpacing: 1.5, fontWeight: '700' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catBtn: {
    width: '30%', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surface, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  catIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  catLabel: { fontSize: 10, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },
  limitInput: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  limitSymbol: { fontSize: 18, color: Colors.textSecondary, fontWeight: '300' },
  limitInputField: { flex: 1, fontSize: 20, color: Colors.textPrimary, fontWeight: '600' },
  saveModalBtn: { borderRadius: BorderRadius.lg, overflow: 'hidden' },
  saveModalBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  saveModalBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
