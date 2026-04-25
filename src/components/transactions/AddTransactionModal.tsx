import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  ScrollView, TextInput, Switch, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, BorderRadius, FontSizes, Spacing } from '../../constants/theme';
import { CATEGORY_ICONS } from '../../constants/theme';
import { useFinanceStore } from '../../store/useFinanceStore';
import { TransactionCategory, RecurringInterval } from '../../types';
import { format } from '../../utils/dateUtils';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const CATEGORIES: TransactionCategory[] = [
  'food', 'travel', 'beauty', 'shopping', 'home', 'utilities',
  'entertainment', 'transport', 'health', 'education', 'groceries', 'other',
];

const INCOME_CATEGORIES: TransactionCategory[] = [
  'salary', 'investment', 'other',
];

const NUMPAD_KEYS = [
  '1', '2', '3',
  '4', '5', '6',
  '7', '8', '9',
  '.', '0', '⌫',
];

export default function AddTransactionModal({ visible, onClose }: Props) {
  const { addTransaction, userProfile } = useFinanceStore();
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amountStr, setAmountStr] = useState('0');
  const [selectedCategory, setSelectedCategory] = useState<TransactionCategory>('food');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(format(new Date(), 'YYYY-MM-DD'));
  const [recurring, setRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [showNumpad, setShowNumpad] = useState(false);

  const symbol = userProfile.currencySymbol;

  function handleNumpad(key: string) {
    if (key === '⌫') {
      setAmountStr((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
    } else if (key === '.') {
      if (!amountStr.includes('.')) setAmountStr((prev) => prev + '.');
    } else {
      setAmountStr((prev) => {
        if (prev === '0') return key;
        if (prev.includes('.') && prev.split('.')[1]?.length >= 2) return prev;
        return prev + key;
      });
    }
  }

  function handleSave() {
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }
    const txTitle = title.trim() || selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1);
    addTransaction({
      type,
      amount,
      category: selectedCategory,
      title: txTitle,
      notes,
      date: new Date(date).toISOString(),
      recurringInterval: recurring ? recurringInterval : null,
    });
    resetForm();
    onClose();
  }

  function resetForm() {
    setType('expense');
    setAmountStr('0');
    setSelectedCategory('food');
    setTitle('');
    setNotes('');
    setDate(format(new Date(), 'YYYY-MM-DD'));
    setRecurring(false);
    setShowNumpad(false);
  }

  const cats = type === 'income' ? INCOME_CATEGORIES : CATEGORIES;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Transaction</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Type Toggle */}
        <View style={styles.typeToggle}>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]}
            onPress={() => { setType('expense'); setSelectedCategory('food'); }}
          >
            <Text style={[styles.typeBtnText, type === 'expense' && styles.typeBtnTextActive]}>Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'income' && styles.typeBtnActive]}
            onPress={() => { setType('income'); setSelectedCategory('salary'); }}
          >
            <Text style={[styles.typeBtnText, type === 'income' && styles.typeBtnTextActive]}>Income</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Amount */}
          <TouchableOpacity style={styles.amountArea} onPress={() => setShowNumpad(!showNumpad)}>
            <Text style={styles.amountLabel}>AMOUNT</Text>
            <View style={styles.amountRow}>
              <Text style={styles.currencySymbol}>{symbol}</Text>
              <Text style={styles.amountText}>
                {parseFloat(amountStr) === 0 ? '0.00' : parseFloat(amountStr).toFixed(2)}
              </Text>
              {showNumpad ? (
                <View style={styles.usdBadge}>
                  <Text style={styles.usdText}>{userProfile.currency}</Text>
                </View>
              ) : (
                <View style={[styles.usdBadge, { backgroundColor: Colors.primaryLight }]}>
                  <Text style={[styles.usdText, { color: '#fff' }]}>{userProfile.currency}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Categories */}
          <Text style={styles.fieldLabel}>CATEGORY</Text>
          <View style={styles.catGrid}>
            {cats.map((cat) => {
              const cfg = CATEGORY_ICONS[cat] || CATEGORY_ICONS.other;
              const isSelected = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catBtn, isSelected && { backgroundColor: cfg.bg, borderColor: cfg.color, borderWidth: 1.5 }]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <View style={[styles.catIcon, { backgroundColor: isSelected ? cfg.bg : Colors.borderLight }]}>
                    <Ionicons name={cfg.icon as any} size={18} color={isSelected ? cfg.color : Colors.textMuted} />
                  </View>
                  <Text style={[styles.catLabel, isSelected && { color: cfg.color, fontWeight: '700' }]}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Date */}
          <Text style={styles.fieldLabel}>DATE</Text>
          <View style={styles.inputRow}>
            <Ionicons name="calendar-outline" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Title */}
          <Text style={styles.fieldLabel}>TITLE</Text>
          <View style={styles.inputRow}>
            <Ionicons name="pencil-outline" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="What was this for?"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Notes */}
          <Text style={styles.fieldLabel}>NOTES</Text>
          <View style={[styles.inputRow, { alignItems: 'flex-start' }]}>
            <Ionicons name="document-text-outline" size={16} color={Colors.textMuted} style={{ marginTop: 2 }} />
            <TextInput
              style={[styles.input, { minHeight: 50 }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Additional notes..."
              placeholderTextColor={Colors.textMuted}
              multiline
            />
          </View>

          {/* Recurring */}
          <View style={styles.recurringRow}>
            <View style={styles.recurringLeft}>
              <Ionicons name="repeat" size={18} color={Colors.primary} />
              <Text style={styles.recurringLabel}>Recurring Transaction</Text>
            </View>
            <Switch
              value={recurring}
              onValueChange={setRecurring}
              trackColor={{ false: Colors.borderLight, true: Colors.primary }}
              thumbColor="#fff"
            />
          </View>

          {recurring && (
            <View style={styles.intervalRow}>
              {(['daily', 'weekly', 'monthly'] as const).map((interval) => (
                <TouchableOpacity
                  key={interval}
                  style={[styles.intervalBtn, recurringInterval === interval && styles.intervalBtnActive]}
                  onPress={() => setRecurringInterval(interval)}
                >
                  <Text style={[styles.intervalText, recurringInterval === interval && styles.intervalTextActive]}>
                    {interval.charAt(0).toUpperCase() + interval.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Numpad */}
        {showNumpad && (
          <View style={styles.numpad}>
            {NUMPAD_KEYS.map((key) => (
              <TouchableOpacity key={key} style={styles.numKey} onPress={() => handleNumpad(key)}>
                {key === '⌫'
                  ? <Ionicons name="backspace-outline" size={20} color={Colors.textPrimary} />
                  : <Text style={styles.numKeyText}>{key}</Text>
                }
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Save Button */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.saveBtnGrad}>
            <Ionicons name="checkmark-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.saveBtnText}>Save Transaction</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  typeToggle: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  typeBtn: {
    flex: 1, paddingVertical: 14, alignItems: 'center',
    borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  typeBtnActive: { borderBottomColor: Colors.primary },
  typeBtnText: { fontSize: 14, fontWeight: '600', color: Colors.textMuted },
  typeBtnTextActive: { color: Colors.primary },
  scrollContent: { padding: 20, paddingBottom: 20 },
  amountArea: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 20,
    borderWidth: 1, borderColor: Colors.border,
  },
  amountLabel: { fontSize: 10, color: Colors.textMuted, letterSpacing: 1.5, fontWeight: '700', marginBottom: 8 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  currencySymbol: { fontSize: 28, fontWeight: '300', color: Colors.textSecondary },
  amountText: { fontSize: 52, fontWeight: '200', color: Colors.textPrimary, letterSpacing: -1 },
  usdBadge: {
    backgroundColor: Colors.borderLight, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4, marginLeft: 8, alignSelf: 'flex-start', marginTop: 10,
  },
  usdText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  fieldLabel: { fontSize: 10, color: Colors.textMuted, letterSpacing: 1.5, fontWeight: '700', marginBottom: 8 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  catBtn: {
    width: '30%', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surface, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  catIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  catLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 16,
  },
  input: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  recurringRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 10,
  },
  recurringLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recurringLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  intervalRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  intervalBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
    backgroundColor: Colors.borderLight, borderWidth: 1, borderColor: Colors.border,
  },
  intervalBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  intervalText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  intervalTextActive: { color: '#fff' },
  numpad: {
    flexDirection: 'row', flexWrap: 'wrap',
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  numKey: {
    width: '33.33%', height: 56, justifyContent: 'center', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  numKeyText: { fontSize: 20, fontWeight: '400', color: Colors.textPrimary },
  saveBtn: { margin: 16, marginTop: 4, borderRadius: BorderRadius.lg, overflow: 'hidden' },
  saveBtnGrad: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: 18,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
