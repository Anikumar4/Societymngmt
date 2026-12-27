export type FinanceCategoryDirection = 'Credit' | 'Debit' | 'Both';

export type FinanceCategory = {
  id: string;
  label: string;
  direction: FinanceCategoryDirection;
  isSystemDefault: boolean;
  isActive: boolean;
  sortOrder: number;
};

export const financeCategoryMasterSeed: FinanceCategory[] = [
  { id: 'income-maintenance-charges', label: 'Maintenance Charges', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 1 },
  { id: 'income-sinking-fund', label: 'Sinking Fund Contribution', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 2 },
  { id: 'income-parking-charges', label: 'Parking Charges', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 3 },
  { id: 'income-interest-income', label: 'Interest Income', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 4 },
  { id: 'income-late-fees', label: 'Penalties / Late Fees', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 5 },
  { id: 'income-rental-amenity', label: 'Rental / Amenity Income', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 6 },
  { id: 'income-refund-received', label: 'Refund Received', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 7 },
  { id: 'income-other', label: 'Other Income', direction: 'Credit', isSystemDefault: true, isActive: true, sortOrder: 8 },
  { id: 'expense-electricity', label: 'Utilities: Electricity', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 101 },
  { id: 'expense-water', label: 'Utilities: Water', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 102 },
  { id: 'expense-gas', label: 'Utilities: Gas', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 103 },
  { id: 'expense-repairs', label: 'Repairs & Maintenance', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 104 },
  { id: 'expense-staff-salary', label: 'Staff Salaries / Contract Labor', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 105 },
  { id: 'expense-security', label: 'Security Services', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 106 },
  { id: 'expense-housekeeping', label: 'Housekeeping', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 107 },
  { id: 'expense-admin-office', label: 'Administrative & Office', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 108 },
  { id: 'expense-compliance-legal', label: 'Compliance / Legal / Professional Fees', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 109 },
  { id: 'expense-insurance', label: 'Insurance', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 110 },
  { id: 'expense-tax-municipal', label: 'Property Tax / Municipal Charges', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 111 },
  { id: 'expense-capex', label: 'Capex / Asset Purchase', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 112 },
  { id: 'expense-refund-paid', label: 'Refund Paid', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 113 },
  { id: 'expense-bank-charges', label: 'Bank Charges / Interest', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 114 },
  { id: 'expense-other', label: 'Other Expense', direction: 'Debit', isSystemDefault: true, isActive: true, sortOrder: 115 },
  { id: 'shared-adjustment', label: 'General Adjustment', direction: 'Both', isSystemDefault: true, isActive: true, sortOrder: 200 },
];

export const normalizeCategoryLabel = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export const buildCategoryId = (label: string) => normalizeCategoryLabel(label).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const getCategoriesForDirection = (categories: FinanceCategory[], direction: 'Credit' | 'Debit') => {
  return categories
    .filter((category) => category.isActive)
    .filter((category) => category.direction === direction || category.direction === 'Both')
    .sort((left, right) => left.sortOrder - right.sortOrder || left.label.localeCompare(right.label));
};
