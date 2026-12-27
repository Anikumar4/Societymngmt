import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  module: string;
  operator: string;
  actionType: string;
  unitNo: string;
  description: string;
}

interface SystemAuditLogProps {
  logs: AuditLogEntry[];
}

const moduleBadgeClass = (module: string) => {
  switch (module) {
    case 'Finance':
      return 'bg-emerald-100 text-emerald-700';
    case 'Directory':
      return 'bg-blue-100 text-blue-700';
    case 'Governance':
      return 'bg-purple-100 text-purple-700';
    case 'Vault':
      return 'bg-amber-100 text-amber-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

const SystemAuditLog: React.FC<SystemAuditLogProps> = ({ logs }) => {
  const [filterModule, setFilterModule] = useState<'All' | 'Directory' | 'Finance' | 'Governance' | 'Vault'>('All');
  const [filterOperator, setFilterOperator] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      const matchesModule = filterModule === 'All' || entry.module === filterModule;
      const matchesOperator = !filterOperator || entry.operator.toLowerCase().includes(filterOperator.toLowerCase());
      const matchesDate = !filterDate || entry.timestamp.startsWith(filterDate);
      const matchesQuery = !normalizedQuery || [entry.description, entry.unitNo, entry.actionType].some((value) => value.toLowerCase().includes(normalizedQuery));
      return matchesModule && matchesOperator && matchesDate && matchesQuery;
    });
  }, [logs, filterModule, filterOperator, filterDate, searchQuery]);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-700">Global Audit Registry</p>
            <p className="text-xs text-slate-500">Cross-module event history for all administrator actions</p>
          </div>
          <div className="ml-auto flex flex-wrap gap-3">
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value as 'All' | 'Directory' | 'Finance' | 'Governance' | 'Vault')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="All">All Modules</option>
              <option value="Directory">Directory</option>
              <option value="Finance">Finance</option>
              <option value="Governance">Governance</option>
              <option value="Vault">Vault</option>
            </select>
            <input
              value={filterOperator}
              onChange={(e) => setFilterOperator(e.target.value)}
              placeholder="Operator"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            />
            <div className="flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
              <Search className="mr-2 h-4 w-4 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search description or unit"
                className="w-48 bg-transparent outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-sm text-slate-700">
          <thead>
            <tr className="bg-slate-100 text-left text-xs uppercase tracking-[0.12em] text-slate-500">
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Module</th>
              <th className="px-4 py-3">Operator</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Description</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((entry) => (
              <tr key={entry.id} className="border-t border-slate-200 hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{entry.timestamp}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${moduleBadgeClass(entry.module)}`}>
                    {entry.module}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{entry.operator}</td>
                <td className="px-4 py-3 text-slate-700">{entry.actionType}</td>
                <td className="px-4 py-3">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{entry.unitNo}</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{entry.description}</td>
              </tr>
            ))}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">No matching audit entries found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SystemAuditLog;
