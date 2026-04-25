import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, StatusBar, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, FontSizes, Shadow } from '../constants/theme';
import { CATEGORY_ICONS } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatCurrency } from '../utils/currency';
import { formatDisplayDate } from '../utils/dateUtils';
import { Transaction } from '../types';
import AddTransactionModal from '../components/transactions/AddTransactionModal';

type FilterType = 'all' | 'income' | 'expense';

export default function LedgerScreen() {
  const { transactions, deleteTransaction, userProfile, getTotalIncome, getTotalExpenses } = useFinanceStore();
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const currency = userProfile.currency;

  const filtered = transactions.filter((tx) => {
    const matchesFilter = filter === 'all' || tx.type === filter;
    const matchesSearch =
      !search ||
      tx.title.toLowerCase().includes(search.toLowerCase()) ||
      tx.category.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  function handleDelete(id: string) {
    Alert.alert('Delete Transaction', 'Are you sure you want to delete this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTransaction(id) },
    ]);
  }

  const totalIncome = getTotalIncome();
  const totalExpenses = getTotalExpenses();

  function renderItem({ item: tx }: { item: Transaction }) {
    const cat = CATEGORY_ICONS[tx.category] || CATEGORY_ICONS.other;
    return (
      <View style={styles.txCard}>
        <View style={[styles.txIcon, { backgroundColor: cat.bg }]}>
          <Ionicons name={cat.icon as any} size={20} color={cat.color} />
        </View>
        <View style={styles.txBody}>
          <Text style={styles.txTitle}>{tx.title}</Text>
          <Text style={styles.txMeta}>
            {tx.category.toUpperCase()} • {formatDisplayDate(tx.date)}
            {tx.recurringInterval ? ` • ${tx.recurringInterval}` : ''}
          </Text>
        </View>
        <View style={styles.txRight}>
          <Text style={[styles.txAmount, { color: tx.type === 'income' ? Colors.successDark : Colors.error }]}>
            {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
          </Text>
          <TouchableOpacity onPress={() => handleDelete(tx.id)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={14} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSub}>FinLock</Text>
          <Text style={styles.headerTitle}>Recent Ledger</Text>
        </View>
        <TouchableOpacity style={styles.bellBtn}>
          <Ionicons name="notifications-outline" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Summary Row */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: Colors.successLight }]}>
          <Text style={styles.summaryLabel}>Income</Text>
          <Text style={[styles.summaryAmount, { color: Colors.successDark }]}>+{formatCurrency(totalIncome, currency)}</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: Colors.errorLight }]}>
          <Text style={styles.summaryLabel}>Expenses</Text>
          <Text style={[styles.summaryAmount, { color: Colors.error }]}>-{formatCurrency(totalExpenses, currency)}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search transactions..."
            placeholderTextColor={Colors.textMuted}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['all', 'income', 'expense'] as FilterType[]).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={{ flex: 1 }} />
        <Text style={styles.countText}>{filtered.length} items</Text>
      </View>

      {/* Transaction List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No transactions</Text>
            <Text style={styles.emptySubtitle}>Add your first transaction using the + button</Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowAddModal(true)}>
        <View style={styles.fabInner}>
          <Ionicons name="add" size={26} color="#fff" />
        </View>
      </TouchableOpacity>

      <AddTransactionModal visible={showAddModal} onClose={() => setShowAddModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 20, paddingTop: 54, paddingBottom: 16,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerSub: { fontSize: 12, color: Colors.primary, fontWeight: '700', marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  bellBtn: {
    width: 36, height: 36, borderRadius: 18, marginTop: 4,
    backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center',
  },
  summaryRow: {
    flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 14,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  summaryCard: { flex: 1, borderRadius: 12, padding: 12 },
  summaryLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600', marginBottom: 4 },
  summaryAmount: { fontSize: 16, fontWeight: '800' },
  searchRow: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: Colors.surface },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.background, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  filterRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 20, paddingVertical: 10,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  filterBtn: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: BorderRadius.full,
    backgroundColor: Colors.borderLight,
  },
  filterBtnActive: { backgroundColor: Colors.primary },
  filterText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  filterTextActive: { color: '#fff' },
  countText: { fontSize: 11, color: Colors.textMuted },
  listContent: { padding: 20, paddingBottom: 90, gap: 10 },
  txCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surface, borderRadius: 16, padding: 14,
    ...Shadow.sm, borderWidth: 1, borderColor: Colors.borderLight,
  },
  txIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  txBody: { flex: 1 },
  txTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  txMeta: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  txRight: { alignItems: 'flex-end', gap: 4 },
  txAmount: { fontSize: 14, fontWeight: '700' },
  deleteBtn: { padding: 4 },
  empty: { paddingTop: 60, alignItems: 'center', gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textSecondary },
  emptySubtitle: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: 40 },
  fab: { position: 'absolute', bottom: 80, right: 20, ...Shadow.lg },
  fabInner: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
});
