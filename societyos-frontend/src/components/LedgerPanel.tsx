import React, { useState } from 'react';
import FinanceCommandCenter from './FinanceCommandCenter';
import AutonomousLedger from './AutonomousLedger';
import LedgerSummary from './LedgerSummary';

interface Tenant {
  id: number;
  name: string;
}

const LedgerPanel: React.FC<{ selectedSociety?: Tenant | null; onClose?: () => void; logGlobalAction?: (module: string, operator: string, actionType: string, unitNo: string, description: string) => void }> = ({ selectedSociety, onClose, logGlobalAction }) => {
  const [activeTab, setActiveTab] = useState<'finance' | 'summary' | 'edit'>('finance');

  if (!selectedSociety) {
    return (
      <div className="bg-white rounded-3xl shadow-xl p-8 text-center text-slate-500">
        Please select a society to view the Ledger.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-xl p-0">
      <div className="flex border-b border-slate-200 overflow-x-auto">
        <button
          className={`whitespace-nowrap py-4 px-6 text-lg font-semibold rounded-t-3xl focus:outline-none transition-colors ${activeTab === 'finance' ? 'bg-slate-50 text-slate-900 border-b-2 border-indigo-600' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
          onClick={() => setActiveTab('finance')}
        >
          Finance Dashboard
        </button>
        <button
          className={`whitespace-nowrap py-4 px-6 text-lg font-semibold rounded-t-3xl focus:outline-none transition-colors ${activeTab === 'summary' ? 'bg-slate-50 text-slate-900 border-b-2 border-indigo-600' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
          onClick={() => setActiveTab('summary')}
        >
          Summary & Health
        </button>
        <button
          className={`whitespace-nowrap py-4 px-6 text-lg font-semibold rounded-t-3xl focus:outline-none transition-colors ${activeTab === 'edit' ? 'bg-slate-50 text-slate-900 border-b-2 border-indigo-600' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
          onClick={() => setActiveTab('edit')}
        >
          Edit Ledger
        </button>
      </div>
      <div className="p-0 md:p-6">
        {activeTab === 'finance' ? (
          <FinanceCommandCenter selectedSociety={selectedSociety} onClose={onClose} logGlobalAction={logGlobalAction} />
        ) : activeTab === 'summary' ? (
          <LedgerSummary tenant={selectedSociety} />
        ) : (
          <AutonomousLedger tenant={selectedSociety} />
        )}
      </div>
    </div>
  );
};

export default LedgerPanel;
