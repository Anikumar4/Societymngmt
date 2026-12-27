import { useMemo } from 'react';
import { useTenantContext } from '../../hooks/useTenants';
import { SOCIETY_DATA } from '../../data/societyData';
import legalConfig from '../../config/legalConfig.json';
import ComplianceChecklistItem from '../ComplianceChecklistItem';

type ComplianceStatus = 'completed' | 'pending' | 'overdue';

interface ComplianceChecklistItemData {
  id: string;
  name: string;
  description: string;
  deadline: string | null;
  recurrence: string;
  byLaw: number | null;
  status: ComplianceStatus;
  lastCompleted: string | null;
  daysRemaining: number | null;
}

export default function ComplianceSection() {
  const tenantContext = useTenantContext();
  const selectedSociety = tenantContext.selectedTenant?.name || 'RoyalOak A1';

  const societyData = SOCIETY_DATA[selectedSociety as keyof typeof SOCIETY_DATA];
  const complianceItems = legalConfig.complianceChecklist;

  // Calculate progress
  const stats = useMemo(() => {
    const completed = societyData.complianceChecklist.filter((item) => item.status === 'completed').length;
    const pending = societyData.complianceChecklist.filter((item) => item.status === 'pending').length;
    const overdue = societyData.complianceChecklist.filter((item) => item.status === 'overdue').length;
    const total = societyData.complianceChecklist.length;

    return { completed, pending, overdue, total };
  }, [societyData.complianceChecklist]);

  // Merge checklist status with item definitions
  const enrichedItems = complianceItems.map((item): ComplianceChecklistItemData => {
    const status = societyData.complianceChecklist.find((c) => c.id === item.id);
    const statusValue = status?.status as ComplianceStatus | undefined;
    return {
      ...item,
      status: statusValue ?? 'pending',
      lastCompleted: status?.lastCompleted ?? null,
      daysRemaining: null,
    };
  });

  // Calculate days remaining for each item
  const itemsWithDays = enrichedItems.map((item): ComplianceChecklistItemData => {
    if (!item.deadline) return { ...item, daysRemaining: null };

    const deadline = new Date(item.deadline);
    const today = new Date('2026-04-18'); // Fixed date for consistency
    const daysRemaining = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    return { ...item, daysRemaining };
  });

  // Sort by urgency: overdue first, then by days remaining
  const sortedItems = [...itemsWithDays].sort((a, b) => {
    if (a.status === 'overdue' && b.status !== 'overdue') return -1;
    if (a.status !== 'overdue' && b.status === 'overdue') return 1;
    if (a.daysRemaining !== null && b.daysRemaining !== null) {
      return a.daysRemaining - b.daysRemaining;
    }
    return 0;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Compliance Checklist</h2>
        <p className="text-gray-600 mb-6">{selectedSociety}</p>

        {/* Progress Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-sm font-medium text-gray-600">Completed</p>
            <p className="text-3xl font-bold text-green-600">{stats.completed}</p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <p className="text-sm font-medium text-gray-600">Pending</p>
            <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <p className="text-sm font-medium text-gray-600">Overdue</p>
            <p className="text-3xl font-bold text-red-600">{stats.overdue}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm font-medium text-gray-600">Total</p>
            <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="flex justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Overall Progress</p>
            <p className="text-sm font-bold text-gray-900">
              {stats.completed} of {stats.total} completed
            </p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{ width: `${(stats.completed / stats.total) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checklist Items */}
      <div className="space-y-3">
        {sortedItems.map((item) => (
          <ComplianceChecklistItem
            key={item.id}
            item={item}
            societyName={selectedSociety}
          />
        ))}
      </div>
    </div>
  );
}
