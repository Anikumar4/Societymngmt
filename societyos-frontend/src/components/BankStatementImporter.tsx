import { useMemo, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, UploadCloud } from 'lucide-react';
import * as XLSX from 'xlsx';

type RawRow = Record<string, string>;

type MappingKey = 'date' | 'ref' | 'narration' | 'credit' | 'debit';
type MappingState = Record<MappingKey, string>;

export type UnifiedTransaction = {
  transactionDate: string;
  referenceId: string;
  narration: string;
  direction: 'Credit' | 'Debit';
  amount: number;
};

type BankTemplate = {
  bankName: string;
  mapping: MappingState;
  columnHeaders: string[];
  createdAt: string;
};

type BankStatementImporterProps = {
  onImport: (transactions: UnifiedTransaction[]) => void;
  onCancel: () => void;
  logGlobalAction?: (module: string, operator: string, actionType: string, unitNo: string, description: string) => void;
};

const standardMapping: MappingState = {
  date: '',
  ref: '',
  narration: '',
  credit: '',
  debit: '',
};

const bankNameLabel = 'HDFC Account ending in 4902';

const systemTargets: Array<{ key: MappingKey; label: string; aliases: string[] }> = [
  { key: 'date', label: 'Transaction Date', aliases: ['date', 'txn date', 'value date'] },
  { key: 'ref', label: 'Reference / UTR ID', aliases: ['utr', 'ref no', 'chq/ref no', 'txn id'] },
  { key: 'narration', label: 'Narration / Remarks', aliases: ['description', 'particulars', 'remarks'] },
  { key: 'credit', label: 'Credit Amount (Received)', aliases: ['deposit', 'credit', 'cr'] },
  { key: 'debit', label: 'Debit Amount (Spent)', aliases: ['withdrawal', 'debit', 'dr'] },
];

const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '');
const headerDetectionKeywords = ['date', 'narration', 'particulars', 'deposit', 'withdrawal', 'ref'];

const detectDelimiter = (headerLine: string) => {
  const candidates = [',', '\t', ';', '|'];
  return candidates.reduce((selected, candidate) => {
    const selectedScore = headerLine.split(selected).length - 1;
    const candidateScore = headerLine.split(candidate).length - 1;
    return candidateScore > selectedScore ? candidate : selected;
  }, ',');
};

const detectDelimiterFromLines = (lines: string[]) => {
  const candidates = [',', '\t', ';', '|'];
  const probeLines = lines.slice(0, 30);

  return candidates.reduce((selected, candidate) => {
    const selectedScore = probeLines.reduce((score, line) => score + Math.max(0, line.split(selected).length - 1), 0);
    const candidateScore = probeLines.reduce((score, line) => score + Math.max(0, line.split(candidate).length - 1), 0);
    return candidateScore > selectedScore ? candidate : selected;
  }, ',');
};

const parseDelimitedRow = (row: string, delimiter: string) => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < row.length; index += 1) {
    const character = row[index];
    const nextCharacter = row[index + 1];

    if (character === '"' && inQuotes && nextCharacter === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (character === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (!inQuotes && character === delimiter) {
      cells.push(current.trim());
      current = '';
      continue;
    }

    current += character;
  }

  cells.push(current.trim());
  return cells;
};

const parseMockStatement = async (file: File) => {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      throw new Error('The uploaded Excel file does not contain any sheet.');
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Array<string | number | boolean | null>>(worksheet, {
      header: 1,
      defval: '',
      raw: false,
      blankrows: true,
    });

    if (!rows.length) {
      throw new Error('The uploaded Excel file appears empty.');
    }

    const rawRows = rows.map((row) => row.map((value) => String(value ?? '').trim()));
    return { rawRows };
  }

  const text = await file.text();
  const rows = text.split(/\r?\n/);

  if (!rows.length) {
    throw new Error('The uploaded CSV file appears empty.');
  }

  const delimiter = rows[0] ? detectDelimiter(rows[0]) : detectDelimiterFromLines(rows);
  const rawRows = rows.map((row) => parseDelimitedRow(row, delimiter));
  return { rawRows };
};

const detectHeaderRowIndex = (rawRows: string[][]) => {
  const maxScanIndex = Math.min(25, rawRows.length - 1);

  for (let index = 0; index <= maxScanIndex; index += 1) {
    const rowText = (rawRows[index] || []).map((cell) => normalise(String(cell || ''))).join(' ');
    const matches = headerDetectionKeywords.filter((keyword) => rowText.includes(normalise(keyword))).length;
    if (matches >= 2) {
      return index;
    }
  }

  return null;
};

const makeUniqueHeaders = (headers: string[]) => {
  const seen = new Map<string, number>();
  return headers.map((header) => {
    const currentCount = seen.get(header) ?? 0;
    seen.set(header, currentCount + 1);
    return currentCount === 0 ? header : `${header} (${currentCount + 1})`;
  });
};

const isEmptyRow = (row: string[]) => row.every((cell) => !String(cell || '').trim());

const isTrailingSummaryRow = (row: string[]) => {
  const rowText = row.join(' ').toLowerCase();
  return /\btotal\b|end\s*of\s*statement/.test(rowText);
};

const extractRowsForHeaderIndex = (rawRows: string[][], headerRowIndex: number) => {
  const headerSource = rawRows[headerRowIndex] || [];
  const headerIndexes = headerSource
    .map((cell, index) => ({ header: String(cell || '').trim(), index }))
    .filter((item) => item.header.length > 0);

  const headers = makeUniqueHeaders(headerIndexes.map((item) => item.header));

  const dataRows = rawRows
    .slice(headerRowIndex + 1)
    .map((row) => headerIndexes.map((item) => String(row[item.index] ?? '').trim()));

  while (dataRows.length > 0 && (isEmptyRow(dataRows[dataRows.length - 1]) || isTrailingSummaryRow(dataRows[dataRows.length - 1]))) {
    dataRows.pop();
  }

  const parsedRows = dataRows
    .filter((row) => !isEmptyRow(row))
    .map((row) => headers.reduce<RawRow>((accumulator, header, index) => {
      accumulator[header] = row[index] || '';
      return accumulator;
    }, {}));

  return {
    headers,
    parsedRows,
    sampleRows: parsedRows.slice(0, 3),
  };
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchesAlias = (header: string, alias: string) => {
  const compactHeader = normalise(header);
  const compactAlias = normalise(alias);
  const fuzzyRegex = new RegExp(escapeRegex(alias).replace(/\s+/g, '\\s*'), 'i');
  return fuzzyRegex.test(header) || compactHeader.includes(compactAlias) || compactAlias.includes(compactHeader);
};

const resolveAutoMapping = (headers: string[]) => {
  return systemTargets.reduce<MappingState>((accumulator, target) => {
    const matchedHeader = headers.find((header) => target.aliases.some((alias) => matchesAlias(header, alias))) ?? '';
    accumulator[target.key] = matchedHeader;
    return accumulator;
  }, { ...standardMapping });
};

const mappingIsCompleteAndUnique = (mapping: MappingState) => {
  const selectedHeaders = systemTargets.map((target) => mapping[target.key]).filter(Boolean);
  if (selectedHeaders.length !== systemTargets.length) {
    return false;
  }
  return new Set(selectedHeaders).size === selectedHeaders.length;
};

export default function BankStatementImporter({ onImport, onCancel, logGlobalAction }: BankStatementImporterProps) {
  const [bankTemplates, setBankTemplates] = useState<BankTemplate[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [uploadedRawData, setUploadedRawData] = useState<RawRow[]>([]);
  const [columnHeaders, setColumnHeaders] = useState<string[]>([]);
  const [lastSampleRows, setLastSampleRows] = useState<RawRow[]>([]);
  const [headerRowIndex, setHeaderRowIndex] = useState(16);
  const [mapping, setMapping] = useState<MappingState>(standardMapping);
  const [mappedPreview, setMappedPreview] = useState<UnifiedTransaction[]>([]);
  const [showMapper, setShowMapper] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveTemplate, setSaveTemplate] = useState(true);

  const metrics = useMemo(() => ({
    totalRowsDetected: uploadedRawData.length,
    totalColumnsDiscovered: columnHeaders.length,
  }), [uploadedRawData.length, columnHeaders.length]);

  const canConfirmImport = useMemo(() => mappingIsCompleteAndUnique(mapping), [mapping]);

  const applyHeaderExtraction = (rows: string[][], nextHeaderRowIndex: number) => {
    if (!rows.length) {
      setUploadedRawData([]);
      setColumnHeaders([]);
      setLastSampleRows([]);
      setMapping(standardMapping);
      return;
    }

    const clampedIndex = Math.max(0, Math.min(nextHeaderRowIndex, rows.length - 1));
    const { headers, sampleRows, parsedRows } = extractRowsForHeaderIndex(rows, clampedIndex);

    if (!headers.length) {
      setError('Could not extract headers from the selected header row. Please adjust Header Row Number.');
      setUploadedRawData([]);
      setColumnHeaders([]);
      setLastSampleRows([]);
      setMapping(standardMapping);
      return;
    }

    const autoMapping = resolveAutoMapping(headers);
    setColumnHeaders(headers);
    setUploadedRawData(parsedRows);
    setLastSampleRows(sampleRows);
    setMapping(autoMapping);
    setError(null);
  };

  const dispatchMappedRows = (rows: RawRow[], currentMapping: MappingState, headersForTemplate: string[]) => {
    if (!mappingIsCompleteAndUnique(currentMapping)) {
      setError('Please map all mandatory fields and ensure each target uses a unique source column.');
      return;
    }

    const unifiedTransactions = rows.flatMap((row) => {
      const transactionDate = row[currentMapping.date] || '';
      const referenceId = row[currentMapping.ref] || '';
      const narration = row[currentMapping.narration] || '';
      const creditAmount = Number((row[currentMapping.credit] || '').replace(/[^0-9.-]/g, '')) || 0;
      const debitAmount = Number((row[currentMapping.debit] || '').replace(/[^0-9.-]/g, '')) || 0;

      const mappedEntries: UnifiedTransaction[] = [];
      if (creditAmount > 0) {
        mappedEntries.push({
          transactionDate,
          referenceId,
          narration,
          direction: 'Credit',
          amount: creditAmount,
        });
      }

      if (debitAmount > 0) {
        mappedEntries.push({
          transactionDate,
          referenceId,
          narration,
          direction: 'Debit',
          amount: debitAmount,
        });
      }

      return mappedEntries;
    });

    setMappedPreview(unifiedTransactions);
    if (saveTemplate) {
      setBankTemplates((current) => [{
        bankName: bankNameLabel,
        mapping: currentMapping,
        columnHeaders: headersForTemplate,
        createdAt: new Date().toISOString(),
      }, ...current]);
    }
    onImport(unifiedTransactions);
    logGlobalAction?.(
      'Finance',
      'M. Joshi (Manager)',
      'BANK_STATEMENT_ONBOARDED',
      'All Units',
      'Onboarded new bank statement layout template for HDFC Account ending in 4902.',
    );
    setShowMapper(false);
  };

  const handleFileInput = async (file: File) => {
    setIsParsing(true);
    setError(null);

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.csv') && !lowerName.endsWith('.xlsx') && !lowerName.endsWith('.xls')) {
      setError('Please upload a CSV, XLSX, or XLS statement file.');
      setIsParsing(false);
      return;
    }

    try {
      const { rawRows: nextRawRows } = await parseMockStatement(file);
      const detectedHeaderRow = detectHeaderRowIndex(nextRawRows);
      const resolvedHeaderRowIndex = detectedHeaderRow ?? 16;

      setRawRows(nextRawRows);
      setHeaderRowIndex(resolvedHeaderRowIndex);
      applyHeaderExtraction(nextRawRows, resolvedHeaderRowIndex);
      setShowMapper(true);
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : 'Failed to parse the uploaded statement.');
      setShowMapper(false);
      setRawRows([]);
      setUploadedRawData([]);
      setColumnHeaders([]);
      setLastSampleRows([]);
      setMappedPreview([]);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = async (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await handleFileInput(file);
    }
  };

  const handleInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await handleFileInput(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Bank Statement Import</h2>
            <p className="mt-1 text-sm text-slate-500">Upload a file and confirm the column mapping.</p>
          </div>
          <button type="button" onClick={onCancel} className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            Close
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <label
          onDrop={handleDrop}
          onDragOver={(event) => event.preventDefault()}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-colors hover:bg-slate-100"
        >
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={handleInputChange}
          />
          <UploadCloud className="h-8 w-8 text-slate-500" />
          <div>
            <p className="text-base font-semibold text-slate-800">Drop CSV or Excel statement</p>
            <p className="mt-1 text-sm text-slate-500">Drag and drop, or click to browse.</p>
          </div>
          <p className="text-xs text-slate-400">{isParsing ? 'Reading statement...' : 'Accepted: .csv, .xlsx, .xls'}</p>
        </label>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Rows</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.totalRowsDetected}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Columns</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.totalColumnsDiscovered}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Templates</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{bankTemplates.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Status</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{canConfirmImport ? 'Ready to import' : 'Mapping required'}</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="header-row-number" className="text-sm font-medium text-slate-700">Header row</label>
            <input
              id="header-row-number"
              type="number"
              min={0}
              value={headerRowIndex}
              onChange={(event) => {
                const parsedValue = Number.parseInt(event.target.value, 10);
                const nextIndex = Number.isNaN(parsedValue) ? 0 : Math.max(0, parsedValue);
                setHeaderRowIndex(nextIndex);
                applyHeaderExtraction(rawRows, nextIndex);
              }}
              className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <p className="text-xs text-slate-500">Rows above are ignored as statement metadata.</p>
          </div>
        </div>
      </div>

      {lastSampleRows.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-slate-600" />
            <h3 className="text-lg font-semibold text-slate-900">Raw preview</h3>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-xs uppercase tracking-[0.2em] text-slate-500">
                <tr>
                  {columnHeaders.map((header) => (
                    <th key={header} className="px-4 py-3 font-semibold">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lastSampleRows.map((row, rowIndex) => (
                  <tr key={`${rowIndex}-${Object.keys(row).join('-')}`} className="border-t border-slate-200 odd:bg-slate-50">
                    {columnHeaders.map((header) => (
                      <td key={header} className="px-4 py-3">{row[header] || '-'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showMapper && uploadedRawData.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Configuration Column Mapper</p>
            <h3 className="mt-2 text-xl font-semibold text-slate-900">Guided Mapping Wizard</h3>
            <p className="mt-1 text-sm text-slate-500">Auto-matched fields are pre-selected. Validate or adjust before import.</p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-xs uppercase tracking-[0.2em] text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">System Field</th>
                  <th className="px-4 py-3 font-semibold">Map Source Column</th>
                  <th className="px-4 py-3 font-semibold">Live Preview (Row 1)</th>
                </tr>
              </thead>
              <tbody>
                {systemTargets.map((target) => (
                  <tr key={target.key} className="border-t border-slate-200 odd:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">{target.label}</span>
                      <span className="ml-1 text-red-600">*</span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={mapping[target.key]}
                        onChange={(event) => setMapping((current) => ({ ...current, [target.key]: event.target.value }))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="">Select a detected column</option>
                        {columnHeaders.map((header) => {
                          const usedElsewhere = systemTargets.some((otherTarget) => otherTarget.key !== target.key && mapping[otherTarget.key] === header);
                          return (
                            <option key={header} value={header} disabled={usedElsewhere}>{header}</option>
                          );
                        })}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700">
                        {mapping[target.key] ? (uploadedRawData[0]?.[mapping[target.key]] || '-') : 'No mapping selected'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={saveTemplate}
                onChange={(event) => setSaveTemplate(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Save this column structure for future {bankNameLabel} uploads
            </label>
            <button
              type="button"
              onClick={() => dispatchMappedRows(uploadedRawData, mapping, columnHeaders)}
              disabled={!canConfirmImport}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm &amp; Import
            </button>
          </div>
        </div>
      )}

      {mappedPreview.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Translation complete</p>
          <p className="mt-2 text-base text-emerald-900">
            {mappedPreview.length} records have been rewritten into the standard transaction object and dispatched to the ledger matching view.
          </p>
        </div>
      )}
    </div>
  );
}