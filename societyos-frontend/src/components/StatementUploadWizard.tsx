import React, { useState } from 'react';
import { Upload, ArrowRight, ArrowLeft, Check, X, AlertCircle } from 'lucide-react';

interface ParsedRow {
  [key: string]: string;
}

interface MappingConfig {
  date: string | null;
  amount: string | null;
  description: string | null;
  reference: string | null;
}

interface ClassifiedTransaction {
  date: string;
  amount: number;
  description: string;
  reference: string;
  type: 'Income' | 'Expense';
  category: string;
}

interface StatementUploadWizardProps {
  onImport: (transactions: ClassifiedTransaction[]) => void;
  onCancel: () => void;
  expenseCategories: string[];
}

const StatementUploadWizard: React.FC<StatementUploadWizardProps> = ({
  onImport,
  onCancel,
  expenseCategories,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [columnHeaders, setColumnHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<MappingConfig>({
    date: null,
    amount: null,
    description: null,
    reference: null,
  });
  const [classifications, setClassifications] = useState<ClassifiedTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Simple CSV parser
  const parseCSV = (text: string): { headers: string[]; rows: ParsedRow[] } => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV must have at least a header row and one data row');
    }

    const headers = lines[0].split(',').map((h) => h.trim());
    const rows: ParsedRow[] = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim());
      const row: ParsedRow = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      return row;
    });

    return { headers, rows };
  };

  // Simple XLSX parser (basic support)
  const parseExcel = (file: File): Promise<{ headers: string[]; rows: ParsedRow[] }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result as ArrayBuffer;
          // For now, we'll use a simplified approach
          // In production, use 'xlsx' library
          reject(new Error('Excel parsing requires additional library. Please use CSV format or install xlsx library.'));
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const text = await file.text();

      if (file.name.endsWith('.csv')) {
        const { headers, rows } = parseCSV(text);
        setColumnHeaders(headers);
        setParsedData(rows);
        setUploadedFile(file);
      } else if (file.name.endsWith('.xlsx')) {
        // Placeholder for Excel parsing
        throw new Error('Excel support requires xlsx library. Please use CSV format.');
      } else {
        throw new Error('Only CSV and XLSX files are supported');
      }

      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse file');
    } finally {
      setLoading(false);
    }
  };

  const handleMappingChange = (field: keyof MappingConfig, column: string | null) => {
    setMapping((prev) => ({
      ...prev,
      [field]: column,
    }));
  };

  const validateMapping = (): boolean => {
    if (!mapping.date || !mapping.amount || !mapping.description) {
      setError('Please map Date, Amount, and Description fields');
      return false;
    }
    return true;
  };

  const proceedToClassification = () => {
    if (!validateMapping()) return;

    // Extract mapped data
    const transactions: ClassifiedTransaction[] = parsedData.map((row) => ({
      date: row[mapping.date!] || '',
      amount: parseFloat(row[mapping.amount!]) || 0,
      description: row[mapping.description!] || '',
      reference: mapping.reference ? row[mapping.reference] : '',
      type: 'Expense',
      category: expenseCategories[0] || 'Other',
    }));

    setClassifications(transactions);
    setStep(3);
  };

  const handleClassificationChange = (
    index: number,
    field: 'type' | 'category',
    value: string,
  ) => {
    setClassifications((prev) => {
      const updated = [...prev];
      if (field === 'type') {
        updated[index].type = value as 'Income' | 'Expense';
      } else {
        updated[index].category = value;
      }
      return updated;
    });
  };

  const proceedToPreview = () => {
    // Validate all transactions have classification
    const invalid = classifications.some((t) => !t.type || (t.type === 'Expense' && !t.category));
    if (invalid) {
      setError('Please classify all transactions');
      return;
    }
    setError(null);
    setStep(4);
  };

  const handleImport = () => {
    onImport(classifications);
  };

  const getStepTitle = (): string => {
    const titles = {
      1: 'Upload Bank Statement',
      2: 'Map Columns',
      3: 'Classify Transactions',
      4: 'Preview & Import',
    };
    return titles[step];
  };

  const unmappedColumns = columnHeaders.filter(
    (col) => !Object.values(mapping).includes(col),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-blue-50 px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{getStepTitle()}</h2>
              <p className="mt-1 text-sm text-slate-600">
                Step {step} of 4
              </p>
            </div>
            <button
              onClick={onCancel}
              className="rounded-lg p-2 hover:bg-white/50"
            >
              <X className="h-5 w-5 text-slate-500" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 flex gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  s <= step ? 'bg-indigo-600' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="min-h-96 p-6">
          {error && (
            <div className="mb-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="flex flex-col items-center justify-center gap-6 py-12">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-100">
                <Upload className="h-10 w-10 text-indigo-600" />
              </div>
              <div className="text-center">
                <p className="text-lg font-semibold text-slate-900">
                  Upload your bank statement
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Support for CSV and Excel files
                </p>
              </div>
              <label className="cursor-pointer rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50 px-8 py-6 text-center transition-colors hover:bg-indigo-100">
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleFileSelect}
                  disabled={loading}
                  className="hidden"
                />
                <p className="font-semibold text-indigo-700">
                  {loading ? 'Processing...' : 'Click to select or drag file here'}
                </p>
                <p className="mt-1 text-xs text-indigo-600">
                  CSV or XLSX format accepted
                </p>
              </label>
              {uploadedFile && (
                <p className="text-sm text-slate-600">
                  Selected: <span className="font-semibold">{uploadedFile.name}</span>
                </p>
              )}
            </div>
          )}

          {/* Step 2: Column Mapping */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">
                  Detected {columnHeaders.length} columns
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {columnHeaders.map((col) => (
                    <span
                      key={col}
                      className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 border border-slate-200"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {/* Date Mapping */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Transaction Date <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={mapping.date || ''}
                    onChange={(e) => handleMappingChange('date', e.target.value || null)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select column...</option>
                    {columnHeaders.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                  {mapping.date && (
                    <p className="mt-1 text-xs text-slate-500">
                      Example: {parsedData[0]?.[mapping.date]}
                    </p>
                  )}
                </div>

                {/* Amount Mapping */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Transaction Amount <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={mapping.amount || ''}
                    onChange={(e) => handleMappingChange('amount', e.target.value || null)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select column...</option>
                    {columnHeaders.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                  {mapping.amount && (
                    <p className="mt-1 text-xs text-slate-500">
                      Example: {parsedData[0]?.[mapping.amount]}
                    </p>
                  )}
                </div>

                {/* Description Mapping */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Transaction Description <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={mapping.description || ''}
                    onChange={(e) => handleMappingChange('description', e.target.value || null)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select column...</option>
                    {columnHeaders.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                  {mapping.description && (
                    <p className="mt-1 text-xs text-slate-500">
                      Example: {parsedData[0]?.[mapping.description]}
                    </p>
                  )}
                </div>

                {/* Reference Mapping (Optional) */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Reference / Cheque No (Optional)
                  </label>
                  <select
                    value={mapping.reference || ''}
                    onChange={(e) => handleMappingChange('reference', e.target.value || null)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select column...</option>
                    {columnHeaders.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {unmappedColumns.length > 0 && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-600">
                    Unmapped columns: {unmappedColumns.join(', ')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Classification */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Classify {classifications.length} transactions as Income or Expense
              </p>
              <div className="max-h-96 overflow-y-auto space-y-3">
                {classifications.map((trans, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 lg:flex-row lg:items-end lg:gap-4"
                  >
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-slate-600">
                        {trans.date} • ₹{Math.abs(trans.amount).toLocaleString('en-IN')}
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {trans.description}
                      </p>
                    </div>
                    <div className="flex gap-2 lg:w-80">
                      <select
                        value={trans.type}
                        onChange={(e) => handleClassificationChange(idx, 'type', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Expense">Expense</option>
                        <option value="Income">Income</option>
                      </select>
                      {trans.type === 'Expense' && (
                        <select
                          value={trans.category}
                          onChange={(e) =>
                            handleClassificationChange(idx, 'category', e.target.value)
                          }
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {expenseCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: Preview */}
          {step === 4 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Review {classifications.length} transactions before importing
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">
                        Date
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">
                        Description
                      </th>
                      <th className="px-3 py-2 text-right font-semibold text-slate-700">
                        Amount
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">
                        Type
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-700">
                        Category
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {classifications.slice(0, 10).map((trans, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="px-3 py-2 text-slate-700">{trans.date}</td>
                        <td className="px-3 py-2 text-slate-700">{trans.description}</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">
                          ₹{Math.abs(trans.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              trans.type === 'Expense'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {trans.type}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-700">{trans.category}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {classifications.length > 10 && (
                <p className="text-xs text-slate-600">
                  Showing 10 of {classifications.length} transactions
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-white transition-colors"
          >
            Cancel
          </button>
          <div className="flex-1" />
          {step > 1 && (
            <button
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}
          {step < 4 && (
            <button
              onClick={() => {
                if (step === 2) proceedToClassification();
                else if (step === 3) proceedToPreview();
              }}
              className="flex items-center gap-2 px-6 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          {step === 4 && (
            <button
              onClick={handleImport}
              className="flex items-center gap-2 px-6 py-2 rounded-lg bg-green-600 text-white font-semibold text-sm hover:bg-green-700 transition-colors"
            >
              <Check className="h-4 w-4" />
              Import
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatementUploadWizard;
