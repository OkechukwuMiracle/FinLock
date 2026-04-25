import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, StatusBar, Modal, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, BorderRadius, FontSizes, Shadow } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';
import { exportToCSV, exportToPDF } from '../utils/exportData';
import { AVAILABLE_CURRENCIES } from '../utils/currency';

interface SettingItem {
  icon: string;
  iconBg: string;
  iconColor: string;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (val: boolean) => void;
  badge?: string;
  badgeColor?: string;
}

export default function SettingsScreen() {
  const { userProfile, updateUserProfile, transactions, budgets, setAuthenticated } = useFinanceStore();
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState(userProfile.name);
  const [exporting, setExporting] = useState(false);

  function handleExportCSV() {
    setExporting(true);
    exportToCSV(transactions, userProfile.currency)
      .then(() => Alert.alert('Success', 'Transactions exported as CSV'))
      .catch(() => Alert.alert('Error', 'Failed to export CSV'))
      .finally(() => setExporting(false));
  }

  function handleExportPDF() {
    setExporting(true);
    exportToPDF(transactions, budgets, userProfile.currency)
      .then(() => Alert.alert('Success', 'Financial report exported as PDF'))
      .catch(() => Alert.alert('Error', 'Failed to export PDF'))
      .finally(() => setExporting(false));
  }

  function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: () => setAuthenticated(false),
      },
    ]);
  }

  const accountSection: SettingItem[] = [
    {
      icon: 'card',
      iconBg: '#DBEAFE',
      iconColor: Colors.primary,
      label: 'Default Account',
      subtitle: 'Main Savings',
      onPress: () => {},
    },
    {
      icon: 'star',
      iconBg: '#FEF3C7',
      iconColor: Colors.chartOrange,
      label: 'Upgrade to Sovereign Premium',
      subtitle: 'Unlock all features',
      badge: userProfile.isPremium ? 'ACTIVE' : 'UPGRADE',
      badgeColor: userProfile.isPremium ? Colors.successDark : Colors.primary,
      onPress: () => {},
    },
  ];

  const securitySection: SettingItem[] = [
    {
      icon: 'finger-print',
      iconBg: '#EDE9FE',
      iconColor: '#8B5CF6',
      label: 'Biometrics',
      subtitle: 'FaceID/TouchID Enabled',
      toggle: true,
      toggleValue: userProfile.biometricsEnabled,
      onToggle: (v) => updateUserProfile({ biometricsEnabled: v }),
    },
    {
      icon: 'keypad',
      iconBg: '#CCFBF1',
      iconColor: '#14B8A6',
      label: 'Security PIN',
      subtitle: 'Last updated 1 hour ago',
      onPress: () => Alert.alert('Security PIN', 'PIN management coming soon.'),
    },
    {
      icon: 'shield-checkmark',
      iconBg: '#FCE7F3',
      iconColor: '#EC4899',
      label: 'Two-Factor Authentication',
      subtitle: 'Last verified 2 hours ago',
      toggle: true,
      toggleValue: userProfile.twoFactorEnabled,
      onToggle: (v) => updateUserProfile({ twoFactorEnabled: v }),
    },
  ];

  const dataSection: SettingItem[] = [
    {
      icon: 'download',
      iconBg: '#E0F2FE',
      iconColor: '#0EA5E9',
      label: 'Export Data',
      subtitle: 'CSV, PDF or JSON',
      onPress: () => Alert.alert(
        'Export Data',
        'Choose export format',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Export CSV', onPress: handleExportCSV },
          { text: 'Export PDF', onPress: handleExportPDF },
        ]
      ),
    },
    {
      icon: 'cloud-upload',
      iconBg: '#DCFCE7',
      iconColor: Colors.successDark,
      label: 'Cloud Backup',
      subtitle: 'Unavailable',
      onPress: () => Alert.alert('Cloud Backup', 'Cloud backup is a premium feature.'),
    },
    {
      icon: 'analytics',
      iconBg: '#FEF3C7',
      iconColor: Colors.chartOrange,
      label: 'User Analytics',
      subtitle: 'Collect anonymized data',
      toggle: true,
      toggleValue: userProfile.analyticsEnabled,
      onToggle: (v) => updateUserProfile({ analyticsEnabled: v }),
    },
    {
      icon: 'document-text',
      iconBg: '#F3F4F6',
      iconColor: Colors.textSecondary,
      label: 'Custom Reports',
      subtitle: 'Generate custom reports via export',
      onPress: handleExportPDF,
    },
  ];

  const prefSection: SettingItem[] = [
    {
      icon: 'cash',
      iconBg: '#DCFCE7',
      iconColor: Colors.successDark,
      label: 'Currency',
      subtitle: userProfile.currency,
      onPress: () => setShowCurrencyModal(true),
    },
    {
      icon: 'language',
      iconBg: '#DBEAFE',
      iconColor: Colors.primary,
      label: 'Language',
      subtitle: userProfile.language,
      onPress: () => {},
    },
    {
      icon: 'time',
      iconBg: '#EDE9FE',
      iconColor: '#8B5CF6',
      label: 'Timezone',
      subtitle: userProfile.timezone,
      onPress: () => {},
    },
    {
      icon: 'help-circle',
      iconBg: '#FEF3C7',
      iconColor: Colors.chartOrange,
      label: 'Help Center',
      subtitle: 'Get live support',
      onPress: () => {},
    },
    {
      icon: 'wallet',
      iconBg: '#CCFBF1',
      iconColor: '#14B8A6',
      label: 'Payment Method',
      subtitle: 'View here',
      onPress: () => {},
    },
    {
      icon: 'cube',
      iconBg: '#FCE7F3',
      iconColor: '#EC4899',
      label: 'Shipping Options',
      subtitle: 'Choose and manage',
      onPress: () => {},
    },
    {
      icon: 'gift',
      iconBg: '#FFEDD5',
      iconColor: '#F97316',
      label: 'Loyalty Program',
      subtitle: 'Redeem your rewards',
      onPress: () => {},
    },
  ];

  function renderSection(title: string, items: SettingItem[]) {
    return (
      <View style={styles.section}>
        {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
        <View style={styles.sectionCard}>
          {items.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={[styles.settingRow, idx < items.length - 1 && styles.settingRowBorder]}
              onPress={item.onPress}
              disabled={!!item.toggle}
              activeOpacity={item.toggle ? 1 : 0.7}
            >
              <View style={[styles.settingIcon, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon as any} size={18} color={item.iconColor} />
              </View>
              <View style={styles.settingContent}>
                <Text style={styles.settingLabel}>{item.label}</Text>
                {item.subtitle && <Text style={styles.settingSubtitle}>{item.subtitle}</Text>}
              </View>
              {item.badge && (
                <View style={[styles.badge, { borderColor: item.badgeColor }]}>
                  <Text style={[styles.badgeText, { color: item.badgeColor }]}>{item.badge}</Text>
                </View>
              )}
              {item.toggle ? (
                <Switch
                  value={item.toggleValue}
                  onValueChange={item.onToggle}
                  trackColor={{ false: Colors.borderLight, true: Colors.primary }}
                  thumbColor="#fff"
                />
              ) : (
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <LinearGradient colors={[Colors.primaryDark, Colors.primary]} style={styles.headerGrad}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.avatarBtn} onPress={() => setShowProfileModal(true)}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{userProfile.avatarInitials}</Text>
              </View>
              <View style={styles.avatarBadge}>
                <Ionicons name="pencil" size={8} color="#fff" />
              </View>
            </TouchableOpacity>
            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{userProfile.name}</Text>
                <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
              </View>
              <Text style={styles.userEmail}>
                {userProfile.isPremium ? 'Premium Member' : 'Free Member'}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {renderSection('', accountSection)}
        {renderSection('SECURITY', securitySection)}
        {renderSection('DATA MANAGEMENT', dataSection)}
        {renderSection('PREFERENCES', prefSection)}

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={18} color={Colors.error} />
          <Text style={styles.signOutText}>  Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>SOVEREIGN LEDGER v1.2.0</Text>
      </ScrollView>

      {/* Currency Modal */}
      <Modal visible={showCurrencyModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowCurrencyModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
              <Ionicons name="close" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select Currency</Text>
            <View style={{ width: 22 }} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 8 }}>
            {AVAILABLE_CURRENCIES.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={[styles.currencyRow, userProfile.currency === c.code && styles.currencyRowActive]}
                onPress={() => {
                  updateUserProfile({ currency: c.code, currencySymbol: c.symbol });
                  setShowCurrencyModal(false);
                }}
              >
                <Text style={styles.currencySymbol}>{c.symbol}</Text>
                <Text style={styles.currencyCode}>{c.code}</Text>
                {userProfile.currency === c.code && (
                  <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Profile Edit Modal */}
      <Modal visible={showProfileModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowProfileModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowProfileModal(false)}>
              <Ionicons name="close" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={() => {
              updateUserProfile({ name: editName, avatarInitials: editName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() });
              setShowProfileModal(false);
            }}>
              <Text style={{ color: Colors.primary, fontSize: 15, fontWeight: '700' }}>Save</Text>
            </TouchableOpacity>
          </View>
          <View style={{ padding: 20, gap: 16 }}>
            <Text style={styles.fieldLabel}>FULL NAME</Text>
            <TextInput
              style={styles.profileInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Your name"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 90 },
  headerGrad: { paddingTop: 54, paddingHorizontal: 20, paddingBottom: 24 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarBtn: { position: 'relative' },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: '#fff' },
  avatarBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: Colors.primary, borderWidth: 1.5, borderColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
  },
  userInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  userName: { fontSize: 18, fontWeight: '800', color: '#fff' },
  userEmail: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 10, color: Colors.textMuted, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8, paddingLeft: 4 },
  sectionCard: {
    backgroundColor: Colors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12,
  },
  settingRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  settingIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  settingContent: { flex: 1 },
  settingLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  settingSubtitle: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  badge: {
    borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 7, paddingVertical: 3,
  },
  badgeText: { fontSize: 9, fontWeight: '800' },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.errorLight, borderRadius: 16, margin: 16, paddingVertical: 16,
    borderWidth: 1, borderColor: Colors.error,
  },
  signOutText: { fontSize: 15, fontWeight: '700', color: Colors.error },
  versionText: {
    textAlign: 'center', color: Colors.textMuted, fontSize: 9, letterSpacing: 1.5, marginBottom: 16,
  },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  currencyRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  currencyRowActive: { borderColor: Colors.primary, backgroundColor: '#EFF6FF' },
  currencySymbol: { fontSize: 20, fontWeight: '600', color: Colors.textPrimary, width: 30 },
  currencyCode: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  fieldLabel: { fontSize: 10, color: Colors.textMuted, letterSpacing: 1.5, fontWeight: '700' },
  profileInput: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: Colors.border,
    fontSize: 15, color: Colors.textPrimary,
  },
});
