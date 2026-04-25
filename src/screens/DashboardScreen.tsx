import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, StatusBar, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSizes, Spacing, BorderRadius, Shadow } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatCurrency } from '../utils/currency';
import { formatDisplayDate } from '../utils/dateUtils';
import { CATEGORY_ICONS } from '../constants/theme';
import SpendingTrendChart from '../components/charts/SpendingTrendChart';
import AddTransactionModal from '../components/transactions/AddTransactionModal';

const { width } = Dimensions.get('window');

const ALLOCATION_ITEMS = [
  { key: 'transport', label: 'Transport', amount: 320, budget: 400 },
  { key: 'dining', label: 'Dining Out', amount: 485, budget: 600 },
  { key: 'groceries', label: 'Groceries', amount: 250, budget: 1200 },
  { key: 'entertainment', label: 'Entertainment', amount: 100, budget: 500 },
];

export default function DashboardScreen() {
  const { transactions, userProfile, getTotalBalance, getSpendingTrend } = useFinanceStore();
  const [showAddModal, setShowAddModal] = useState(false);

  const balance = getTotalBalance();
  const trendData = getSpendingTrend(14);
  const recentTx = transactions.slice(0, 4);

  const currency = userProfile.currency;
  const symbol = userProfile.currencySymbol;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <LinearGradient colors={[Colors.primaryDark, Colors.primary]} style={styles.headerGrad}>
          <View style={styles.headerTop}>
            <View style={styles.brandRow}>
              <View style={styles.logoMark}>
                <Ionicons name="shield-checkmark" size={14} color="#fff" />
              </View>
              <Text style={styles.brandName}>FinLock</Text>
            </View>
            <TouchableOpacity style={styles.bellBtn}>
              <Ionicons name="notifications-outline" size={20} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          </View>

          {/* Balance Card */}
          <View style={styles.balanceCard}>
            <View style={styles.balanceCardHeader}>
              <Text style={styles.balanceLabel}>LIQUID WEALTH PORTFOLIO</Text>
              <View style={styles.changeBadge}>
                <Ionicons name="trending-up" size={10} color={Colors.success} />
                <Text style={styles.changeText}> +1.8%</Text>
              </View>
            </View>
            <Text style={styles.balanceAmount}>{formatCurrency(balance, currency)}</Text>
            <Text style={styles.balanceSub}>Market valuation as of today</Text>
            <View style={styles.balanceActions}>
              <TouchableOpacity style={styles.balanceBtn}>
                <Text style={styles.balanceBtnText}>DEPOSIT</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.balanceBtn, styles.balanceBtnOutline]}>
                <Text style={[styles.balanceBtnText, { color: 'rgba(255,255,255,0.85)' }]}>WITHDRAW</Text>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Allocations */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Allocations</Text>
            <TouchableOpacity>
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.allocScroll} contentContainerStyle={{ gap: 10, paddingRight: 20 }}>
            {ALLOCATION_ITEMS.map((item) => {
              const cat = CATEGORY_ICONS[item.key] || CATEGORY_ICONS.other;
              const pct = Math.min((item.amount / item.budget) * 100, 100);
              const isOver = item.amount > item.budget;
              return (
                <View key={item.key} style={styles.allocCard}>
                  <View style={[styles.allocIcon, { backgroundColor: cat.bg }]}>
                    <Ionicons name={cat.icon as any} size={16} color={cat.color} />
                  </View>
                  <Text style={styles.allocLabel}>{item.label}</Text>
                  <Text style={styles.allocAmount}>{symbol}{item.amount}</Text>
                  <View style={styles.allocBar}>
                    <View style={[
                      styles.allocBarFill,
                      { width: `${pct}%`, backgroundColor: isOver ? Colors.error : Colors.primary }
                    ]} />
                  </View>
                  <Text style={[styles.allocLeft, { color: isOver ? Colors.error : Colors.success }]}>
                    {isOver ? `${symbol}${item.amount - item.budget} OVER` : `${symbol}${item.budget - item.amount} LEFT`}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          {/* Spending Trend */}
          <View style={[styles.sectionRow, { marginTop: 8 }]}>
            <Text style={styles.sectionTitle}>Spending Trend</Text>
            <Text style={styles.trendDateRange}>Oct 1 - Oct 14, 2024</Text>
          </View>
          <View style={styles.chartCard}>
            <SpendingTrendChart data={trendData} currency={currency} />
          </View>

          {/* Savings */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Savings</Text>
          </View>
          <View style={styles.savingsCard}>
            {[
              { label: 'Investments', pct: 65, color: Colors.primary },
              { label: 'Cash Savings', pct: 25, color: Colors.success },
              { label: 'Crypto Vault', pct: 10, color: Colors.textMuted },
            ].map((item) => (
              <View key={item.label} style={styles.savingsRow}>
                <Text style={styles.savingsLabel}>{item.label}</Text>
                <View style={styles.savingsBarBg}>
                  <View style={[styles.savingsBarFill, { width: `${item.pct}%`, backgroundColor: item.color }]} />
                </View>
                <Text style={[styles.savingsPct, { color: item.color }]}>{item.pct}%</Text>
              </View>
            ))}
          </View>

          {/* Recent Ledger */}
          <View style={[styles.sectionRow, { marginTop: 8 }]}>
            <Text style={styles.sectionTitle}>Recent Ledger</Text>
            <TouchableOpacity>
              <Text style={styles.viewAll}>VIEW ALL</Text>
            </TouchableOpacity>
          </View>

          {recentTx.map((tx) => {
            const cat = CATEGORY_ICONS[tx.category] || CATEGORY_ICONS.other;
            return (
              <View key={tx.id} style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: cat.bg }]}>
                  <Ionicons name={cat.icon as any} size={18} color={cat.color} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txCategory}>{tx.category.toUpperCase()} • {formatDisplayDate(tx.date)}</Text>
                </View>
                <Text style={[styles.txAmount, { color: tx.type === 'income' ? Colors.successDark : Colors.error }]}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowAddModal(true)}>
        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.fabGrad}>
          <Ionicons name="add" size={26} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      <AddTransactionModal visible={showAddModal} onClose={() => setShowAddModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 90 },
  headerGrad: { paddingTop: 52, paddingHorizontal: 20, paddingBottom: 24 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center',
  },
  brandName: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.5 },
  bellBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center',
  },
  balanceCard: {
    backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20,
    padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  balanceCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  balanceLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  changeBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(78,222,163,0.2)', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  changeText: { color: Colors.success, fontSize: 10, fontWeight: '700' },
  balanceAmount: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -0.5, marginBottom: 4 },
  balanceSub: { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 16 },
  balanceActions: { flexDirection: 'row', gap: 10 },
  balanceBtn: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: BorderRadius.md, paddingVertical: 10, alignItems: 'center',
  },
  balanceBtnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  balanceBtnText: { color: '#fff', fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  body: { padding: 20 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  viewAll: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  trendDateRange: { fontSize: 11, color: Colors.textMuted },
  allocScroll: { marginLeft: -20, paddingLeft: 20, marginBottom: 20 },
  allocCard: {
    width: 130, backgroundColor: Colors.surface, borderRadius: 16,
    padding: 14, ...Shadow.md, borderWidth: 1, borderColor: Colors.borderLight,
  },
  allocIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  allocLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '600', marginBottom: 2 },
  allocAmount: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, marginBottom: 8 },
  allocBar: { height: 4, backgroundColor: Colors.borderLight, borderRadius: 2, marginBottom: 4 },
  allocBarFill: { height: '100%', borderRadius: 2 },
  allocLeft: { fontSize: 10, fontWeight: '700' },
  chartCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16,
    marginBottom: 20, ...Shadow.sm, borderWidth: 1, borderColor: Colors.borderLight,
  },
  savingsCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16,
    marginBottom: 20, ...Shadow.sm, borderWidth: 1, borderColor: Colors.borderLight, gap: 14,
  },
  savingsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  savingsLabel: { fontSize: 12, color: Colors.textSecondary, width: 90, fontWeight: '500' },
  savingsBarBg: { flex: 1, height: 6, backgroundColor: Colors.borderLight, borderRadius: 3 },
  savingsBarFill: { height: '100%', borderRadius: 3 },
  savingsPct: { fontSize: 12, fontWeight: '700', width: 32, textAlign: 'right' },
  txRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14, marginBottom: 10,
    ...Shadow.sm, borderWidth: 1, borderColor: Colors.borderLight,
  },
  txIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 3 },
  txCategory: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  txAmount: { fontSize: 14, fontWeight: '700' },
  fab: { position: 'absolute', bottom: 80, right: 20, borderRadius: 30, overflow: 'hidden', ...Shadow.lg },
  fabGrad: { width: 56, height: 56, justifyContent: 'center', alignItems: 'center' },
});
