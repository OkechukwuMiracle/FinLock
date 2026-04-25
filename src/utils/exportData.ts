import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Transaction, Budget } from '../types';
import { formatCurrency } from './currency';
import { formatDisplayDate } from './dateUtils';

export async function exportToCSV(transactions: Transaction[], currency = 'USD'): Promise<void> {
  const headers = ['Date', 'Title', 'Category', 'Type', 'Amount', 'Notes', 'Recurring'];
  const rows = transactions.map((t) => [
    new Date(t.date).toLocaleDateString(),
    `"${t.title}"`,
    t.category,
    t.type,
    formatCurrency(t.amount, currency),
    `"${t.notes}"`,
    t.recurringInterval || 'none',
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const fileUri = FileSystem.documentDirectory + 'finlock_transactions.csv';

  await FileSystem.writeAsStringAsync(fileUri, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Transactions',
    });
  }
}

export async function exportToPDF(
  transactions: Transaction[],
  budgets: Budget[],
  currency = 'USD'
): Promise<void> {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((a, t) => a + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((a, t) => a + t.amount, 0);

  const txRows = transactions
    .slice(0, 50)
    .map(
      (t) => `
      <tr>
        <td>${new Date(t.date).toLocaleDateString()}</td>
        <td>${t.title}</td>
        <td style="text-transform:capitalize">${t.category}</td>
        <td style="color:${t.type === 'income' ? '#00593C' : '#BA1A1A'}">${t.type}</td>
        <td style="color:${t.type === 'income' ? '#00593C' : '#BA1A1A'}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, currency)}</td>
      </tr>`
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8"/>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #0F172A; }
        h1 { color: #0047AB; font-size: 24px; }
        h2 { color: #0047AB; font-size: 16px; margin-top: 24px; }
        .summary { display: flex; gap: 16px; margin: 20px 0; }
        .card { padding: 12px 20px; border-radius: 8px; flex: 1; }
        .income-card { background: #E8FFF6; }
        .expense-card { background: #FFDAD6; }
        .balance-card { background: #DBEAFE; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th { background: #0047AB; color: white; padding: 8px 12px; text-align: left; font-size: 12px; }
        td { padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12px; }
        tr:nth-child(even) { background: #F8FAFC; }
        .footer { margin-top: 32px; color: #94A3B8; font-size: 10px; text-align: center; }
      </style>
    </head>
    <body>
      <h1>FinLock — Financial Report</h1>
      <p style="color:#64748B">Generated on ${new Date().toLocaleDateString()}</p>
      <div class="summary">
        <div class="card income-card">
          <div style="font-size:11px;color:#00593C">TOTAL INCOME</div>
          <div style="font-size:20px;font-weight:bold;color:#00593C">${formatCurrency(totalIncome, currency)}</div>
        </div>
        <div class="card expense-card">
          <div style="font-size:11px;color:#BA1A1A">TOTAL EXPENSES</div>
          <div style="font-size:20px;font-weight:bold;color:#BA1A1A">${formatCurrency(totalExpenses, currency)}</div>
        </div>
        <div class="card balance-card">
          <div style="font-size:11px;color:#0047AB">NET BALANCE</div>
          <div style="font-size:20px;font-weight:bold;color:#0047AB">${formatCurrency(totalIncome - totalExpenses, currency)}</div>
        </div>
      </div>
      <h2>Transaction History</h2>
      <table>
        <thead>
          <tr><th>Date</th><th>Title</th><th>Category</th><th>Type</th><th>Amount</th></tr>
        </thead>
        <tbody>${txRows}</tbody>
      </table>
      <div class="footer">FinLock v1.0.0 — Secure Financial Management</div>
    </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html, base64: false });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export Financial Report',
    });
  }
}
