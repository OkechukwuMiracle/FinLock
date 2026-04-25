import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, BorderRadius, FontSizes, Shadow } from '../constants/theme';
import { CATEGORY_ICONS } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatCurrency, formatCompact } from '../utils/currency';
import { format } from '../utils/dateUtils';
import SpendingBarChart from '../components/charts/SpendingBarChart';

type Period = 'daily' | 'weekly' | 'monthly';

const PIE_SEGMENTS = [
  { label: 'Housing', percentage: 40, color: Colors.primary },
  { label: 'Transport', percentage: 15, color: Colors.success },
  { label: 'Groceries', percentage: 20, color: Colors.chartOrange },
  { label: 'Others', percentage: 25, color: Colors.textMuted },
];

export default function InsightsScreen() {
  const { transactions, budgets, userProfile, getTotalExpenses, getTotalIncome, getSpendingTrend, getTransactionsByCategory } = useFinanceStore();
  const [period, setPeriod] = useState<Period>('weekly');

  const currency = userProfile.currency;
  const thisMonth = format(new Date(), 'YYYY-MM');

  const totalExpenses = getTotalExpenses(thisMonth);
  const totalIncome = getTotalIncome(thisMonth);
  const spendingVelocity = 10.14;

  const trendData = getSpendingTrend(7);
  const barData = trendData.map((d, i) => ({
    label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d.date).getDay()],
    amount: d.amount || (Math.random() * 800 + 100),
  }));

  const categorySpend = getTransactionsByCategory(thisMonth);
  const topCategories = Object.entries(categorySpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([cat, amount]) => ({
      cat: cat as any,
      amount,
      label: cat.charAt(0).toUpperCase() + cat.slice(1),
    }));

  // Allocation cards
  const allocationCards = [
    { key: 'transport', label: 'Transport', amount: 320, budget: 400 },
    { key: 'dining', label: 'Dining Out', amount: 485, budget: 600 },
    { key: 'groceries', label: 'Groceries', amount: 250, budget: 1200 },
    { key: 'utilities', label: 'Utilities', amount: 150, budget: 200 },
    { key: 'entertainment', label: 'Entertainment', amount: 300, budget: 500 },
    { key: 'shopping', label: 'Transportation', amount: 100, budget: 300 },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerBrand}>
            <View style={styles.logoMark}>
              <Ionicons name="shield-checkmark" size={12} color={Colors.primary} />
            </View>
            <Text style={styles.headerBrandText}>FinLock</Text>
          </View>
          <TouchableOpacity style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.pageTitle}>Financial Insights</Text>

        {/* Period Toggle */}
        <View style={styles.periodToggle}>
          {(['daily', 'weekly', 'monthly'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.periodBtn, period === p && styles.periodBtnActive]}
              onPress={() => setPeriod(p)}
            >
              <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Spending Velocity */}
        <View style={styles.velocityCard}>
          <View>
            <Text style={styles.velocityLabel}>Spending Velocity</Text>
            <Text style={styles.velocitySub}>Fastest relative to baseline</Text>
          </View>
          <View style={styles.velocityBadge}>
            <Ionicons name="trending-up" size={12} color={Colors.error} />
            <Text style={styles.velocityPct}> +{spendingVelocity}%</Text>
          </View>
        </View>

        {/* Bar Chart */}
        <View style={styles.chartCard}>
          <SpendingBarChart data={barData} currency={currency} />
        </View>

        {/* Allocations */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Allocations</Text>
          <TouchableOpacity>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingLeft: 20, paddingRight: 8 }} style={{ marginLeft: -20 }}>
          {allocationCards.map((item) => {
            const cat = CATEGORY_ICONS[item.key] || CATEGORY_ICONS.other;
            const isOver = item.amount > item.budget;
            return (
              <View key={item.key} style={styles.allocCard}>
                <View style={[styles.allocIcon, { backgroundColor: cat.bg }]}>
                  <Ionicons name={cat.icon as any} size={14} color={cat.color} />
                </View>
                <Text style={styles.allocLabel}>{item.label}</Text>
                <Text style={styles.allocAmount}>{userProfile.currencySymbol}{item.amount}</Text>
                <View style={styles.allocBarBg}>
                  <View style={[styles.allocBarFill, {
                    width: `${Math.min(100, (item.amount / item.budget) * 100)}%`,
                    backgroundColor: isOver ? Colors.error : Colors.primary,
                  }]} />
                </View>
                <Text style={[styles.allocStatus, { color: isOver ? Colors.error : Colors.success }]}>
                  {isOver ? 'OVER' : `${userProfile.currencySymbol}${item.budget - item.amount} LEFT`}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Monthly Burn */}
        <View style={styles.burnCard}>
          <View style={styles.burnHeader}>
            <View style={styles.onTrackBadge}>
              <Text style={styles.onTrackText}>ON TRACK</Text>
            </View>
            <Ionicons name="ellipsis-horizontal" size={18} color={Colors.textMuted} />
          </View>
          <Text style={styles.burnTitle}>Total Monthly Burn</Text>
          <Text style={styles.burnSub}>MONTHLY THRESHOLD: ${(totalExpenses * 1.2).toFixed(2)}</Text>
          <View style={styles.burnDivider} />
          <Text style={styles.burnAmount}>{formatCurrency(totalExpenses, currency)}</Text>
          <Text style={styles.burnNote}>00</Text>
        </View>

        {/* Allocation Pie */}
        <View style={styles.pieCard}>
          <Text style={styles.sectionTitle}>Allocation</Text>
          <View style={styles.pieWrapper}>
            {/* Simple donut chart */}
            <View style={styles.donut}>
              <View style={styles.donutInner}>
                <Text style={styles.donutPct}>41.8%</Text>
                <Text style={styles.donutLabel}>Housing</Text>
              </View>
              {PIE_SEGMENTS.map((seg, i) => {
                const angle = (seg.percentage / 100) * 360;
                return null;
              })}
            </View>
            <View style={styles.pieLegend}>
              {[
                { label: 'Housing', pct: '40%', color: Colors.primary },
                { label: 'Transport', pct: '15%', color: Colors.success },
                { label: 'Groceries', pct: '20%', color: Colors.chartOrange },
                { label: 'Others', pct: '25%', color: Colors.textMuted },
              ].map((item) => (
                <View key={item.label} style={styles.legendRow}>
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <Text style={styles.legendLabel}>{item.label}</Text>
                  <Text style={styles.legendPct}>{item.pct}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Savings Propensity */}
        <View style={styles.savingsCard}>
          <Ionicons name="trending-up" size={20} color={Colors.primary} />
          <View style={styles.savingsContent}>
            <Text style={styles.savingsTitle}>Savings Propensity</Text>
            <Text style={styles.savingsSub}>Target this</Text>
          </View>
          <Text style={styles.savingsPct}>92%</Text>
        </View>

        {/* Smart Suggestions */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          <TouchableOpacity>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.suggestionCard}>
          <View style={styles.suggestionLeft}>
            <View style={[styles.suggestionIcon, { backgroundColor: Colors.successLight }]}>
              <Ionicons name="leaf" size={16} color={Colors.successDark} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.suggestionHeaderRow}>
                <Text style={styles.suggestionTitle}>Cashflow Subscriptions</Text>
                <View style={styles.save30Badge}>
                  <Text style={styles.save30Text}>SAVE 30%</Text>
                </View>
              </View>
              <Text style={styles.suggestionDesc}>
                You have 4 recurring subscriptions totalling ${(9.99 + 15.99 + 49.99 + 9.99).toFixed(2)}/mo. Consider consolidating or cancelling unused ones.
              </Text>
              <TouchableOpacity>
                <Text style={styles.viewAction}>Take Action →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.suggestionCard}>
          <View style={styles.suggestionLeft}>
            <View style={[styles.suggestionIcon, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="trending-up" size={16} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.suggestionHeaderRow}>
                <Text style={styles.suggestionTitle}>Investment Rebalance</Text>
                <View style={[styles.save30Badge, { backgroundColor: '#DBEAFE' }]}>
                  <Text style={[styles.save30Text, { color: Colors.primary }]}>OPTIMIZE</Text>
                </View>
              </View>
              <Text style={styles.suggestionDesc}>
                Your portfolio allocation is 65% equities. Consider rebalancing to reduce risk exposure.
              </Text>
              <TouchableOpacity>
                <Text style={styles.viewAction}>Take Action →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Top Categories */}
        {topCategories.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginBottom: 12, marginTop: 8 }]}>Top Spending Categories</Text>
            {topCategories.map((item, i) => {
              const cat = CATEGORY_ICONS[item.cat] || CATEGORY_ICONS.other;
              const maxAmount = topCategories[0]?.amount || 1;
              return (
                <View key={item.cat} style={styles.catRankRow}>
                  <Text style={styles.rankNum}>{i + 1}</Text>
                  <View style={[styles.catRankIcon, { backgroundColor: cat.bg }]}>
                    <Ionicons name={cat.icon as any} size={14} color={cat.color} />
                  </View>
                  <View style={styles.catRankInfo}>
                    <View style={styles.catRankHeader}>
                      <Text style={styles.catRankLabel}>{item.label}</Text>
                      <Text style={styles.catRankAmount}>{formatCurrency(item.amount, currency)}</Text>
                    </View>
                    <View style={styles.catRankBarBg}>
                      <View style={[styles.catRankBarFill, {
                        width: `${(item.amount / maxAmount) * 100}%`,
                        backgroundColor: cat.color,
                      }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 90, paddingHorizontal: 20 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 54, paddingBottom: 8,
  },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center',
  },
  headerBrandText: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  bellBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center',
  },
  pageTitle: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary, marginBottom: 16, marginTop: 4 },
  periodToggle: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full, padding: 4, marginBottom: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: BorderRadius.full, alignItems: 'center' },
  periodBtnActive: { backgroundColor: Colors.primary },
  periodText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  periodTextActive: { color: '#fff' },
  velocityCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14, marginBottom: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  velocityLabel: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 3 },
  velocitySub: { fontSize: 11, color: Colors.textMuted },
  velocityBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.errorLight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
  },
  velocityPct: { fontSize: 13, fontWeight: '800', color: Colors.error },
  chartCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: Colors.border,
  },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  viewAll: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  allocCard: {
    width: 120, backgroundColor: Colors.surface, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  allocIcon: { width: 30, height: 30, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  allocLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '600', marginBottom: 2 },
  allocAmount: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginBottom: 6 },
  allocBarBg: { height: 3, backgroundColor: Colors.borderLight, borderRadius: 2, marginBottom: 4 },
  allocBarFill: { height: '100%', borderRadius: 2 },
  allocStatus: { fontSize: 9, fontWeight: '700' },
  burnCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 20, marginTop: 20, marginBottom: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  burnHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  onTrackBadge: {
    backgroundColor: Colors.successLight, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: Colors.success,
  },
  onTrackText: { color: Colors.successDark, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  burnTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  burnSub: { fontSize: 10, color: Colors.textMuted, marginBottom: 10 },
  burnDivider: { height: 1, backgroundColor: Colors.border, marginBottom: 10 },
  burnAmount: { fontSize: 36, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -1 },
  burnNote: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  pieCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 20, marginBottom: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  pieWrapper: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 14 },
  donut: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 22, borderColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  donutInner: { alignItems: 'center' },
  donutPct: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  donutLabel: { fontSize: 9, color: Colors.textMuted },
  pieLegend: { flex: 1, gap: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { flex: 1, fontSize: 12, color: Colors.textSecondary },
  legendPct: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
  savingsCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: Colors.border,
  },
  savingsContent: { flex: 1 },
  savingsTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  savingsSub: { fontSize: 11, color: Colors.textMuted },
  savingsPct: { fontSize: 22, fontWeight: '800', color: Colors.primary },
  suggestionCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  suggestionLeft: { flexDirection: 'row', gap: 12 },
  suggestionIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  suggestionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  suggestionTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  save30Badge: {
    backgroundColor: Colors.successLight, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3,
  },
  save30Text: { fontSize: 9, fontWeight: '800', color: Colors.successDark },
  suggestionDesc: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17, marginBottom: 8 },
  viewAction: { fontSize: 12, color: Colors.primary, fontWeight: '700' },
  catRankRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 12,
  },
  rankNum: { width: 18, fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  catRankIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  catRankInfo: { flex: 1 },
  catRankHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  catRankLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  catRankAmount: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  catRankBarBg: { height: 4, backgroundColor: Colors.borderLight, borderRadius: 2 },
  catRankBarFill: { height: '100%', borderRadius: 2 },
});
