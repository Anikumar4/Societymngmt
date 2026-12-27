import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BadgeCheck, Building2, FileSpreadsheet, IndianRupee, Paperclip, Receipt, Scale, ShieldCheck } from 'lucide-react';
import BankStatementImporter, { UnifiedTransaction } from './BankStatementImporter';
import SystemAuditLog from './SystemAuditLog';
import {
  buildCategoryId,
  financeCategoryMasterSeed,
  getCategoriesForDirection,
  normalizeCategoryLabel,
  type FinanceCategory,
  type FinanceCategoryDirection,
} from '../config/financeCategories';
import { fetchFinanceOperationsState, saveFinanceOperationsState } from '../services/api';

interface Tenant {
  id: number;
  name: string;
}

interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
  requiresVoucher: boolean;
}

interface DocumentMonth {
  month: string;
  hasStatement: boolean;
}

interface BankAccount {
  id: string;
  bank: string;
  accountNumberLast4: string;
  balance: number;
  statementUploaded: boolean;
}

interface FixedDeposit {
  id: string;
  receipt: string;
  principal: number;
  rate: number;
  maturity: string;
  interestAccrued: number;
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  module: string;
  operator: string;
  actionType: string;
  unitNo: string;
  description: string;
}

interface MatchingQueueItem extends UnifiedTransaction {
  id: string;
  status: 'Pending' | 'Approved';
  suggestedFlatCategory: string;
  selectedCategory: string;
}

interface ClearedTransaction {
  id: string;
  transactionDate: string;
  referenceId: string;
  type: 'Income' | 'Expense';
  category: string;
  narration: string;
  amount: number;
  voucherAttached: boolean;
  counterpartyName: string;
  linkedEntity: string;
  invoiceRef: string;
  duesPeriod: string;
  paymentMode: string;
  gstApplicable: boolean;
  tdsApplicable: boolean;
  supportingInvoice: boolean;
  billFileName: string;
  billFileDataUrl: string;
  supportingApproval: boolean;
  supportingReceipt: boolean;
  remarks: string;
}

interface GeneratedVoucher {
  id: string;
  voucherNo: string;
  transactionId: string;
  transactionDate: string;
  referenceId: string;
  category: string;
  narration: string;
  amount: number;
  createdAt: string;
  status: 'Draft' | 'Finalized' | 'Attached' | 'Delinked';
  revision: number;
  finalizedAt?: string;
  attachedToTransaction: boolean;
}

interface CategoryDeactivateGuard {
  categoryId: string;
  categoryLabel: string;
  pendingQueueMatches: number;
  draftExpenseMatch: boolean;
}

const getLegacyExpenseCategoryFallback = (label: string) => {
  if (label === 'Electricity') {
    return 'Utilities: Electricity';
  }
  if (label === 'Water Charges') {
    return 'Utilities: Water';
  }
  if (label === 'Staff Salary') {
    return 'Staff Salaries / Contract Labor';
  }
  if (label === 'Professional Fees') {
    return 'Compliance / Legal / Professional Fees';
  }
  if (label === 'Property Tax') {
    return 'Property Tax / Municipal Charges';
  }
  return label;
};

const financeDataBySociety: Record<string, {
  accounts: BankAccount[];
  statementMonths: DocumentMonth[];
  deposits: FixedDeposit[];
  pettyCash: number;
  pendingInvoices: number;
  maintenanceCollected: number;
  duesTarget: number;
}> = {
  'RoyalOak A1': {
    accounts: [
      { id: 'acc-a1-1', bank: 'Saraswat Bank', accountNumberLast4: '7654', balance: 215000, statementUploaded: true },
      { id: 'acc-a1-2', bank: 'State Bank', accountNumberLast4: '4321', balance: 180000, statementUploaded: false },
    ],
    statementMonths: [
      { month: 'Jan 2026', hasStatement: true },
      { month: 'Feb 2026', hasStatement: false },
      { month: 'Mar 2026', hasStatement: true },
      { month: 'Apr 2026', hasStatement: false },
      { month: 'May 2026', hasStatement: true },
    ],
    deposits: [
      { id: 'fd-a1-1', receipt: 'FD4561', principal: 250000, rate: 6.8, maturity: '2026-05-20', interestAccrued: 12400 },
      { id: 'fd-a1-2', receipt: 'FD5567', principal: 150000, rate: 7.0, maturity: '2026-12-12', interestAccrued: 9800 },
    ],
    pettyCash: 23500,
    pendingInvoices: 8,
    maintenanceCollected: 540000,
    duesTarget: 620000,
  },
  'RoyalOak A2': {
    accounts: [
      { id: 'acc-a2-1', bank: 'Axis Bank', accountNumberLast4: '1198', balance: 310000, statementUploaded: true },
      { id: 'acc-a2-2', bank: 'ICICI Bank', accountNumberLast4: '8812', balance: 128500, statementUploaded: true },
    ],
    statementMonths: [
      { month: 'Jan 2026', hasStatement: true },
      { month: 'Feb 2026', hasStatement: true },
      { month: 'Mar 2026', hasStatement: true },
      { month: 'Apr 2026', hasStatement: false },
      { month: 'May 2026', hasStatement: false },
    ],
    deposits: [
      { id: 'fd-a2-1', receipt: 'FD7890', principal: 200000, rate: 6.5, maturity: '2026-06-08', interestAccrued: 11200 },
      { id: 'fd-a2-2', receipt: 'FD8931', principal: 180000, rate: 6.9, maturity: '2026-10-18', interestAccrued: 10500 },
    ],
    pettyCash: 19800,
    pendingInvoices: 5,
    maintenanceCollected: 430000,
    duesTarget: 500000,
  },
};

const initialExpenses: Expense[] = [
  { id: 'exp-1', date: '2026-04-10', description: 'Lift motor service', category: 'Repairs & Maintenance', amount: 4200, requiresVoucher: false },
  { id: 'exp-2', date: '2026-04-08', description: 'Electricity bill April', category: 'Electricity', amount: 12500, requiresVoucher: true },
  { id: 'exp-3', date: '2026-04-05', description: 'Staff salary payout', category: 'Staff Salary', amount: 98000, requiresVoucher: true },
  { id: 'exp-4', date: '2026-03-29', description: 'Water tanker refill', category: 'Water Charges', amount: 5400, requiresVoucher: true },
  { id: 'exp-5', date: '2026-03-24', description: 'Professional cleaning services', category: 'Professional Fees', amount: 3800, requiresVoucher: false },
  { id: 'exp-6', date: '2026-03-15', description: 'Security agency payment', category: 'Professional Fees', amount: 22000, requiresVoucher: true },
  { id: 'exp-7', date: '2026-03-10', description: 'Water bill March', category: 'Water Charges', amount: 5100, requiresVoucher: true },
  { id: 'exp-8', date: '2026-02-28', description: 'Lift AMC', category: 'Repairs & Maintenance', amount: 4200, requiresVoucher: false },
  { id: 'exp-9', date: '2026-02-25', description: 'Electricity bill Feb', category: 'Electricity', amount: 11800, requiresVoucher: true },
  { id: 'exp-10', date: '2026-02-20', description: 'Staff salary payout', category: 'Staff Salary', amount: 98000, requiresVoucher: true },
  { id: 'exp-11', date: '2026-02-12', description: 'Water tanker refill', category: 'Water Charges', amount: 5200, requiresVoucher: true },
  { id: 'exp-12', date: '2026-01-30', description: 'Fire safety audit', category: 'Professional Fees', amount: 15000, requiresVoucher: true },
  { id: 'exp-13', date: '2026-01-25', description: 'Electricity bill Jan', category: 'Electricity', amount: 12000, requiresVoucher: true },
  { id: 'exp-14', date: '2026-01-20', description: 'Staff salary payout', category: 'Staff Salary', amount: 98000, requiresVoucher: true },
  { id: 'exp-15', date: '2026-01-10', description: 'Water bill Jan', category: 'Water Charges', amount: 5000, requiresVoucher: true },
  { id: 'exp-16', date: '2025-12-28', description: 'Lift repair', category: 'Repairs & Maintenance', amount: 8000, requiresVoucher: false },
  { id: 'exp-17', date: '2025-12-20', description: 'Security agency payment', category: 'Professional Fees', amount: 21000, requiresVoucher: true },
  { id: 'exp-18', date: '2025-12-15', description: 'Electricity bill Dec', category: 'Electricity', amount: 11700, requiresVoucher: true },
  { id: 'exp-19', date: '2025-12-10', description: 'Staff salary payout', category: 'Staff Salary', amount: 98000, requiresVoucher: true },
  { id: 'exp-20', date: '2025-12-05', description: 'Water bill Dec', category: 'Water Charges', amount: 4900, requiresVoucher: true },
];

const formatAmount = (value: number) => `₹${value.toLocaleString('en-IN')}`;

const formatDateLabel = (dateString: string) => {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const year = date.getFullYear().toString().slice(-2);
  return `${day}-${month}-${year}`;
};

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/\"/g, '&quot;')
  .replace(/'/g, '&#39;');

const FILTER_PRESET_STORAGE_KEY = 'finance.cleared.filterPresets.v1';

const getRangeForPreset = (preset: 'This Month' | 'Q1 FY26-27' | 'Full Year') => {
  const today = new Date();

  if (preset === 'Full Year') {
    return { start: '2026-04-01', end: '2027-03-31' };
  }

  if (preset === 'Q1 FY26-27') {
    return { start: '2026-04-01', end: '2026-06-30' };
  }

  return {
    start: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`,
    end: new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10),
  };
};

export default function FinanceCommandCenter({ selectedSociety, onClose, logGlobalAction }: { selectedSociety?: Tenant | null; onClose?: () => void; logGlobalAction?: (module: string, operator: string, actionType: string, unitNo: string, description: string) => void }) {
  const [showStatementWizard, setShowStatementWizard] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [fixedDeposits, setFixedDeposits] = useState<FixedDeposit[]>([]);
  const [financeCategories, setFinanceCategories] = useState<FinanceCategory[]>(financeCategoryMasterSeed);
  const [financeTab, setFinanceTab] = useState<'dashboard' | 'operations' | 'audit'>('dashboard');
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ date: '', description: '', category: '', amount: '' });
  const [categoryDraft, setCategoryDraft] = useState<{ label: string; direction: FinanceCategoryDirection }>({ label: '', direction: 'Debit' });
  const [categoryDraftError, setCategoryDraftError] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryLabel, setEditingCategoryLabel] = useState('');
  const [editingCategoryError, setEditingCategoryError] = useState<string | null>(null);
  const [deactivateGuard, setDeactivateGuard] = useState<CategoryDeactivateGuard | null>(null);
  const [categoryUsageFilter, setCategoryUsageFilter] = useState<'all' | 'in-use' | 'unused'>('all');
  const [auditExport, setAuditExport] = useState<string | null>(null);
  const [analyticsPreset, setAnalyticsPreset] = useState<'This Month' | 'Q1 FY26-27' | 'Full Year'>('This Month');
  const [analyticsStartDate, setAnalyticsStartDate] = useState(getRangeForPreset('This Month').start);
  const [analyticsEndDate, setAnalyticsEndDate] = useState(getRangeForPreset('This Month').end);
  const [analyticsCategory, setAnalyticsCategory] = useState('All Categories');
  const [clearedStartDate, setClearedStartDate] = useState('');
  const [clearedEndDate, setClearedEndDate] = useState('');
  const [clearedRefFilter, setClearedRefFilter] = useState('');
  const [clearedTypeFilter, setClearedTypeFilter] = useState<'All Types' | 'Income' | 'Expense'>('All Types');
  const [clearedCategory, setClearedCategory] = useState('All Categories');
  const [clearedNarrationFilter, setClearedNarrationFilter] = useState('');
  const [savedFilterPresets, setSavedFilterPresets] = useState<string[]>([]);
  const [selectedFilterPreset, setSelectedFilterPreset] = useState('');
  const [clearedSortField, setClearedSortField] = useState<'date' | 'referenceId' | 'type' | 'category' | 'narration'>('date');
  const [clearedSortDirection, setClearedSortDirection] = useState<'asc' | 'desc'>('desc');
  const [operationsLedgerTab, setOperationsLedgerTab] = useState<'unmatched' | 'cleared'>('unmatched');
  const [selectedVoucherTxnIds, setSelectedVoucherTxnIds] = useState<string[]>([]);
  const [generatedVouchers, setGeneratedVouchers] = useState<GeneratedVoucher[]>([]);
  const [selectedClearedTransactionId, setSelectedClearedTransactionId] = useState<string | null>(null);
  const [queueView, setQueueView] = useState<'all' | 'credit' | 'debit'>('all');
  const [matchingQueue, setMatchingQueue] = useState<MatchingQueueItem[]>([
    { id: 'mq-1', transactionDate: '2026-07-24', referenceId: 'UTR-981223', narration: 'Wing A maintenance collection', direction: 'Credit', amount: 18500, status: 'Pending', suggestedFlatCategory: 'A-204 • Maintenance', selectedCategory: 'Maintenance Charges' },
    { id: 'mq-2', transactionDate: '2026-07-23', referenceId: 'UTR-447811', narration: 'Vendor debit - lift AMC', direction: 'Debit', amount: 4200, status: 'Pending', suggestedFlatCategory: 'Common Area • Repairs', selectedCategory: 'Repairs & Maintenance' },
    { id: 'mq-3', transactionDate: '2026-07-22', referenceId: 'UTR-558193', narration: 'Parking penalty refund', direction: 'Credit', amount: 1200, status: 'Pending', suggestedFlatCategory: 'B-110 • Refund', selectedCategory: 'Refund Received' },
    { id: 'mq-4', transactionDate: '2026-07-21', referenceId: 'UTR-220014', narration: 'Late fee - M. Shah', direction: 'Credit', amount: 950, status: 'Pending', suggestedFlatCategory: 'C-303 • Administrative', selectedCategory: 'Penalties / Late Fees' },
  ]);
  const [clearedTransactions, setClearedTransactions] = useState<ClearedTransaction[]>([
    {
      id: 'ct-1',
      transactionDate: '2026-07-18',
      referenceId: 'UTR-991001',
      type: 'Income',
      category: 'Security & Housekeeping',
      narration: 'Monthly society maintenance collection',
      amount: 360000,
      voucherAttached: false,
      counterpartyName: 'Wing A Residents Pool',
      linkedEntity: 'A-Wing Aggregate Dues',
      invoiceRef: '',
      duesPeriod: 'Jul 2026',
      paymentMode: 'NEFT',
      gstApplicable: false,
      tdsApplicable: false,
      supportingInvoice: false,
      billFileName: '',
      billFileDataUrl: '',
      supportingApproval: true,
      supportingReceipt: true,
      remarks: '',
    },
    {
      id: 'ct-2',
      transactionDate: '2026-07-17',
      referenceId: 'UTR-447922',
      type: 'Expense',
      category: 'Utilities',
      narration: 'Electricity bill settlement',
      amount: 12850,
      voucherAttached: true,
      counterpartyName: 'MSEB Utility Board',
      linkedEntity: 'Common Meter Account',
      invoiceRef: 'MSEB-JUL-11982',
      duesPeriod: '',
      paymentMode: 'NEFT',
      gstApplicable: false,
      tdsApplicable: false,
      supportingInvoice: true,
      billFileName: 'mseb-jul-11982.pdf',
      billFileDataUrl: '',
      supportingApproval: true,
      supportingReceipt: true,
      remarks: 'Paid before due date.',
    },
    {
      id: 'ct-3',
      transactionDate: '2026-07-15',
      referenceId: 'UTR-221187',
      type: 'Expense',
      category: 'Repairs & Maintenance',
      narration: 'Lift AMC payment',
      amount: 22000,
      voucherAttached: true,
      counterpartyName: 'Elevate Lift Services Pvt Ltd',
      linkedEntity: 'Lift Asset Register',
      invoiceRef: 'ELS-AMC-Q2-982',
      duesPeriod: '',
      paymentMode: 'RTGS',
      gstApplicable: true,
      tdsApplicable: true,
      supportingInvoice: true,
      billFileName: 'els-amc-q2-982.pdf',
      billFileDataUrl: '',
      supportingApproval: true,
      supportingReceipt: true,
      remarks: 'Includes quarterly AMC and emergency visit.',
    },
    {
      id: 'ct-4',
      transactionDate: '2026-07-12',
      referenceId: 'UTR-300114',
      type: 'Expense',
      category: 'Administrative',
      narration: 'Office stationery and printing',
      amount: 3400,
      voucherAttached: false,
      counterpartyName: '',
      linkedEntity: '',
      invoiceRef: '',
      duesPeriod: '',
      paymentMode: 'UPI',
      gstApplicable: false,
      tdsApplicable: false,
      supportingInvoice: false,
      billFileName: '',
      billFileDataUrl: '',
      supportingApproval: false,
      supportingReceipt: false,
      remarks: '',
    },
    {
      id: 'ct-5',
      transactionDate: '2026-07-10',
      referenceId: 'UTR-901231',
      type: 'Income',
      category: 'Security & Housekeeping',
      narration: 'Penalty recovery from defaulter',
      amount: 1250,
      voucherAttached: false,
      counterpartyName: 'Flat B-110',
      linkedEntity: 'Member B-110',
      invoiceRef: '',
      duesPeriod: 'Jun 2026',
      paymentMode: 'IMPS',
      gstApplicable: false,
      tdsApplicable: false,
      supportingInvoice: false,
      billFileName: '',
      billFileDataUrl: '',
      supportingApproval: true,
      supportingReceipt: false,
      remarks: 'Partial late fee recovery.',
    },
  ]);
  const [financeAuditLogs, setFinanceAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'fa-1',
      timestamp: '2026-07-25 10:30',
      module: 'Finance',
      operator: 'M. Joshi (Manager)',
      actionType: 'BANK_RECONCILIATION',
      unitNo: 'RoyalOak A1',
      description: 'Morning bank reconciliation completed and marked view-only dashboard active.',
    },
    {
      id: 'fa-2',
      timestamp: '2026-07-24 16:12',
      module: 'Finance',
      operator: 'M. Joshi (Manager)',
      actionType: 'STATEMENT_MATCH_READY',
      unitNo: 'RoyalOak A1',
      description: 'Prepared unmatched statement rows for treasurer approval queue.',
    },
  ]);

  const societyFinanceData = useMemo(() => {
    if (selectedSociety && financeDataBySociety[selectedSociety.name]) {
      return financeDataBySociety[selectedSociety.name];
    }
    return financeDataBySociety['RoyalOak A1'];
  }, [selectedSociety]);

  useEffect(() => {
    setBankAccounts(societyFinanceData.accounts);
    setFixedDeposits(societyFinanceData.deposits);
  }, [societyFinanceData]);

  useEffect(() => {
    fetchFinanceOperationsState<ClearedTransaction, GeneratedVoucher>().then((savedState) => {
      if (savedState.clearedTransactions.length > 0) {
        setClearedTransactions(savedState.clearedTransactions);
      }

      if (savedState.generatedVouchers.length > 0) {
        setGeneratedVouchers(savedState.generatedVouchers);
      }
    });

    try {
      const storedPresets = window.localStorage.getItem(FILTER_PRESET_STORAGE_KEY);
      if (storedPresets) {
        const parsed = JSON.parse(storedPresets) as string[];
        if (Array.isArray(parsed)) {
          setSavedFilterPresets(parsed);
        }
      }
    } catch {
      // Ignore malformed filter presets.
    }
  }, []);

  useEffect(() => {
    saveFinanceOperationsState<ClearedTransaction, GeneratedVoucher>({
      clearedTransactions,
      generatedVouchers,
    });
  }, [clearedTransactions, generatedVouchers]);

  useEffect(() => {
    window.localStorage.setItem(FILTER_PRESET_STORAGE_KEY, JSON.stringify(savedFilterPresets));
  }, [savedFilterPresets]);

  const totalLiquidBalance = useMemo(() => bankAccounts.reduce((sum, account) => sum + account.balance, 0), [bankAccounts]);
  const totalReserves = useMemo(() => fixedDeposits.reduce((sum, fd) => sum + fd.principal, 0), [fixedDeposits]);
  const totalInterestAccrued = useMemo(() => fixedDeposits.reduce((sum, fd) => sum + fd.interestAccrued, 0), [fixedDeposits]);
  const pettyCash = societyFinanceData.pettyCash;
  const pendingInvoices = societyFinanceData.pendingInvoices;
  const maintenanceCollected = societyFinanceData.maintenanceCollected;
  const duesTarget = societyFinanceData.duesTarget;
  const statementMonths = societyFinanceData.statementMonths;

  const reconciledStatementCount = useMemo(
    () => statementMonths.filter((month) => month.hasStatement).length,
    [statementMonths],
  );

  const statementCoverageRatio = useMemo(
    () => (statementMonths.length ? Math.round((reconciledStatementCount / statementMonths.length) * 100) : 0),
    [reconciledStatementCount, statementMonths],
  );

  const sortedStatementMonths = useMemo(() => {
    return [...statementMonths].sort((left, right) => {
      const leftDate = new Date(`${left.month} 01`).getTime();
      const rightDate = new Date(`${right.month} 01`).getTime();
      return leftDate - rightDate;
    });
  }, [statementMonths]);

  const statementPeriodLabel = useMemo(() => {
    if (!sortedStatementMonths.length) {
      return 'No statement period configured';
    }

    if (sortedStatementMonths.length === 1) {
      return sortedStatementMonths[0].month;
    }

    return `${sortedStatementMonths[0].month} to ${sortedStatementMonths[sortedStatementMonths.length - 1].month}`;
  }, [sortedStatementMonths]);

  const latestStatementMonthRecord = useMemo(() => {
    if (!sortedStatementMonths.length) {
      return null;
    }
    return sortedStatementMonths[sortedStatementMonths.length - 1];
  }, [sortedStatementMonths]);

  const latestUploadedStatementMonth = useMemo(() => {
    const uploaded = sortedStatementMonths.filter((entry) => entry.hasStatement);
    if (!uploaded.length) {
      return null;
    }
    return uploaded[uploaded.length - 1].month;
  }, [sortedStatementMonths]);

  const missingStatementMonths = useMemo(
    () => sortedStatementMonths.filter((entry) => !entry.hasStatement).map((entry) => entry.month),
    [sortedStatementMonths],
  );

  const snapshotFreshness = useMemo(() => {
    if (!sortedStatementMonths.length) {
      return {
        toneClass: 'border-slate-200 bg-slate-50 text-slate-600',
        label: 'Unknown',
        message: 'No statement period has been configured yet.',
      };
    }

    if (!latestUploadedStatementMonth) {
      return {
        toneClass: 'border-red-200 bg-red-50 text-red-700',
        label: 'Stale',
        message: 'No bank statements uploaded in the configured period.',
      };
    }

    if (latestStatementMonthRecord && !latestStatementMonthRecord.hasStatement) {
      return {
        toneClass: 'border-amber-200 bg-amber-50 text-amber-700',
        label: 'Stale',
        message: `Latest period (${latestStatementMonthRecord.month}) is missing a statement upload.`,
      };
    }

    if (missingStatementMonths.length > 0) {
      return {
        toneClass: 'border-amber-200 bg-amber-50 text-amber-700',
        label: 'Partial',
        message: `${missingStatementMonths.length} statement month(s) are missing in the selected period.`,
      };
    }

    return {
      toneClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      label: 'Current',
      message: 'Statement uploads are complete for the configured period.',
    };
  }, [latestStatementMonthRecord, latestUploadedStatementMonth, missingStatementMonths.length, sortedStatementMonths.length]);

  const collectionRatio = useMemo(
    () => (duesTarget > 0 ? Math.min(100, Math.round((maintenanceCollected / duesTarget) * 100)) : 0),
    [maintenanceCollected, duesTarget],
  );

  const renewalDueFdCount = useMemo(() => {
    const today = new Date();
    return fixedDeposits.filter((fd) => {
      const maturity = new Date(fd.maturity);
      const daysToMaturity = Math.ceil((maturity.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return daysToMaturity > 0 && daysToMaturity <= 30;
    }).length;
  }, [fixedDeposits]);

  const creditCategoryOptions = useMemo(
    () => getCategoriesForDirection(financeCategories, 'Credit').map((category) => category.label),
    [financeCategories],
  );

  const debitCategoryOptions = useMemo(
    () => getCategoriesForDirection(financeCategories, 'Debit').map((category) => category.label),
    [financeCategories],
  );

  const expenseEntryCategoryOptions = useMemo(() => {
    return Array.from(new Set([
      ...debitCategoryOptions,
      ...expenses.map((expense) => expense.category).filter(Boolean),
    ])).sort((left, right) => left.localeCompare(right));
  }, [debitCategoryOptions, expenses]);

  const analyticsCategoryOptions = useMemo(() => {
    return Array.from(new Set([
      ...expenseEntryCategoryOptions,
      ...expenses.map((expense) => expense.category),
    ])).sort((left, right) => left.localeCompare(right));
  }, [expenseEntryCategoryOptions, expenses]);

  const getDefaultCategoryForDirection = (direction: 'Credit' | 'Debit') => {
    if (direction === 'Credit') {
      return creditCategoryOptions[0] || 'Other Income';
    }
    return debitCategoryOptions[0] || 'Other Expense';
  };

  const expensesByCategory = useMemo(() => {
    return expenses.reduce<Record<string, number>>((summary, expense) => {
      summary[expense.category] = (summary[expense.category] || 0) + expense.amount;
      return summary;
    }, {});
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const expenseDate = expense.date;
      const withinRange = expenseDate >= analyticsStartDate && expenseDate <= analyticsEndDate;
      const matchesCategory = analyticsCategory === 'All Categories' || expense.category === analyticsCategory;
      return withinRange && matchesCategory;
    });
  }, [expenses, analyticsStartDate, analyticsEndDate, analyticsCategory]);

  const categoryBreakdown = useMemo(() => {
    const totals = filteredExpenses.reduce<Record<string, number>>((summary, expense) => {
      summary[expense.category] = (summary[expense.category] || 0) + expense.amount;
      return summary;
    }, {});

    const totalOutflow = Object.values(totals).reduce((sum, value) => sum + value, 0);
    return Object.entries(totals)
      .sort((left, right) => right[1] - left[1])
      .map(([category, total]) => ({
        category,
        total,
        percent: totalOutflow ? Math.round((total / totalOutflow) * 100) : 0,
      }));
  }, [filteredExpenses]);

  const clearedCategoryOptions = useMemo(() => {
    return Array.from(new Set(clearedTransactions.map((transaction) => transaction.category))).sort((left, right) => left.localeCompare(right));
  }, [clearedTransactions]);

  useEffect(() => {
    if (!clearedTransactions.length) {
      setClearedStartDate('');
      setClearedEndDate('');
      return;
    }

    if (clearedStartDate && clearedEndDate) {
      return;
    }

    const sortedDates = [...clearedTransactions]
      .map((transaction) => transaction.transactionDate)
      .sort((left, right) => left.localeCompare(right));

    setClearedStartDate((current) => current || sortedDates[0]);
    setClearedEndDate((current) => current || sortedDates[sortedDates.length - 1]);
  }, [clearedTransactions, clearedStartDate, clearedEndDate]);

  const reconciledTransactions = useMemo(() => {
    const normalizedRefFilter = clearedRefFilter.trim().toLowerCase();
    const normalizedNarrationFilter = clearedNarrationFilter.trim().toLowerCase();
    return clearedTransactions.filter((transaction) => {
      const withinStart = !clearedStartDate || transaction.transactionDate >= clearedStartDate;
      const withinEnd = !clearedEndDate || transaction.transactionDate <= clearedEndDate;
      const matchesRef = !normalizedRefFilter || transaction.referenceId.toLowerCase().includes(normalizedRefFilter);
      const matchesType = clearedTypeFilter === 'All Types' || transaction.type === clearedTypeFilter;
      const matchesCategory = clearedCategory === 'All Categories' || transaction.category === clearedCategory;
      const matchesNarration = !normalizedNarrationFilter || transaction.narration.toLowerCase().includes(normalizedNarrationFilter);

      return withinStart && withinEnd && matchesRef && matchesType && matchesCategory && matchesNarration;
    });
  }, [
    clearedTransactions,
    clearedStartDate,
    clearedEndDate,
    clearedRefFilter,
    clearedTypeFilter,
    clearedCategory,
    clearedNarrationFilter,
  ]);

  const sortedReconciledTransactions = useMemo(() => {
    const sortedRows = [...reconciledTransactions].sort((left, right) => {
      if (clearedSortField === 'date') {
        return left.transactionDate.localeCompare(right.transactionDate);
      }

      if (clearedSortField === 'referenceId') {
        return left.referenceId.localeCompare(right.referenceId);
      }

      if (clearedSortField === 'category') {
        return left.category.localeCompare(right.category);
      }

      if (clearedSortField === 'narration') {
        return left.narration.localeCompare(right.narration);
      }

      return left.type.localeCompare(right.type);
    });

    return clearedSortDirection === 'asc' ? sortedRows : sortedRows.reverse();
  }, [reconciledTransactions, clearedSortField, clearedSortDirection]);

  const handleClearedSort = (field: 'date' | 'referenceId' | 'type' | 'category' | 'narration') => {
    if (clearedSortField === field) {
      setClearedSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setClearedSortField(field);
    setClearedSortDirection(field === 'date' ? 'desc' : 'asc');
  };

  const buildCurrentFilterPreset = () => JSON.stringify({
    startDate: clearedStartDate,
    endDate: clearedEndDate,
    ref: clearedRefFilter,
    type: clearedTypeFilter,
    category: clearedCategory,
    narration: clearedNarrationFilter,
    sortField: clearedSortField,
    sortDirection: clearedSortDirection,
  });

  const applyFilterPreset = (presetValue: string) => {
    try {
      const parsed = JSON.parse(presetValue) as {
        startDate: string;
        endDate: string;
        ref: string;
        type: 'All Types' | 'Income' | 'Expense';
        category: string;
        narration: string;
        sortField: 'date' | 'referenceId' | 'type' | 'category' | 'narration';
        sortDirection: 'asc' | 'desc';
      };
      setClearedStartDate(parsed.startDate);
      setClearedEndDate(parsed.endDate);
      setClearedRefFilter(parsed.ref);
      setClearedTypeFilter(parsed.type);
      setClearedCategory(parsed.category);
      setClearedNarrationFilter(parsed.narration);
      setClearedSortField(parsed.sortField);
      setClearedSortDirection(parsed.sortDirection);
    } catch {
      // Ignore malformed preset payload.
    }
  };

  const saveCurrentViewPreset = () => {
    const presetValue = buildCurrentFilterPreset();
    if (!savedFilterPresets.includes(presetValue)) {
      setSavedFilterPresets((current) => [presetValue, ...current].slice(0, 8));
    }
    setSelectedFilterPreset(presetValue);
  };

  const removeSelectedViewPreset = () => {
    if (!selectedFilterPreset) {
      return;
    }

    setSavedFilterPresets((current) => current.filter((preset) => preset !== selectedFilterPreset));
    setSelectedFilterPreset('');
  };

  const getFilterPresetLabel = (presetValue: string) => {
    try {
      const parsed = JSON.parse(presetValue) as {
        startDate: string;
        endDate: string;
        type: string;
        category: string;
        sortField: string;
        sortDirection: string;
      };
      const start = parsed.startDate || 'Any';
      const end = parsed.endDate || 'Any';
      const sort = `${parsed.sortField} ${parsed.sortDirection.toUpperCase()}`;
      return `${start} - ${end} | ${parsed.type} | ${parsed.category} | ${sort}`;
    } catch {
      return 'Saved View';
    }
  };

  const pendingQueueCount = matchingQueue.filter((item) => item.status === 'Pending').length;

  const debitTransactionsForVoucher = useMemo(
    () => clearedTransactions.filter((transaction) => transaction.type === 'Expense'),
    [clearedTransactions],
  );

  const allVoucherRowsSelected = useMemo(
    () => debitTransactionsForVoucher.length > 0 && debitTransactionsForVoucher.every((transaction) => selectedVoucherTxnIds.includes(transaction.id)),
    [debitTransactionsForVoucher, selectedVoucherTxnIds],
  );

  const getComplianceMissingFields = (transaction: ClearedTransaction) => {
    const missing: string[] = [];

    if (!transaction.counterpartyName.trim()) {
      missing.push('Counterparty');
    }

    if (!transaction.linkedEntity.trim()) {
      missing.push(transaction.type === 'Income' ? 'Member/Flat Link' : 'Vendor/Cost Center Link');
    }

    if (transaction.type === 'Expense' && !transaction.invoiceRef.trim()) {
      missing.push('Invoice/Bill Reference');
    }

    if (transaction.type === 'Income' && !transaction.duesPeriod.trim()) {
      missing.push('Dues Period');
    }

    if (transaction.type === 'Expense' && !transaction.billFileName.trim()) {
      missing.push('Bill Document');
    }

    if (!transaction.supportingApproval) {
      missing.push('Reviewed & Approved');
    }

    return missing;
  };

  const getComplianceTone = (transaction: ClearedTransaction) => {
    const missingFields = getComplianceMissingFields(transaction);

    if (!missingFields.length) {
      return {
        label: 'Ready',
        className: 'bg-emerald-100 text-emerald-700',
      };
    }

    if (missingFields.length <= 2) {
      return {
        label: 'Partial',
        className: 'bg-amber-100 text-amber-700',
      };
    }

    return {
      label: 'Missing',
      className: 'bg-red-100 text-red-700',
    };
  };

  const complianceReadyCount = useMemo(
    () => clearedTransactions.filter((transaction) => getComplianceMissingFields(transaction).length === 0).length,
    [clearedTransactions],
  );

  const complianceExceptions = useMemo(
    () => clearedTransactions
      .map((transaction) => ({
        transaction,
        missingFields: getComplianceMissingFields(transaction),
      }))
      .filter((entry) => entry.missingFields.length > 0)
      .sort((left, right) => right.missingFields.length - left.missingFields.length),
    [clearedTransactions],
  );

  const getExceptionSeverity = (missingCount: number) => {
    if (missingCount >= 3) {
      return {
        label: 'Critical',
        className: 'bg-red-100 text-red-700',
      };
    }

    if (missingCount === 2) {
      return {
        label: 'Medium',
        className: 'bg-amber-100 text-amber-700',
      };
    }

    return {
      label: 'Low',
      className: 'bg-sky-100 text-sky-700',
    };
  };

  const getExceptionAgingDays = (transactionDate: string) => {
    const today = new Date();
    const transactionDateTime = new Date(transactionDate);
    const diff = today.getTime() - transactionDateTime.getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  const expenseTransactions = useMemo(
    () => clearedTransactions.filter((transaction) => transaction.type === 'Expense'),
    [clearedTransactions],
  );

  const complianceCoveragePercent = useMemo(
    () => (clearedTransactions.length ? Math.round((complianceReadyCount / clearedTransactions.length) * 100) : 0),
    [clearedTransactions.length, complianceReadyCount],
  );

  const voucherAttachedCoveragePercent = useMemo(() => {
    if (!expenseTransactions.length) {
      return 0;
    }

    const attachedCount = expenseTransactions.filter((transaction) => transaction.voucherAttached).length;
    return Math.round((attachedCount / expenseTransactions.length) * 100);
  }, [expenseTransactions]);

  const billAttachedCoveragePercent = useMemo(() => {
    if (!expenseTransactions.length) {
      return 0;
    }

    const attachedCount = expenseTransactions.filter((transaction) => Boolean(transaction.billFileDataUrl)).length;
    return Math.round((attachedCount / expenseTransactions.length) * 100);
  }, [expenseTransactions]);

  const voucherByTransactionId = useMemo(() => {
    return generatedVouchers.reduce<Record<string, GeneratedVoucher>>((accumulator, voucher) => {
      if (!accumulator[voucher.transactionId]) {
        accumulator[voucher.transactionId] = voucher;
      }
      return accumulator;
    }, {});
  }, [generatedVouchers]);

  const updateVoucherStatus = (voucherId: string, status: GeneratedVoucher['status']) => {
    setGeneratedVouchers((current) => current.map((voucher) => {
      if (voucher.id !== voucherId) {
        return voucher;
      }

      return {
        ...voucher,
        status,
        finalizedAt: status === 'Finalized' ? new Date().toISOString() : voucher.finalizedAt,
      };
    }));
  };

  const createVoucherRevision = (voucherId: string) => {
    setGeneratedVouchers((current) => {
      const baseVoucher = current.find((voucher) => voucher.id === voucherId);
      if (!baseVoucher) {
        return current;
      }

      const nextRevision = (baseVoucher.revision || 1) + 1;
      const revisedVoucher: GeneratedVoucher = {
        ...baseVoucher,
        id: `v-${Date.now()}-${baseVoucher.transactionId}-r${nextRevision}`,
        status: 'Draft',
        revision: nextRevision,
        attachedToTransaction: false,
        finalizedAt: undefined,
        createdAt: new Date().toISOString(),
      };

      recordFinanceAudit(
        'VOUCHER_REVISION_CREATED',
        selectedSociety?.name || 'Unknown',
        `Created revision R${nextRevision} for voucher ${baseVoucher.voucherNo}.`,
      );

      return [revisedVoucher, ...current];
    });
  };

  const attachVoucherToTransaction = (voucherId: string, transactionId: string) => {
    const targetTransaction = clearedTransactions.find((transaction) => transaction.id === transactionId);
    if (!targetTransaction) {
      return;
    }

    const missingFields = getComplianceMissingFields(targetTransaction);
    if (missingFields.length > 0) {
      setOperationsLedgerTab('cleared');
      setSelectedClearedTransactionId(targetTransaction.id);
      window.alert(`Complete compliance fields before attaching voucher: ${missingFields.join(', ')}`);
      recordFinanceAudit(
        'VOUCHER_ATTACH_BLOCKED',
        selectedSociety?.name || 'Unknown',
        `Voucher attach blocked for ${targetTransaction.referenceId} due to missing: ${missingFields.join(', ')}.`,
      );
      return;
    }

    setClearedTransactions((current) => current.map((transaction) => (
      transaction.id === transactionId ? { ...transaction, voucherAttached: true } : transaction
    )));

    setGeneratedVouchers((current) => current.map((voucher) => (
      voucher.id === voucherId ? { ...voucher, attachedToTransaction: true, status: 'Attached' } : voucher
    )));

    recordFinanceAudit(
      'VOUCHER_ATTACHED',
      selectedSociety?.name || 'Unknown',
      `Attached voucher to transaction ${transactionId} in cleared ledger.`,
    );
  };

  const delinkVoucherFromTransaction = (voucherId: string, transactionId: string) => {
    setClearedTransactions((current) => current.map((transaction) => (
      transaction.id === transactionId ? { ...transaction, voucherAttached: false } : transaction
    )));

    setGeneratedVouchers((current) => current.map((voucher) => (
      voucher.id === voucherId ? { ...voucher, attachedToTransaction: false, status: 'Delinked' } : voucher
    )));

    recordFinanceAudit(
      'VOUCHER_DELINKED',
      selectedSociety?.name || 'Unknown',
      `Delinked voucher from transaction ${transactionId} in cleared ledger.`,
    );
  };

  useEffect(() => {
    const messageHandler = (event: MessageEvent) => {
      const payload = event.data;

      if (!payload || typeof payload.type !== 'string') {
        return;
      }

      if (payload.type === 'FINANCE_ATTACH_VOUCHER') {
        if (typeof payload.voucherId !== 'string' || typeof payload.transactionId !== 'string') {
          return;
        }

        attachVoucherToTransaction(payload.voucherId, payload.transactionId);
        return;
      }

      if (payload.type === 'FINANCE_DELINK_VOUCHER') {
        if (typeof payload.voucherId !== 'string' || typeof payload.transactionId !== 'string') {
          return;
        }

        delinkVoucherFromTransaction(payload.voucherId, payload.transactionId);
        return;
      }

      if (payload.type === 'FINANCE_FINALIZE_VOUCHER') {
        if (typeof payload.voucherId !== 'string') {
          return;
        }

        updateVoucherStatus(payload.voucherId, 'Finalized');
        recordFinanceAudit('VOUCHER_FINALIZED', selectedSociety?.name || 'Unknown', `Finalized voucher ${payload.voucherId}.`);
        return;
      }

      if (payload.type === 'FINANCE_CREATE_VOUCHER_REVISION') {
        if (typeof payload.voucherId !== 'string') {
          return;
        }

        createVoucherRevision(payload.voucherId);
        return;
      }

      if (payload.type === 'FINANCE_UPDATE_TRANSACTION_DETAILS') {
        if (typeof payload.transactionId !== 'string' || typeof payload.updates !== 'object' || !payload.updates) {
          return;
        }

        const updates = payload.updates as Partial<ClearedTransaction>;
        setClearedTransactions((current) => current.map((transaction) => {
          if (transaction.id !== payload.transactionId) {
            return transaction;
          }

          return {
            ...transaction,
            counterpartyName: typeof updates.counterpartyName === 'string' ? updates.counterpartyName : transaction.counterpartyName,
            linkedEntity: typeof updates.linkedEntity === 'string' ? updates.linkedEntity : transaction.linkedEntity,
            invoiceRef: typeof updates.invoiceRef === 'string' ? updates.invoiceRef : transaction.invoiceRef,
            duesPeriod: typeof updates.duesPeriod === 'string' ? updates.duesPeriod : transaction.duesPeriod,
            paymentMode: typeof updates.paymentMode === 'string' ? updates.paymentMode : transaction.paymentMode,
            gstApplicable: typeof updates.gstApplicable === 'boolean' ? updates.gstApplicable : transaction.gstApplicable,
            tdsApplicable: typeof updates.tdsApplicable === 'boolean' ? updates.tdsApplicable : transaction.tdsApplicable,
            supportingInvoice: typeof updates.supportingInvoice === 'boolean' ? updates.supportingInvoice : transaction.supportingInvoice,
            billFileName: typeof updates.billFileName === 'string' ? updates.billFileName : transaction.billFileName,
            billFileDataUrl: typeof updates.billFileDataUrl === 'string' ? updates.billFileDataUrl : transaction.billFileDataUrl,
            supportingApproval: typeof updates.supportingApproval === 'boolean' ? updates.supportingApproval : transaction.supportingApproval,
            supportingReceipt: typeof updates.supportingReceipt === 'boolean' ? updates.supportingReceipt : transaction.supportingReceipt,
            remarks: typeof updates.remarks === 'string' ? updates.remarks : transaction.remarks,
          };
        }));
        setSelectedClearedTransactionId(payload.transactionId);
        recordFinanceAudit('TRANSACTION_COMPLIANCE_UPDATED', selectedSociety?.name || 'Unknown', `Updated compliance details for transaction ${payload.transactionId}.`);
        return;
      }

      if (payload.type === 'FINANCE_OPEN_OR_GENERATE_VOUCHER') {
        if (typeof payload.transactionId !== 'string') {
          return;
        }

        const targetTransaction = clearedTransactions.find((transaction) => transaction.id === payload.transactionId);
        if (!targetTransaction) {
          return;
        }

        if (targetTransaction.type !== 'Expense') {
          window.alert('Voucher generation is available only for debit expense transactions.');
          return;
        }

        generateVouchersForTransactions([targetTransaction]);
        return;
      }

      if (payload.type === 'FINANCE_ATTACH_VOUCHER_BY_TXN') {
        if (typeof payload.transactionId !== 'string') {
          return;
        }

        const existingVoucher = voucherByTransactionId[payload.transactionId];
        if (!existingVoucher) {
          window.alert('Generate voucher first, then attach it to the transaction.');
          return;
        }

        attachVoucherToTransaction(existingVoucher.id, payload.transactionId);
      }
    };

    window.addEventListener('message', messageHandler);
    return () => {
      window.removeEventListener('message', messageHandler);
    };
  }, [selectedSociety, clearedTransactions, voucherByTransactionId]);

  const openVoucherWindow = (voucher: GeneratedVoucher) => {
    const voucherTitle = `${voucher.voucherNo} (${voucher.referenceId})`;
    const popup = window.open('', '_blank', 'width=980,height=760');
    const isLocked = voucher.status === 'Finalized';

    if (!popup) {
      recordFinanceAudit(
        'VOUCHER_POPUP_BLOCKED',
        selectedSociety?.name || 'Unknown',
        `Popup blocked while opening voucher ${voucher.voucherNo}.`,
      );
      return;
    }

    const popupPayload = JSON.stringify({
      type: 'FINANCE_ATTACH_VOUCHER',
      voucherId: voucher.id,
      transactionId: voucher.transactionId,
    });

    popup.document.write(`
      <!doctype html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapeHtml(voucherTitle)}</title>
        <style>
          body {
            font-family: Georgia, "Times New Roman", serif;
            background: #f3f4f6;
            margin: 0;
            padding: 24px;
            color: #0f172a;
          }
          .toolbar {
            position: sticky;
            top: 0;
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            align-items: center;
            padding: 12px;
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            background: #ffffff;
            margin-bottom: 14px;
          }
          .toolbar button {
            border: 1px solid #0f172a;
            background: #0f172a;
            color: white;
            padding: 8px 12px;
            border-radius: 999px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
            letter-spacing: 0.04em;
            text-transform: uppercase;
          }
          .toolbar button.secondary {
            background: white;
            color: #0f172a;
          }
          .status-pill {
            border-radius: 999px;
            padding: 6px 10px;
            font-size: 12px;
            font-weight: 600;
            border: 1px solid #f59e0b;
            background: #fffbeb;
            color: #b45309;
          }
          .status-pill.attached {
            border-color: #10b981;
            background: #ecfdf5;
            color: #047857;
          }
          .sheet {
            max-width: 880px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 16px;
            padding: 28px;
            box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
          }
          .heading {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            align-items: flex-start;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 16px;
            margin-bottom: 18px;
          }
          .kicker {
            font-size: 12px;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            font-weight: 700;
            color: #475569;
            margin: 0;
          }
          .title {
            margin: 6px 0 0;
            font-size: 28px;
            line-height: 1.1;
          }
          .society {
            margin: 8px 0 0;
            color: #475569;
            font-size: 14px;
          }
          .meta-table,
          .txn-table {
            width: 100%;
            border-collapse: collapse;
          }
          .meta-table td,
          .txn-table td,
          .txn-table th {
            border: 1px solid #e2e8f0;
            padding: 10px;
            vertical-align: top;
            font-size: 14px;
          }
          .txn-table th {
            background: #f8fafc;
            text-align: left;
          }
          .amount {
            text-align: right;
            font-weight: 700;
          }
          [contenteditable="true"] {
            outline: none;
          }
          .editable:hover {
            background: #f8fafc;
          }
          .notes {
            margin-top: 14px;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 10px;
            min-height: 72px;
          }
          .signatures {
            margin-top: 20px;
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
          }
          .sig-box {
            border-top: 1px solid #94a3b8;
            padding-top: 8px;
            text-align: center;
            font-size: 12px;
            color: #334155;
            min-height: 38px;
          }
          @media print {
            body {
              background: white;
              padding: 0;
            }
            .toolbar {
              display: none;
            }
            .sheet {
              border: none;
              border-radius: 0;
              box-shadow: none;
              max-width: 100%;
            }
          }
        </style>
      </head>
      <body>
        <div class="toolbar">
          ${isLocked ? '<button onclick="createRevision()">Create Revision</button>' : '<button onclick="finalizeVoucher()">Finalize Voucher</button>'}
          <button onclick="downloadPdf()">Download PDF</button>
          <button onclick="downloadWord()">Download Word</button>
          <button class="secondary" onclick="attachVoucher()">Attach To Transaction</button>
          <button class="secondary" onclick="delinkVoucher()">Delink Voucher</button>
          <button class="secondary" onclick="window.close()">Close</button>
          <span id="attachStatus" class="status-pill${voucher.attachedToTransaction ? ' attached' : ''}">${voucher.attachedToTransaction ? 'Attached to transaction' : 'Not attached yet'} · ${escapeHtml(voucher.status)} · R${voucher.revision}</span>
        </div>

        <div id="voucherSheet" class="sheet">
          <div class="heading">
            <div>
              <p class="kicker">Payment Voucher</p>
              <h1 class="title editable" contenteditable="${isLocked ? 'false' : 'true'}">${escapeHtml(voucher.voucherNo)}</h1>
              <p class="society editable" contenteditable="${isLocked ? 'false' : 'true'}">${escapeHtml(selectedSociety?.name || 'Society Unit')}</p>
            </div>
            <table class="meta-table">
              <tr>
                <td><strong>Voucher Date</strong></td>
                <td class="editable" contenteditable="${isLocked ? 'false' : 'true'}">${escapeHtml(formatDateLabel(voucher.transactionDate))}</td>
              </tr>
              <tr>
                <td><strong>Reference / UTR</strong></td>
                <td class="editable" contenteditable="${isLocked ? 'false' : 'true'}">${escapeHtml(voucher.referenceId)}</td>
              </tr>
              <tr>
                <td><strong>Created On</strong></td>
                <td>${escapeHtml(new Date(voucher.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}</td>
              </tr>
            </table>
          </div>

          <table class="txn-table">
            <thead>
              <tr>
                <th style="width:20%;">Category</th>
                <th>Narration</th>
                <th style="width:22%;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="editable" contenteditable="${isLocked ? 'false' : 'true'}">${escapeHtml(voucher.category)}</td>
                <td class="editable" contenteditable="${isLocked ? 'false' : 'true'}">${escapeHtml(voucher.narration)}</td>
                <td class="amount editable" contenteditable="${isLocked ? 'false' : 'true'}">₹${escapeHtml(voucher.amount.toLocaleString('en-IN'))}</td>
              </tr>
            </tbody>
          </table>

          <div class="notes editable" contenteditable="${isLocked ? 'false' : 'true'}">
            Purpose / notes: Paid against approved society expense and verified with supporting bill.
          </div>

          <div class="signatures">
            <div class="sig-box editable" contenteditable="${isLocked ? 'false' : 'true'}">Prepared By</div>
            <div class="sig-box editable" contenteditable="${isLocked ? 'false' : 'true'}">Verified By</div>
            <div class="sig-box editable" contenteditable="${isLocked ? 'false' : 'true'}">Approved By</div>
          </div>
        </div>

        <script>
          const ATTACH_PAYLOAD = ${popupPayload};

          function downloadPdf() {
            window.print();
          }

          function downloadWord() {
            const html = '<html><head><meta charset="UTF-8"></head><body>' + document.getElementById('voucherSheet').outerHTML + '</body></html>';
            const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'voucher-' + ATTACH_PAYLOAD.voucherId + '.doc';
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
          }

          function attachVoucher() {
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage(ATTACH_PAYLOAD, '*');
              const statusNode = document.getElementById('attachStatus');
              statusNode.textContent = 'Attached to transaction';
              statusNode.classList.add('attached');
            }
          }

          function delinkVoucher() {
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage({
                type: 'FINANCE_DELINK_VOUCHER',
                voucherId: ATTACH_PAYLOAD.voucherId,
                transactionId: ATTACH_PAYLOAD.transactionId,
              }, '*');
              const statusNode = document.getElementById('attachStatus');
              statusNode.textContent = 'Not attached yet';
              statusNode.classList.remove('attached');
            }
          }

          function finalizeVoucher() {
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage({ type: 'FINANCE_FINALIZE_VOUCHER', voucherId: ATTACH_PAYLOAD.voucherId }, '*');
              const statusNode = document.getElementById('attachStatus');
              statusNode.textContent = statusNode.textContent.replace('Draft', 'Finalized').replace('Delinked', 'Finalized').replace('Attached', 'Finalized');
            }
          }

          function createRevision() {
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage({ type: 'FINANCE_CREATE_VOUCHER_REVISION', voucherId: ATTACH_PAYLOAD.voucherId }, '*');
            }
          }
        </script>
      </body>
      </html>
    `);

    popup.document.close();
  };

  const openTransactionDetailsWindow = (transaction: ClearedTransaction) => {
    const popup = window.open('', '_blank', 'width=1040,height=800');

    if (!popup) {
      recordFinanceAudit(
        'TRANSACTION_DETAILS_POPUP_BLOCKED',
        selectedSociety?.name || 'Unknown',
        `Popup blocked while opening transaction details for ${transaction.referenceId}.`,
      );
      return;
    }

    const initialPayload = JSON.stringify(transaction);

    popup.document.write(`
      <!doctype html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapeHtml(`Transaction ${transaction.referenceId}`)}</title>
        <style>
          body {
            font-family: Georgia, "Times New Roman", serif;
            background: #f3f4f6;
            margin: 0;
            padding: 22px;
            color: #0f172a;
          }
          .toolbar {
            position: sticky;
            top: 0;
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            align-items: center;
            padding: 12px;
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            background: #ffffff;
            margin-bottom: 14px;
          }
          .toolbar button {
            border: 1px solid #0f172a;
            background: #0f172a;
            color: white;
            padding: 8px 12px;
            border-radius: 999px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
            letter-spacing: 0.04em;
            text-transform: uppercase;
          }
          .toolbar button.secondary {
            background: white;
            color: #0f172a;
          }
          .status-pill {
            border-radius: 999px;
            padding: 6px 10px;
            font-size: 12px;
            font-weight: 600;
            border: 1px solid #cbd5e1;
            background: #f8fafc;
            color: #334155;
          }
          .status-pill.warn {
            border-color: #f59e0b;
            background: #fffbeb;
            color: #b45309;
          }
          .sheet {
            max-width: 980px;
            margin: 0 auto;
            background: white;
            border: 1px solid #cbd5e1;
            border-radius: 14px;
            padding: 22px;
          }
          .title {
            margin: 0;
            font-size: 26px;
            line-height: 1.2;
          }
          .meta {
            margin-top: 6px;
            color: #475569;
            font-size: 14px;
          }
          .grid {
            display: grid;
            gap: 12px;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            margin-top: 16px;
          }
          .field {
            display: block;
          }
          .field label {
            display: block;
            margin-bottom: 6px;
            font-size: 11px;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
            letter-spacing: 0.12em;
          }
          .field input,
          .field select,
          .field textarea {
            width: 100%;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            padding: 9px 10px;
            font-size: 14px;
            font-family: inherit;
            box-sizing: border-box;
          }
          .checks {
            margin-top: 14px;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 10px;
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
            background: #f8fafc;
          }
          .doc-line {
            margin-top: 6px;
            font-size: 12px;
            color: #475569;
          }
          .doc-line strong {
            color: #0f172a;
          }
          .checks label {
            font-size: 13px;
            color: #334155;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .notes {
            margin-top: 14px;
          }
          @media print {
            body { background: white; padding: 0; }
            .toolbar { display: none; }
            .sheet { border: none; border-radius: 0; max-width: 100%; }
          }
          @media (max-width: 900px) {
            .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .checks { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          }
        </style>
      </head>
      <body>
        <div class="toolbar">
          <button onclick="saveDetails()">Save Details</button>
          ${transaction.type === 'Expense' ? '<button onclick="openOrGenerateVoucher()">Open/Generate Voucher</button>' : ''}
          ${transaction.type === 'Expense' ? '<button class="secondary" onclick="attachVoucher()">Attach Voucher</button>' : ''}
          ${transaction.type === 'Expense' ? '<button class="secondary" onclick="viewBillDocument()">View Bill</button>' : ''}
          <button class="secondary" onclick="downloadPdf()">Download PDF</button>
          <button class="secondary" onclick="downloadWord()">Download Word</button>
          <button class="secondary" onclick="window.close()">Close</button>
          <span id="saveState" class="status-pill">Edit and save</span>
        </div>

        <div id="detailsSheet" class="sheet">
          <h1 class="title">Transaction Details: ${escapeHtml(transaction.referenceId)}</h1>
          <p class="meta">${escapeHtml(transaction.type)} · ${escapeHtml(formatDateLabel(transaction.transactionDate))} · ${escapeHtml(formatAmount(transaction.amount))}</p>

          <div class="grid">
            <div class="field">
              <label>Counterparty</label>
              <input id="counterpartyName" type="text" />
            </div>
            <div class="field">
              <label id="linkedEntityLabel">Linked Entity</label>
              <input id="linkedEntity" type="text" />
            </div>
            <div class="field">
              <label>Payment Mode</label>
              <select id="paymentMode">
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
                <option value="IMPS">IMPS</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CASH">Cash</option>
              </select>
            </div>
            <div class="field">
              <label id="invoiceOrDuesLabel">Invoice/Bill Reference</label>
              <input id="invoiceOrDues" type="text" />
              <div id="billFileLine" class="doc-line" style="display:none;">
                Bill document: <strong id="billFileNameLabel">Not added</strong>
              </div>
            </div>
            <div class="field">
              <label>GST Applicable</label>
              <select id="gstApplicable">
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </div>
            <div class="field">
              <label>TDS Applicable</label>
              <select id="tdsApplicable">
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </div>
          </div>

          <div class="checks">
            <label id="billUploadLabel" style="display:none;">
              <input id="billUpload" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" /> Add Bill Document
            </label>
            <label><input id="supportingApproval" type="checkbox" /> Reviewed &amp; Approved</label>
          </div>

          <div class="field notes">
            <label>Compliance Notes</label>
            <textarea id="remarks" rows="4"></textarea>
          </div>
        </div>

        <script>
          const TRANSACTION = ${initialPayload};
          let selectedBillFileName = TRANSACTION.billFileName || '';
          let selectedBillFileDataUrl = TRANSACTION.billFileDataUrl || '';

          function refreshMissingStatus() {
            const isIncome = TRANSACTION.type === 'Income';
            const missing = [];
            const counterparty = document.getElementById('counterpartyName').value.trim();
            const linkedEntity = document.getElementById('linkedEntity').value.trim();
            const invoiceOrDues = document.getElementById('invoiceOrDues').value.trim();
            const supportingApproval = document.getElementById('supportingApproval').checked;

            if (!counterparty) missing.push('Counterparty');
            if (!linkedEntity) missing.push(isIncome ? 'Member/Flat Link' : 'Vendor/Cost Center Link');
            if (!isIncome && !invoiceOrDues) missing.push('Invoice/Bill Reference');
            if (isIncome && !invoiceOrDues) missing.push('Dues Period');
            if (!isIncome && !selectedBillFileName) missing.push('Bill Document');
            if (!supportingApproval) missing.push('Reviewed & Approved');

            const saveState = document.getElementById('saveState');
            if (!missing.length) {
              saveState.textContent = 'Compliance ready';
              saveState.classList.remove('warn');
              return;
            }

            saveState.textContent = 'Missing: ' + missing.slice(0, 2).join(', ') + (missing.length > 2 ? ' +' + (missing.length - 2) : '');
            saveState.classList.add('warn');
          }

          function assignInitialValues() {
            const isIncome = TRANSACTION.type === 'Income';
            document.getElementById('counterpartyName').value = TRANSACTION.counterpartyName || '';
            document.getElementById('linkedEntity').value = TRANSACTION.linkedEntity || '';
            document.getElementById('paymentMode').value = TRANSACTION.paymentMode || 'NEFT';
            document.getElementById('gstApplicable').value = String(Boolean(TRANSACTION.gstApplicable));
            document.getElementById('tdsApplicable').value = String(Boolean(TRANSACTION.tdsApplicable));
            document.getElementById('supportingApproval').checked = Boolean(TRANSACTION.supportingApproval);
            document.getElementById('remarks').value = TRANSACTION.remarks || '';

            const refField = document.getElementById('invoiceOrDues');
            const refLabel = document.getElementById('invoiceOrDuesLabel');
            const linkedLabel = document.getElementById('linkedEntityLabel');
            const billUploadLabel = document.getElementById('billUploadLabel');
            const billFileLine = document.getElementById('billFileLine');
            const billFileNameLabel = document.getElementById('billFileNameLabel');
            if (isIncome) {
              refField.value = TRANSACTION.duesPeriod || '';
              refLabel.textContent = 'Dues Period';
              linkedLabel.textContent = 'Member/Flat Link';
              billUploadLabel.style.display = 'none';
              billFileLine.style.display = 'none';
            } else {
              refField.value = TRANSACTION.invoiceRef || '';
              refLabel.textContent = 'Invoice/Bill Reference';
              linkedLabel.textContent = 'Vendor/Cost Center Link';
              billUploadLabel.style.display = 'flex';
              billFileLine.style.display = 'block';
              billFileNameLabel.textContent = selectedBillFileName || 'Not added';
            }

            const billUpload = document.getElementById('billUpload');
            billUpload.addEventListener('change', (event) => {
              const input = event.target;
              if (input && input.files && input.files[0]) {
                const selectedFile = input.files[0];
                selectedBillFileName = selectedFile.name;
                const reader = new FileReader();
                reader.onload = () => {
                  selectedBillFileDataUrl = typeof reader.result === 'string' ? reader.result : '';
                  billFileNameLabel.textContent = selectedBillFileName;
                  refreshMissingStatus();
                };
                reader.readAsDataURL(selectedFile);
              }
            });

            [
              'counterpartyName',
              'linkedEntity',
              'invoiceOrDues',
              'gstApplicable',
              'tdsApplicable',
              'supportingApproval',
              'remarks',
            ].forEach((id) => {
              const node = document.getElementById(id);
              node.addEventListener('input', refreshMissingStatus);
              node.addEventListener('change', refreshMissingStatus);
            });

            refreshMissingStatus();
          }

          function buildUpdates() {
            const isIncome = TRANSACTION.type === 'Income';
            const refValue = document.getElementById('invoiceOrDues').value;
            return {
              counterpartyName: document.getElementById('counterpartyName').value,
              linkedEntity: document.getElementById('linkedEntity').value,
              paymentMode: document.getElementById('paymentMode').value,
              gstApplicable: document.getElementById('gstApplicable').value === 'true',
              tdsApplicable: document.getElementById('tdsApplicable').value === 'true',
              supportingInvoice: !isIncome && Boolean(selectedBillFileName),
              billFileName: selectedBillFileName,
              billFileDataUrl: selectedBillFileDataUrl,
              supportingApproval: document.getElementById('supportingApproval').checked,
              supportingReceipt: isIncome ? Boolean(refValue.trim()) : false,
              remarks: document.getElementById('remarks').value,
              invoiceRef: isIncome ? '' : refValue,
              duesPeriod: isIncome ? refValue : '',
            };
          }

          function postToParent(type, extra) {
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage({ type, transactionId: TRANSACTION.id, ...extra }, '*');
            }
          }

          function saveDetails() {
            postToParent('FINANCE_UPDATE_TRANSACTION_DETAILS', { updates: buildUpdates() });
            document.getElementById('saveState').textContent = 'Saved to operations';
          }

          function openOrGenerateVoucher() {
            saveDetails();
            postToParent('FINANCE_OPEN_OR_GENERATE_VOUCHER', {});
          }

          function attachVoucher() {
            saveDetails();
            postToParent('FINANCE_ATTACH_VOUCHER_BY_TXN', {});
          }

          function viewBillDocument() {
            if (!selectedBillFileDataUrl) {
              window.alert('No bill document has been attached yet.');
              return;
            }

            const billWindow = window.open(selectedBillFileDataUrl, '_blank');
            if (!billWindow) {
              window.alert('Popup blocked while opening the bill document.');
            }
          }

          function downloadPdf() {
            window.print();
          }

          function downloadWord() {
            const html = '<html><head><meta charset="UTF-8"></head><body>' + document.getElementById('detailsSheet').outerHTML + '</body></html>';
            const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'transaction-details-' + TRANSACTION.referenceId + '.doc';
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
          }

          assignInitialValues();
        </script>
      </body>
      </html>
    `);

    popup.document.close();
  };

  const openBillFromLedger = (transaction: ClearedTransaction) => {
    if (!transaction.billFileDataUrl) {
      window.alert(`No bill document is attached for ${transaction.referenceId}.`);
      return;
    }

    const billWindow = window.open(transaction.billFileDataUrl, '_blank');
    if (!billWindow) {
      window.alert('Popup blocked while opening bill document. Please allow popups for this site.');
    }
  };

  const generateVouchersForTransactions = (transactions: ClearedTransaction[]) => {
    if (!transactions.length) {
      return;
    }

    const blockedTransactions = transactions.filter((transaction) => getComplianceMissingFields(transaction).length > 0);
    if (blockedTransactions.length > 0) {
      const firstBlocked = blockedTransactions[0];
      const firstMissing = getComplianceMissingFields(firstBlocked);
      setOperationsLedgerTab('cleared');
      setSelectedClearedTransactionId(firstBlocked.id);
      window.alert(`Voucher generation blocked for ${firstBlocked.referenceId}. Missing: ${firstMissing.join(', ')}`);
      recordFinanceAudit(
        'VOUCHER_GENERATION_BLOCKED',
        selectedSociety?.name || 'Unknown',
        `Blocked voucher generation for ${blockedTransactions.length} transaction(s) due to missing compliance fields.`,
      );
      return;
    }

    const generationTime = new Date();
    const createdAt = generationTime.toISOString();
    const existingVoucherMap = new Map(generatedVouchers.map((voucher) => [voucher.transactionId, voucher]));
    const vouchersToOpen: GeneratedVoucher[] = [];
    const nextStart = generatedVouchers.length + 1;
    let generatedCounter = 0;

    const newVouchers = transactions
      .map((transaction) => {
        const existingVoucher = existingVoucherMap.get(transaction.id);
        if (existingVoucher) {
          vouchersToOpen.push(existingVoucher);
          return null;
        }

        const nextVoucher: GeneratedVoucher = {
          id: `v-${Date.now()}-${transaction.id}-${generatedCounter}`,
          voucherNo: `PV-${generationTime.getFullYear()}-${String(nextStart + generatedCounter).padStart(5, '0')}`,
          transactionId: transaction.id,
          transactionDate: transaction.transactionDate,
          referenceId: transaction.referenceId,
          category: transaction.category,
          narration: transaction.narration,
          amount: transaction.amount,
          createdAt,
          status: 'Draft',
          revision: 1,
          attachedToTransaction: false,
        };

        generatedCounter += 1;
        vouchersToOpen.push(nextVoucher);
        return nextVoucher;
      })
      .filter((voucher): voucher is GeneratedVoucher => Boolean(voucher));

    if (newVouchers.length > 0) {
      setGeneratedVouchers((current) => [...newVouchers, ...current]);
      recordFinanceAudit(
        'VOUCHER_GENERATED',
        selectedSociety?.name || 'Unknown',
        `Generated ${newVouchers.length} voucher(s) for cleared expense transactions.`,
      );
    }

    const selectedIds = new Set(transactions.map((transaction) => transaction.id));
    setSelectedVoucherTxnIds((current) => current.filter((id) => !selectedIds.has(id)));

    vouchersToOpen.forEach((voucher) => {
      openVoucherWindow(voucher);
    });

    if (!newVouchers.length && vouchersToOpen.length) {
      recordFinanceAudit(
        'VOUCHER_OPENED',
        selectedSociety?.name || 'Unknown',
        `Opened ${vouchersToOpen.length} existing voucher(s).`,
      );
    }
  };

  const filteredMatchingQueue = useMemo(() => {
    if (queueView === 'credit') {
      return matchingQueue.filter((item) => item.direction === 'Credit');
    }

    if (queueView === 'debit') {
      return matchingQueue.filter((item) => item.direction === 'Debit');
    }

    return matchingQueue;
  }, [matchingQueue, queueView]);

  const categoryUsageStats = useMemo(() => {
    const usageMap: Record<string, { pending: number; cleared: number; expenses: number; total: number }> = {};

    financeCategories.forEach((category) => {
      const pending = matchingQueue.filter((item) => item.selectedCategory === category.label).length;
      const cleared = clearedTransactions.filter((transaction) => transaction.category === category.label).length;
      const expense = expenses.filter((entry) => entry.category === category.label).length;
      usageMap[category.id] = {
        pending,
        cleared,
        expenses: expense,
        total: pending + cleared + expense,
      };
    });

    return usageMap;
  }, [financeCategories, matchingQueue, clearedTransactions, expenses]);

  const sortedCategoryMaster = useMemo(
    () => [...financeCategories].sort((left, right) => left.sortOrder - right.sortOrder || left.label.localeCompare(right.label)),
    [financeCategories],
  );

  const filteredCategoryMaster = useMemo(() => {
    if (categoryUsageFilter === 'all') {
      return sortedCategoryMaster;
    }

    return sortedCategoryMaster.filter((category) => {
      const totalUsage = categoryUsageStats[category.id]?.total ?? 0;
      return categoryUsageFilter === 'in-use' ? totalUsage > 0 : totalUsage === 0;
    });
  }, [sortedCategoryMaster, categoryUsageStats, categoryUsageFilter]);

  const recordFinanceAudit = (actionType: string, unitNo: string, description: string) => {
    const now = new Date();
    const timestamp = `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    const entry: AuditLogEntry = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp,
      module: 'Finance',
      operator: 'M. Joshi (Manager)',
      actionType,
      unitNo,
      description,
    };

    setFinanceAuditLogs((current) => [entry, ...current]);
    logGlobalAction?.('Finance', 'M. Joshi (Manager)', actionType, unitNo, description);
  };

  const exportForAudit = (preset: string) => {
    const lines = Object.entries(expensesByCategory).map(
      ([category, total]) => `${category}: ${formatAmount(total)}`,
    );
    setAuditExport([
      `${preset} export generated on ${new Date().toLocaleDateString('en-IN')}:`,
      `Unit: ${selectedSociety?.name || 'Unknown'}`,
      ...lines,
    ].join('\n'));
    recordFinanceAudit('AUDIT_EXPORT', selectedSociety?.name || 'Unknown', `Generated ${preset} export for audit and statutory review.`);
  };

  const getCategoryUsageGuard = (categoryLabel: string) => {
    const pendingQueueMatches = matchingQueue.filter((item) => item.selectedCategory === categoryLabel).length;
    const draftExpenseMatch = expenseForm.category === categoryLabel;
    return { pendingQueueMatches, draftExpenseMatch };
  };

  const executeCategoryDeactivate = (categoryId: string) => {
    setFinanceCategories((current) => current.map((category) => {
      if (category.id !== categoryId) {
        return category;
      }
      return { ...category, isActive: false };
    }));
  };

  const handleToggleCategoryStatus = (categoryId: string) => {
    const currentCategory = financeCategories.find((category) => category.id === categoryId);

    if (!currentCategory) {
      return;
    }

    if (currentCategory.isActive) {
      const usage = getCategoryUsageGuard(currentCategory.label);
      if (usage.pendingQueueMatches > 0 || usage.draftExpenseMatch) {
        setDeactivateGuard({
          categoryId: currentCategory.id,
          categoryLabel: currentCategory.label,
          pendingQueueMatches: usage.pendingQueueMatches,
          draftExpenseMatch: usage.draftExpenseMatch,
        });
        return;
      }

      executeCategoryDeactivate(currentCategory.id);
      recordFinanceAudit('CATEGORY_MASTER_UPDATED', selectedSociety?.name || 'Unknown', `Deactivated finance category ${currentCategory.label}.`);
      return;
    }

    setFinanceCategories((current) => current.map((category) => {
      if (category.id !== categoryId) {
        return category;
      }
      return { ...category, isActive: true };
    }));
    recordFinanceAudit('CATEGORY_MASTER_UPDATED', selectedSociety?.name || 'Unknown', `Activated finance category ${currentCategory.label}.`);
  };

  const handleForceDeactivateCategory = () => {
    if (!deactivateGuard) {
      return;
    }

    executeCategoryDeactivate(deactivateGuard.categoryId);
    recordFinanceAudit(
      'CATEGORY_MASTER_UPDATED',
      selectedSociety?.name || 'Unknown',
      `Force-deactivated finance category ${deactivateGuard.categoryLabel} while in-use warning was present.`,
    );
    setDeactivateGuard(null);
  };

  const handleCreateCategory = () => {
    const normalizedLabel = normalizeCategoryLabel(categoryDraft.label);

    if (!normalizedLabel) {
      setCategoryDraftError('Category label is required.');
      return;
    }

    const duplicateExists = financeCategories.some((category) => normalizeCategoryLabel(category.label) === normalizedLabel);
    if (duplicateExists) {
      setCategoryDraftError('This category already exists.');
      return;
    }

    const idBase = buildCategoryId(normalizedLabel);
    const duplicateCount = financeCategories.filter((category) => category.id.startsWith(idBase)).length;
    const finalId = duplicateCount ? `${idBase}-${duplicateCount + 1}` : idBase;

    const nextCategory: FinanceCategory = {
      id: finalId,
      label: categoryDraft.label.trim(),
      direction: categoryDraft.direction,
      isSystemDefault: false,
      isActive: true,
      sortOrder: Math.max(0, ...financeCategories.map((category) => category.sortOrder)) + 1,
    };

    setFinanceCategories((current) => [...current, nextCategory]);
    setCategoryDraft({ label: '', direction: 'Debit' });
    setCategoryDraftError(null);
    recordFinanceAudit('CATEGORY_MASTER_UPDATED', selectedSociety?.name || 'Unknown', `Added finance category ${nextCategory.label} (${nextCategory.direction}).`);
  };

  const handleStartCategoryRename = (category: FinanceCategory) => {
    setEditingCategoryId(category.id);
    setEditingCategoryLabel(category.label);
    setEditingCategoryError(null);
  };

  const handleCancelCategoryRename = () => {
    setEditingCategoryId(null);
    setEditingCategoryLabel('');
    setEditingCategoryError(null);
  };

  const handleSaveCategoryRename = () => {
    if (!editingCategoryId) {
      return;
    }

    const targetCategory = financeCategories.find((category) => category.id === editingCategoryId);
    if (!targetCategory) {
      handleCancelCategoryRename();
      return;
    }

    const nextLabel = editingCategoryLabel.trim();
    const normalizedNextLabel = normalizeCategoryLabel(nextLabel);

    if (!normalizedNextLabel) {
      setEditingCategoryError('Category label is required.');
      return;
    }

    const duplicateCategory = financeCategories.find((category) => (
      category.id !== targetCategory.id && normalizeCategoryLabel(category.label) === normalizedNextLabel
    ));

    if (!duplicateCategory) {
      setFinanceCategories((current) => current.map((category) => (
        category.id === targetCategory.id ? { ...category, label: nextLabel } : category
      )));

      setMatchingQueue((current) => current.map((item) => (
        item.selectedCategory === targetCategory.label ? { ...item, selectedCategory: nextLabel } : item
      )));
      setClearedTransactions((current) => current.map((transaction) => (
        transaction.category === targetCategory.label ? { ...transaction, category: nextLabel } : transaction
      )));
      setExpenses((current) => current.map((expense) => (
        expense.category === targetCategory.label ? { ...expense, category: nextLabel } : expense
      )));

      recordFinanceAudit('CATEGORY_MASTER_UPDATED', selectedSociety?.name || 'Unknown', `Renamed finance category ${targetCategory.label} to ${nextLabel}.`);
      handleCancelCategoryRename();
      return;
    }

    // Merge into the existing category when the new label already exists.
    setMatchingQueue((current) => current.map((item) => (
      item.selectedCategory === targetCategory.label ? { ...item, selectedCategory: duplicateCategory.label } : item
    )));
    setClearedTransactions((current) => current.map((transaction) => (
      transaction.category === targetCategory.label ? { ...transaction, category: duplicateCategory.label } : transaction
    )));
    setExpenses((current) => current.map((expense) => (
      expense.category === targetCategory.label ? { ...expense, category: duplicateCategory.label } : expense
    )));

    setFinanceCategories((current) => current.map((category) => {
      if (category.id !== targetCategory.id) {
        return category;
      }
      return {
        ...category,
        isActive: false,
      };
    }));

    recordFinanceAudit(
      'CATEGORY_MASTER_UPDATED',
      selectedSociety?.name || 'Unknown',
      `Merged finance category ${targetCategory.label} into ${duplicateCategory.label}.`,
    );
    handleCancelCategoryRename();
  };

  const handleAddExpense = () => {
    const amount = Number(expenseForm.amount || 0);
    if (!expenseForm.date || !expenseForm.description || !expenseForm.category || !amount) {
      return;
    }

    setExpenses((current) => [
      {
        id: `exp-${Date.now()}`,
        date: expenseForm.date,
        description: expenseForm.description,
        category: expenseForm.category,
        amount,
        requiresVoucher: amount > 5000,
      },
      ...current,
    ]);
    recordFinanceAudit('EXPENSE_ENTRY', selectedSociety?.name || 'Unknown', `Recorded ${expenseForm.description} (${formatAmount(amount)})`);
    setExpenseForm({ date: '', description: '', category: '', amount: '' });
    setShowExpenseModal(false);
  };

  const handleStatementImport = (transactions: UnifiedTransaction[]) => {
    const importedQueueItems = transactions.map((transaction) => ({
      id: `mq-${Date.now()}-${Math.random()}`,
      transactionDate: transaction.transactionDate,
      referenceId: transaction.referenceId,
      narration: transaction.narration,
      direction: transaction.direction,
      amount: transaction.amount,
      status: 'Pending' as const,
      suggestedFlatCategory: transaction.direction === 'Credit' ? 'Maintenance • Income' : 'Common Area • Expense',
      selectedCategory: getDefaultCategoryForDirection(transaction.direction),
    }));

    setMatchingQueue((current) => [...importedQueueItems, ...current]);
    recordFinanceAudit('STATEMENT_IMPORT', selectedSociety?.name || 'Unknown', `Imported ${transactions.length} bank statement rows into the matching queue.`);
    setShowStatementWizard(false);
  };

  const handleApproveQueueItem = (item: MatchingQueueItem) => {
    setMatchingQueue((current) => current.filter((queueItem) => queueItem.id !== item.id));
    setClearedTransactions((current) => [{
      id: `ct-${Date.now()}-${Math.random()}`,
      transactionDate: item.transactionDate,
      referenceId: item.referenceId,
      type: item.direction === 'Credit' ? 'Income' : 'Expense',
      category: item.selectedCategory,
      narration: item.narration,
      amount: item.amount,
      voucherAttached: false,
      counterpartyName: '',
      linkedEntity: '',
      invoiceRef: '',
      duesPeriod: '',
      paymentMode: 'NEFT',
      gstApplicable: false,
      tdsApplicable: false,
      supportingInvoice: false,
      billFileName: '',
      billFileDataUrl: '',
      supportingApproval: false,
      supportingReceipt: false,
      remarks: '',
    }, ...current]);
    recordFinanceAudit('MATCH_APPROVED', selectedSociety?.name || 'Unknown', `Treasurer approved ${item.referenceId} for ${item.narration} under ${item.selectedCategory}.`);
  };

  const applyPresetRange = (preset: 'This Month' | 'Q1 FY26-27' | 'Full Year') => {
    const range = getRangeForPreset(preset);
    setAnalyticsPreset(preset);
    setAnalyticsStartDate(range.start);
    setAnalyticsEndDate(range.end);
  };

  const passiveSyncBadge = 'Live Bank Sync: Active';
  const reconciledBadge = 'Last Reconciled: Today, 10:30 AM';
  const financialAuditLogs = financeAuditLogs.filter((entry) => entry.module === 'Finance');

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="mx-auto max-w-[1440px] space-y-8">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 self-start mb-4 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg shadow"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>
        )}
        <header className="rounded-3xl border border-slate-200 bg-white px-8 py-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Finance command center</p>
              <h1 className="mt-3 text-3xl font-semibold text-slate-900">Audit-ready society finance hub</h1>
              {selectedSociety && <p className="mt-2 text-sm text-slate-600">Managing finances for {selectedSociety.name}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                {financeTab === 'dashboard' ? passiveSyncBadge : reconciledBadge}
              </span>
            </div>
          </div>
        </header>

        {/* Tab Navigation */}
        <div className="flex gap-1 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setFinanceTab('dashboard')}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-colors ${
              financeTab === 'dashboard' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Finance Dashboard
          </button>
          <button
            type="button"
            onClick={() => setFinanceTab('operations')}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-colors ${
              financeTab === 'operations' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Bank &amp; Cash Operations
          </button>
          <button
            type="button"
            onClick={() => setFinanceTab('audit')}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-colors ${
              financeTab === 'audit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Audit &amp; Statutory Compliance
          </button>
        </div>

        {financeTab === 'dashboard' && (
          <>
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                    <IndianRupee className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Total Liquid Balance</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-900">{formatAmount(totalLiquidBalance)}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Total Reserves (FDs)</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-900">{formatAmount(totalReserves)}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <Receipt className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Petty Cash</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-900">{formatAmount(pettyCash)}</p>
                  </div>
                </div>
              </div>
            </div>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Detail Snapshot</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Today&apos;s Finance Control View</h2>
                </div>
                <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${snapshotFreshness.toneClass}`}>
                  Data Status: {snapshotFreshness.label}
                </span>
              </div>

              <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Coverage Period</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{statementPeriodLabel}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Latest Uploaded Statement</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{latestUploadedStatementMonth || 'Not uploaded'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Freshness Note</p>
                  <p className="mt-1 text-sm text-slate-700">{snapshotFreshness.message}</p>
                </div>
              </div>

              <p className="text-sm text-slate-600">
                Snapshot metrics are intentionally minimized in this view. Use the Bank Accounts, Fixed Deposits, and Analytics sections below for detailed exploration.
              </p>
            </section>

            <section className="rounded-3xl border border-sky-200 bg-sky-50/70 border-l-4 border-l-sky-500 p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">Bank Accounts</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Savings & Current Accounts</h2>
                </div>
                <div className="rounded-full border border-sky-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
                  View-only monitoring
                </div>
              </div>
              <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-3">
                <table className="min-w-full text-left text-sm text-slate-700">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 font-semibold text-slate-600">Bank Name</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">A/c Last 4</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-right">Current Balance</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-center">Statement Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bankAccounts.map((acc) => {
                      const now = new Date();
                      const monthLabel = now.toLocaleString('en-US', { month: 'short', year: 'numeric' });
                      const hasStatement = statementMonths.some((month) => month.month === monthLabel && month.hasStatement);
                      return (
                        <tr key={acc.id} className="border-t border-slate-200 odd:bg-slate-50">
                          <td className="px-3 py-3 text-slate-800">{acc.bank}</td>
                          <td className="px-3 py-3 text-slate-800">{acc.accountNumberLast4}</td>
                          <td className="px-3 py-3 text-right font-semibold text-slate-900">{formatAmount(acc.balance)}</td>
                          <td className="px-3 py-3 text-center">
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${hasStatement ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {hasStatement ? 'Reconciled' : 'Awaiting reconciliation'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-3xl border border-amber-200 bg-amber-50/70 border-l-4 border-l-amber-500 p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Fixed Deposits</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Active FDs</h2>
                </div>
                <div className="text-sm font-semibold text-slate-700">Interest Accrued: <span className="text-amber-700">{formatAmount(totalInterestAccrued)}</span></div>
              </div>
              <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-3">
                <table className="min-w-full text-left text-sm text-slate-700">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 font-semibold text-slate-600">FD Receipt No</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Principal</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Interest Rate (%)</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Maturity Date</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fixedDeposits.map((fd) => {
                      const maturity = new Date(fd.maturity);
                      const now = new Date();
                      const daysToMaturity = Math.ceil((maturity.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                      const maturityLabel = maturity.toLocaleString('en-US', { day: '2-digit', month: 'short', year: '2-digit' });
                      return (
                        <tr key={fd.id} className="border-t border-slate-200 odd:bg-slate-50">
                          <td className="px-3 py-3 text-slate-800">{fd.receipt}</td>
                          <td className="px-3 py-3 text-slate-800">{formatAmount(fd.principal)}</td>
                          <td className="px-3 py-3 text-slate-800">{fd.rate}%</td>
                          <td className="px-3 py-3 text-slate-800">{maturityLabel}</td>
                          <td className="px-3 py-3 text-center">
                            {daysToMaturity > 0 && daysToMaturity <= 30 ? (
                              <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">Renewal due</span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Healthy</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Income &amp; Expense Analytics</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Income &amp; Expenditure Analytics Engine</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['This Month', 'Q1 FY26-27', 'Full Year'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyPresetRange(preset)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${analyticsPreset === preset ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Start Date</span>
                  <input
                    type="date"
                    value={analyticsStartDate}
                    onChange={(event) => setAnalyticsStartDate(event.target.value)}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">End Date</span>
                  <input
                    type="date"
                    value={analyticsEndDate}
                    onChange={(event) => setAnalyticsEndDate(event.target.value)}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
                <label className="block lg:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
                  <select
                    value={analyticsCategory}
                    onChange={(event) => setAnalyticsCategory(event.target.value)}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option>All Categories</option>
                    {analyticsCategoryOptions.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Category Breakdown</h3>
                <div className="mt-4 space-y-4">
                  {categoryBreakdown.length > 0 ? categoryBreakdown.map((entry) => (
                    <div key={entry.category}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-800">{entry.category}</span>
                        <span className="text-slate-500">{entry.percent}%</span>
                      </div>
                      <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200">
                        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-500" style={{ width: `${entry.percent}%` }} />
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{formatAmount(entry.total)}</div>
                    </div>
                  )) : (
                    <p className="text-sm text-slate-500">No expense activity found for the selected range.</p>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {financeTab === 'operations' && (
          <div className="space-y-6">
            <section className="sticky top-4 z-10 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur">
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">Compliance Ready</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{complianceCoveragePercent}%</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">Open Exceptions</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{complianceExceptions.length}</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">Voucher Coverage</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{voucherAttachedCoveragePercent}%</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">Bill Coverage</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{billAttachedCoveragePercent}%</p>
                </div>
              </div>
            </section>

            <div>
              <BankStatementImporter
                onImport={handleStatementImport}
                onCancel={() => setShowStatementWizard(false)}
                logGlobalAction={logGlobalAction}
              />
            </div>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Transaction Workbench</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">
                    {operationsLedgerTab === 'unmatched' ? 'Unmatched bank credits and debits' : 'Approved and reconciled transactions'}
                  </h2>
                </div>
                <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                  {operationsLedgerTab === 'unmatched' ? `${pendingQueueCount} pending` : `${sortedReconciledTransactions.length} rows`}
                </div>
              </div>

              <div className="mb-4 flex gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <button
                  type="button"
                  onClick={() => setOperationsLedgerTab('unmatched')}
                  className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] ${operationsLedgerTab === 'unmatched' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                >
                  Unmatched Queue
                </button>
                <button
                  type="button"
                  onClick={() => setOperationsLedgerTab('cleared')}
                  className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] ${operationsLedgerTab === 'cleared' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                >
                  Cleared Ledger
                </button>
              </div>

              {operationsLedgerTab === 'unmatched' ? (
                <>
                  <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                    {[
                      { key: 'all', label: 'All Statement Rows' },
                      { key: 'credit', label: 'Credit Entries Only' },
                      { key: 'debit', label: 'Debit Entries Only' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setQueueView(tab.key as 'all' | 'credit' | 'debit')}
                        className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${queueView === tab.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                      >
                        {tab.label}
                      </button>
                    ))}
                    <p className="ml-auto pr-2 text-xs text-slate-500">
                      Showing {filteredMatchingQueue.length} of {matchingQueue.length} rows in original statement sequence.
                    </p>
                  </div>
                  <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-slate-50 p-3">
                    <table className="min-w-full text-left text-sm text-slate-700">
                      <thead>
                        <tr>
                          <th className="px-3 py-2 font-semibold text-slate-600">Date</th>
                          <th className="px-3 py-2 font-semibold text-slate-600">Raw Narration String</th>
                          <th className="px-3 py-2 font-semibold text-slate-600">Direction</th>
                          <th className="px-3 py-2 font-semibold text-slate-600">Amount</th>
                          <th className="px-3 py-2 font-semibold text-slate-600">Suggested Flat / Category</th>
                          <th className="px-3 py-2 font-semibold text-slate-600">Finance Category</th>
                          <th className="px-3 py-2 font-semibold text-slate-600 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMatchingQueue.map((item) => (
                          <tr key={item.id} className="border-t border-slate-200 odd:bg-white">
                            <td className="px-3 py-3 text-slate-800">{formatDateLabel(item.transactionDate)}</td>
                            <td className="px-3 py-3 text-slate-800">{item.narration}</td>
                            <td className="px-3 py-3 text-slate-700">{item.direction}</td>
                            <td className={`px-3 py-3 font-semibold ${item.direction === 'Credit' ? 'text-emerald-600' : 'text-red-600'}`}>{formatAmount(item.amount)}</td>
                            <td className="px-3 py-3 text-slate-700">{item.suggestedFlatCategory}</td>
                            <td className="px-3 py-3 text-slate-700">
                              <select
                                value={item.selectedCategory}
                                onChange={(event) => {
                                  const nextCategory = event.target.value;
                                  setMatchingQueue((current) => current.map((queueItem) => (
                                    queueItem.id === item.id
                                      ? { ...queueItem, selectedCategory: nextCategory }
                                      : queueItem
                                  )));
                                }}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                              >
                                {((item.direction === 'Credit' ? creditCategoryOptions : debitCategoryOptions).includes(item.selectedCategory)
                                  ? (item.direction === 'Credit' ? creditCategoryOptions : debitCategoryOptions)
                                  : [item.selectedCategory, ...(item.direction === 'Credit' ? creditCategoryOptions : debitCategoryOptions)]).map((category) => (
                                  <option key={category} value={category}>{category}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleApproveQueueItem(item)}
                                className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                Approve Match
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredMatchingQueue.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-400">No rows available in this view. Switch tabs to see other statement entries.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-2 xl:grid-cols-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Start Date</span>
                      <input
                        type="date"
                        value={clearedStartDate}
                        onChange={(event) => setClearedStartDate(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">End Date</span>
                      <input
                        type="date"
                        value={clearedEndDate}
                        onChange={(event) => setClearedEndDate(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Transaction Ref / UTR</span>
                      <input
                        type="text"
                        value={clearedRefFilter}
                        onChange={(event) => setClearedRefFilter(event.target.value)}
                        placeholder="Filter by UTR or ref"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Type</span>
                      <select
                        value={clearedTypeFilter}
                        onChange={(event) => setClearedTypeFilter(event.target.value as 'All Types' | 'Income' | 'Expense')}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="All Types">All Types</option>
                        <option value="Income">Income</option>
                        <option value="Expense">Expense</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Category</span>
                      <select
                        value={clearedCategory}
                        onChange={(event) => setClearedCategory(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="All Categories">All Categories</option>
                        {clearedCategoryOptions.map((category) => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Narration</span>
                      <input
                        type="text"
                        value={clearedNarrationFilter}
                        onChange={(event) => setClearedNarrationFilter(event.target.value)}
                        placeholder="Filter by narration text"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                    </label>
                  </div>
                  <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                    <select
                      value={selectedFilterPreset}
                      onChange={(event) => {
                        const nextPreset = event.target.value;
                        setSelectedFilterPreset(nextPreset);
                        if (nextPreset) {
                          applyFilterPreset(nextPreset);
                        }
                      }}
                      className="min-w-[240px] rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    >
                      <option value="">Saved views</option>
                      {savedFilterPresets.map((preset) => (
                        <option key={preset} value={preset}>{getFilterPresetLabel(preset)}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={saveCurrentViewPreset}
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700 hover:bg-slate-100"
                    >
                      Save View
                    </button>
                    <button
                      type="button"
                      onClick={removeSelectedViewPreset}
                      disabled={!selectedFilterPreset}
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Delete View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setClearedRefFilter('');
                        setClearedTypeFilter('All Types');
                        setClearedCategory('All Categories');
                        setClearedSortField('date');
                        setClearedSortDirection('desc');
                        setClearedNarrationFilter('');
                        const sortedDates = [...clearedTransactions]
                          .map((transaction) => transaction.transactionDate)
                          .sort((left, right) => left.localeCompare(right));
                        setClearedStartDate(sortedDates[0] || '');
                        setClearedEndDate(sortedDates[sortedDates.length - 1] || '');
                      }}
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700 hover:bg-slate-100"
                    >
                      Clear Filters
                    </button>
                    <p className="text-xs text-slate-500">Click column headers to sort.</p>
                    <p className="ml-auto pr-2 text-xs text-slate-500">
                      Showing {sortedReconciledTransactions.length} of {clearedTransactions.length} ledger rows.
                    </p>
                    <p className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                      Compliance ready: {complianceReadyCount}/{clearedTransactions.length}
                    </p>
                  </div>
                  <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-slate-50 p-3">
                    <table className="min-w-full text-left text-sm text-slate-700">
                      <thead>
                        <tr>
                          <th className="px-3 py-2 font-semibold text-slate-600">
                            <button type="button" onClick={() => handleClearedSort('date')} className="inline-flex items-center gap-1 hover:text-slate-900">
                              Date{clearedSortField === 'date' ? (clearedSortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                            </button>
                          </th>
                          <th className="px-3 py-2 font-semibold text-slate-600">
                            <button type="button" onClick={() => handleClearedSort('referenceId')} className="inline-flex items-center gap-1 hover:text-slate-900">
                              Transaction Ref/UTR{clearedSortField === 'referenceId' ? (clearedSortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                            </button>
                          </th>
                          <th className="px-3 py-2 font-semibold text-slate-600">
                            <button type="button" onClick={() => handleClearedSort('type')} className="inline-flex items-center gap-1 hover:text-slate-900">
                              Type{clearedSortField === 'type' ? (clearedSortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                            </button>
                          </th>
                          <th className="px-3 py-2 font-semibold text-slate-600">
                            <button type="button" onClick={() => handleClearedSort('category')} className="inline-flex items-center gap-1 hover:text-slate-900">
                              Category{clearedSortField === 'category' ? (clearedSortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                            </button>
                          </th>
                          <th className="px-3 py-2 font-semibold text-slate-600">
                            <button type="button" onClick={() => handleClearedSort('narration')} className="inline-flex items-center gap-1 hover:text-slate-900">
                              Narration{clearedSortField === 'narration' ? (clearedSortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                            </button>
                          </th>
                          <th className="px-3 py-2 font-semibold text-slate-600 text-right">Amount (CR/DR)</th>
                          <th className="px-3 py-2 font-semibold text-slate-600 text-center">Compliance</th>
                          <th className="px-3 py-2 font-semibold text-slate-600 text-center">Voucher</th>
                          <th className="px-3 py-2 font-semibold text-slate-600 text-center">Docs</th>
                          <th className="px-3 py-2 font-semibold text-slate-600 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedReconciledTransactions.map((transaction) => {
                          const complianceTone = getComplianceTone(transaction);
                          const missingFields = getComplianceMissingFields(transaction);

                          return (
                          <tr key={transaction.id} className={`border-t border-slate-200 odd:bg-white ${selectedClearedTransactionId === transaction.id ? 'bg-indigo-50/60' : ''}`}>
                            <td className="px-3 py-3 text-slate-800">{formatDateLabel(transaction.transactionDate)}</td>
                            <td className="px-3 py-3 text-slate-800">{transaction.referenceId}</td>
                            <td className="px-3 py-3 text-slate-800">{transaction.type}</td>
                            <td className="px-3 py-3 text-slate-800">{transaction.category}</td>
                            <td className="px-3 py-3 text-slate-800">{transaction.narration}</td>
                            <td className={`px-3 py-3 text-right font-semibold ${transaction.type === 'Income' ? 'text-emerald-700' : 'text-red-600'}`}>
                              {transaction.type === 'Income' ? 'CR' : 'DR'} {formatAmount(transaction.amount)}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${complianceTone.className}`}>
                                {complianceTone.label}
                              </span>
                              {missingFields.length > 0 && (
                                <>
                                  <p className="mt-1 text-[10px] text-slate-500">{missingFields.length} pending</p>
                                  <p className="mt-1 max-w-[170px] truncate text-[10px] text-amber-700" title={missingFields.join(', ')}>
                                    Missing: {missingFields.join(', ')}
                                  </p>
                                </>
                              )}
                            </td>
                            <td className="px-3 py-3 text-center">
                              {transaction.voucherAttached ? <Paperclip className="mx-auto h-4 w-4 text-slate-600" /> : <span className="text-xs text-slate-400">-</span>}
                            </td>
                            <td className="px-3 py-3 text-center">
                              {transaction.type === 'Expense' ? (
                                transaction.billFileDataUrl ? (
                                  <button
                                    type="button"
                                    onClick={() => openBillFromLedger(transaction)}
                                    className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    Open Bill
                                  </button>
                                ) : (
                                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Missing</span>
                                )
                              ) : (
                                <span className="text-xs text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedClearedTransactionId(transaction.id);
                                  openTransactionDetailsWindow(transaction);
                                }}
                                className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Open
                              </button>
                            </td>
                          </tr>
                          );
                        })}
                        {sortedReconciledTransactions.length === 0 && (
                          <tr>
                            <td colSpan={10} className="px-4 py-8 text-center text-slate-400">No cleared transactions in this view. Adjust filters and try again.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                </>
              )}
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Voucher Generation Desk</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Generate vouchers for single or multiple debit transactions</h2>
                </div>
                <div className="text-sm text-slate-600">
                  {debitTransactionsForVoucher.length} debit rows available
                </div>
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={allVoucherRowsSelected}
                    onChange={(event) => {
                      if (event.target.checked) {
                        setSelectedVoucherTxnIds(debitTransactionsForVoucher.map((transaction) => transaction.id));
                        return;
                      }
                      setSelectedVoucherTxnIds([]);
                    }}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Select all debit rows
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const selectedTransactions = debitTransactionsForVoucher.filter((transaction) => selectedVoucherTxnIds.includes(transaction.id));
                    generateVouchersForTransactions(selectedTransactions);
                  }}
                  disabled={selectedVoucherTxnIds.length === 0}
                  className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  Generate Selected Vouchers
                </button>
                <span className="text-xs text-slate-500">Selected: {selectedVoucherTxnIds.length}</span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <table className="min-w-full text-left text-sm text-slate-700">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-center">Select</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Date</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Ref / UTR</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Category</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Narration</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-right">Amount</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-center">Voucher</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debitTransactionsForVoucher.map((transaction) => (
                      <tr key={transaction.id} className="border-t border-slate-200 odd:bg-white">
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedVoucherTxnIds.includes(transaction.id)}
                            onChange={(event) => {
                              if (event.target.checked) {
                                setSelectedVoucherTxnIds((current) => [...new Set([...current, transaction.id])]);
                                return;
                              }
                              setSelectedVoucherTxnIds((current) => current.filter((id) => id !== transaction.id));
                            }}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-3 py-3 text-slate-800">{formatDateLabel(transaction.transactionDate)}</td>
                        <td className="px-3 py-3 text-slate-800">{transaction.referenceId}</td>
                        <td className="px-3 py-3 text-slate-800">{transaction.category}</td>
                        <td className="px-3 py-3 text-slate-800">{transaction.narration}</td>
                        <td className="px-3 py-3 text-right font-semibold text-red-600">DR {formatAmount(transaction.amount)}</td>
                        <td className="px-3 py-3 text-center">
                          {transaction.voucherAttached
                            ? <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Generated</span>
                            : <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Pending</span>}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => generateVouchersForTransactions([transaction])}
                            className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {voucherByTransactionId[transaction.id] ? 'Open Voucher' : 'Generate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {debitTransactionsForVoucher.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-400">No cleared debit transactions available for voucher generation.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">Generated Vouchers</p>
                  <p className="text-xs text-slate-500">{generatedVouchers.length} created</p>
                </div>
                <div className="max-h-56 overflow-y-auto">
                  <table className="min-w-full text-left text-xs text-slate-700">
                    <thead>
                      <tr>
                        <th className="px-2 py-2 font-semibold text-slate-600">Voucher No</th>
                        <th className="px-2 py-2 font-semibold text-slate-600">Ref</th>
                        <th className="px-2 py-2 font-semibold text-slate-600 text-right">Amount</th>
                        <th className="px-2 py-2 font-semibold text-slate-600">Status</th>
                        <th className="px-2 py-2 font-semibold text-slate-600 text-center">Action</th>
                        <th className="px-2 py-2 font-semibold text-slate-600">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {generatedVouchers.map((voucher) => (
                        <tr key={voucher.id} className="border-t border-slate-200 odd:bg-white">
                          <td className="px-2 py-2 font-semibold text-slate-800">{voucher.voucherNo}</td>
                          <td className="px-2 py-2 text-slate-700">{voucher.referenceId}</td>
                          <td className="px-2 py-2 text-right text-slate-700">{formatAmount(voucher.amount)}</td>
                          <td className="px-2 py-2 text-slate-700">
                            <div className="flex flex-wrap gap-1">
                              <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${voucher.status === 'Finalized' ? 'bg-slate-900 text-white' : voucher.status === 'Attached' ? 'bg-emerald-100 text-emerald-700' : voucher.status === 'Delinked' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                                {voucher.status}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">
                                Rev {voucher.revision}
                              </span>
                            </div>
                          </td>
                          <td className="px-2 py-2 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => openVoucherWindow(voucher)}
                                className="rounded-full border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Open
                              </button>
                              {voucher.status !== 'Finalized' && (
                                <button
                                  type="button"
                                  onClick={() => updateVoucherStatus(voucher.id, 'Finalized')}
                                  className="rounded-full border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Finalize
                                </button>
                              )}
                              {voucher.status === 'Finalized' && (
                                <button
                                  type="button"
                                  onClick={() => createVoucherRevision(voucher.id)}
                                  className="rounded-full border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Revise
                                </button>
                              )}
                              {!voucher.attachedToTransaction && (
                                <button
                                  type="button"
                                  onClick={() => attachVoucherToTransaction(voucher.id, voucher.transactionId)}
                                  className="rounded-full bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white hover:bg-slate-800"
                                >
                                  Attach
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-2 text-slate-600">{new Date(voucher.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                        </tr>
                      ))}
                      {generatedVouchers.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-2 py-4 text-center text-slate-400">No vouchers generated yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}

        {financeTab === 'audit' && (
          <div className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Audit &amp; Statutory Compliance</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Compliance Readiness Board</h2>
                </div>
                <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                  {complianceExceptions.length} open exception(s)
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Compliance Coverage</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{complianceCoveragePercent}%</p>
                  <p className="mt-1 text-xs text-slate-500">{complianceReadyCount} of {clearedTransactions.length} transactions ready</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Voucher Attachment (Expense)</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{voucherAttachedCoveragePercent}%</p>
                  <p className="mt-1 text-xs text-slate-500">Across cleared debit transactions</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Bill Attachment (Expense)</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{billAttachedCoveragePercent}%</p>
                  <p className="mt-1 text-xs text-slate-500">Rows with uploaded bill evidence</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">High-Risk Exceptions</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">
                    {complianceExceptions.filter((entry) => entry.missingFields.length >= 3).length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Transactions missing 3 or more fields</p>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <table className="min-w-full text-left text-sm text-slate-700">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 font-semibold text-slate-600">Date</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Ref / UTR</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Type</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Category</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Severity</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Aging</th>
                      <th className="px-3 py-2 font-semibold text-slate-600">Missing Aspects</th>
                      <th className="px-3 py-2 font-semibold text-slate-600 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complianceExceptions.map(({ transaction, missingFields }) => {
                      const severity = getExceptionSeverity(missingFields.length);

                      return (
                        <tr key={transaction.id} className="border-t border-slate-200 odd:bg-white">
                          <td className="px-3 py-3 text-slate-800">{formatDateLabel(transaction.transactionDate)}</td>
                          <td className="px-3 py-3 text-slate-800">{transaction.referenceId}</td>
                          <td className="px-3 py-3 text-slate-800">{transaction.type}</td>
                          <td className="px-3 py-3 text-slate-800">{transaction.category}</td>
                          <td className="px-3 py-3 text-slate-700">
                            <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${severity.className}`}>
                              {severity.label}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-slate-700">{getExceptionAgingDays(transaction.transactionDate)} day(s)</td>
                          <td className="px-3 py-3 text-slate-700">{missingFields.join(', ')}</td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedClearedTransactionId(transaction.id);
                                openTransactionDetailsWindow(transaction);
                              }}
                              className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Resolve
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {complianceExceptions.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-emerald-700">No open compliance exceptions. Audit readiness is in good shape.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Audit &amp; Statutory Compliance</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">Financial export presets</h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => exportForAudit('General Ledger CSV / Excel')} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                    <FileSpreadsheet className="h-4 w-4" />
                    Export for Audit
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {[
                  'General Ledger CSV / Excel',
                  'Statutory Balance Sheet (Schedule VI format)',
                  'Income & Expenditure Account',
                  'Defaulter Aging Report',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => exportForAudit(preset)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-slate-300 hover:bg-white"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{preset}</p>
                        <p className="mt-1 text-xs text-slate-500">Generate a compliance-ready export package.</p>
                      </div>
                      <Scale className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>

              {auditExport && (
                <pre className="mt-6 overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs text-emerald-100">{auditExport}</pre>
              )}
            </section>

            <section>
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-slate-700" />
                <h2 className="text-xl font-semibold text-slate-900">Financial modifications only</h2>
              </div>
              <SystemAuditLog logs={financialAuditLogs} />
            </section>
          </div>
        )}
      </div>

      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">New expense</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Add Maharashtra statutory expense</h2>
              </div>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Date
                <input
                  type="date"
                  value={expenseForm.date}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, date: event.target.value }))}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Category
                <select
                  value={expenseForm.category}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, category: getLegacyExpenseCategoryFallback(event.target.value) }))}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                >
                  <option value="">Select category</option>
                  {expenseEntryCategoryOptions.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700 lg:col-span-2">
                Description
                <input
                  type="text"
                  value={expenseForm.description}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="e.g. Office security deposit"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 lg:col-span-2">
                Amount
                <input
                  type="number"
                  value={expenseForm.amount}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, amount: event.target.value }))}
                  placeholder="5000"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </label>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="rounded-2xl border border-slate-200 bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddExpense}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Save Expense
              </button>
            </div>
          </div>
        </div>
      )}

      {showCategoryManager && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Category Master</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Manage Finance Categories</h2>
                <p className="mt-1 text-sm text-slate-500">Add custom values and deactivate or reactivate categories used across matching, ledger, and expense forms.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCategoryManager(false);
                  setCategoryDraftError(null);
                  setDeactivateGuard(null);
                  handleCancelCategoryRename();
                }}
                className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            {deactivateGuard && (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <p className="font-semibold">In-use category warning</p>
                <p className="mt-1">
                  {deactivateGuard.categoryLabel} is currently used in {deactivateGuard.pendingQueueMatches} pending queue row(s)
                  {deactivateGuard.draftExpenseMatch ? ' and in the expense draft form' : ''}.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleForceDeactivateCategory}
                    className="rounded-full bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Force Deactivate
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeactivateGuard(null)}
                    className="rounded-full border border-amber-300 bg-white px-4 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-[1.1fr_1.9fr]">
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Add Custom Category</h3>
                <label className="mt-4 block text-sm font-medium text-slate-700">
                  Label
                  <input
                    type="text"
                    value={categoryDraft.label}
                    onChange={(event) => {
                      setCategoryDraft((current) => ({ ...current, label: event.target.value }));
                      setCategoryDraftError(null);
                    }}
                    placeholder="e.g. Solar Maintenance"
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
                <label className="mt-3 block text-sm font-medium text-slate-700">
                  Direction
                  <select
                    value={categoryDraft.direction}
                    onChange={(event) => setCategoryDraft((current) => ({ ...current, direction: event.target.value as FinanceCategoryDirection }))}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="Debit">Debit</option>
                    <option value="Credit">Credit</option>
                    <option value="Both">Both</option>
                  </select>
                </label>
                {categoryDraftError && <p className="mt-3 text-xs font-semibold text-red-600">{categoryDraftError}</p>}
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Add Category
                </button>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Master List</h3>
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'in-use', label: 'In Use Only' },
                    { key: 'unused', label: 'Unused Only' },
                  ].map((filter) => (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => setCategoryUsageFilter(filter.key as 'all' | 'in-use' | 'unused')}
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${categoryUsageFilter === filter.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                    >
                      {filter.label}
                    </button>
                  ))}
                  <span className="ml-auto pr-1 text-xs text-slate-500">
                    Showing {filteredCategoryMaster.length} of {sortedCategoryMaster.length} categories
                  </span>
                </div>
                <div className="mt-4 max-h-[420px] overflow-y-auto rounded-xl border border-slate-200">
                  <table className="min-w-full text-left text-sm text-slate-700">
                    <thead className="bg-slate-50 text-xs uppercase tracking-[0.15em] text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Category</th>
                        <th className="px-3 py-2 font-semibold">Direction</th>
                        <th className="px-3 py-2 font-semibold">Source</th>
                        <th className="px-3 py-2 font-semibold">Status</th>
                        <th className="px-3 py-2 font-semibold">Usage</th>
                        <th className="px-3 py-2 font-semibold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCategoryMaster.map((category) => (
                        <tr key={category.id} className="border-t border-slate-200 odd:bg-slate-50">
                          <td className="px-3 py-2 text-slate-800">
                            {editingCategoryId === category.id ? (
                              <div>
                                <input
                                  type="text"
                                  value={editingCategoryLabel}
                                  onChange={(event) => {
                                    setEditingCategoryLabel(event.target.value);
                                    setEditingCategoryError(null);
                                  }}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                                />
                                {editingCategoryError && <p className="mt-1 text-[11px] text-red-600">{editingCategoryError}</p>}
                              </div>
                            ) : (
                              category.label
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-700">{category.direction}</td>
                          <td className="px-3 py-2 text-slate-700">{category.isSystemDefault ? 'System' : 'Custom'}</td>
                          <td className="px-3 py-2 text-slate-700">{category.isActive ? 'Active' : 'Inactive'}</td>
                          <td className="px-3 py-2 text-slate-700">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                Total {categoryUsageStats[category.id]?.total ?? 0}
                              </span>
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                Pending {categoryUsageStats[category.id]?.pending ?? 0}
                              </span>
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Ledger {categoryUsageStats[category.id]?.cleared ?? 0}
                              </span>
                              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                                Expenses {categoryUsageStats[category.id]?.expenses ?? 0}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center">
                            {editingCategoryId === category.id ? (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveCategoryRename}
                                  className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelCategoryRename}
                                  className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleStartCategoryRename(category)}
                                  className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Rename
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleCategoryStatus(category.id)}
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${category.isActive ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}
                                >
                                  {category.isActive ? 'Deactivate' : 'Activate'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {filteredCategoryMaster.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400">No categories match this filter.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {showStatementWizard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-8 shadow-2xl">
            <BankStatementImporter
              onImport={handleStatementImport}
              onCancel={() => setShowStatementWizard(false)}
              logGlobalAction={logGlobalAction}
            />
          </div>
        </div>
      )}
    </div>
  );
}
