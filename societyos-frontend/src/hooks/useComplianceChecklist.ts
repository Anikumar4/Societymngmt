import { useCallback, useContext, useState } from 'react';
import { TenantContext } from './useTenants';
import { SOCIETY_DATA } from '../data/societyData';

export interface ComplianceItem {
  id: string;
  status: 'completed' | 'pending' | 'overdue';
  lastCompleted: string | null;
}

export function useComplianceChecklist() {
  const tenantContext = useContext(TenantContext);
  const selectedSociety = tenantContext?.selectedTenant?.name || 'RoyalOak A1';
  const societyData = SOCIETY_DATA[selectedSociety as keyof typeof SOCIETY_DATA] as {
    complianceChecklist: ComplianceItem[];
  };

  const [checklist, setChecklist] = useState<ComplianceItem[]>(
    societyData.complianceChecklist
  );

  const updateChecklistItem = useCallback(
    (itemId: string, newStatus: 'completed' | 'pending' | 'overdue') => {
      setChecklist((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: newStatus,
                lastCompleted: newStatus === 'completed' ? new Date('2026-04-18').toISOString().split('T')[0] : item.lastCompleted,
              }
            : item
        )
      );
    },
    []
  );

  return {
    checklist,
    updateChecklistItem,
  };
}
