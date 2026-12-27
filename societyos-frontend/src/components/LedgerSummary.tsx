import React, { useEffect, useState } from 'react';
import { fetchBankStatements, fetchMaintenanceBills } from '../services/api';
import { matchStatementsToBills } from '../utils/financial';
import { TrendingUp, AlertCircle, CheckCircle2, Activity, BarChart3 } from 'lucide-react';

interface BankStatement {
    id: number;
    date: string;
    amount: number;
    description: string;
}

interface MaintenanceBill {
    id: number;
    unit: string;
    amount: number;
    status: string;
}

interface MatchedResult {
    statement: string;
    bill: string;
    matched: boolean;
}

const LedgerSummary: React.FC<{ tenant?: { name: string } }> = ({ tenant }) => {
    const [bankStatements, setBankStatements] = useState<BankStatement[]>([]);
    const [maintenanceBills, setMaintenanceBills] = useState<MaintenanceBill[]>([]);
    const [matchedResults, setMatchedResults] = useState<MatchedResult[]>([]);

    useEffect(() => {
        const loadData = async () => {
            const statements = await fetchBankStatements();
            const bills = await fetchMaintenanceBills();
            setBankStatements(statements);
            setMaintenanceBills(bills);
        };
        loadData();
    }, []);

    useEffect(() => {
        if (bankStatements.length > 0 && maintenanceBills.length > 0) {
            const results = matchStatementsToBills(bankStatements, maintenanceBills);
            setMatchedResults(results);
        }
    }, [bankStatements, maintenanceBills]);

    if (!tenant) {
        return (
            <div className="bg-white rounded-xl p-6 border border-slate-200 text-slate-500 text-center">
                No society selected for Ledger Summary.
            </div>
        );
    }

    const totalStatements = bankStatements.length;
    const totalBills = maintenanceBills.length;
    const matchedCount = matchedResults.filter(r => r.matched).length;
    const unmatchedCount = totalStatements - matchedCount;
    const matchPercentage = totalStatements > 0 ? Math.round((matchedCount / totalStatements) * 100) : 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-semibold text-slate-900 flex items-center gap-2 mb-1">
                    <BarChart3 className="h-6 w-6 text-indigo-600" />
                    Ledger Summary & Health
                </h2>
                <p className="text-sm text-slate-600">Overview for {tenant.name}</p>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total Statements */}
                <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-slate-600">Total Statements</p>
                        <TrendingUp className="h-4 w-4 text-blue-600" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{totalStatements}</p>
                    <p className="text-xs text-slate-500 mt-1">Bank transactions</p>
                </div>

                {/* Total Bills */}
                <div className="rounded-2xl bg-purple-50 border border-purple-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-slate-600">Total Bills</p>
                        <Activity className="h-4 w-4 text-purple-600" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{totalBills}</p>
                    <p className="text-xs text-slate-500 mt-1">Maintenance bills</p>
                </div>

                {/* Matched Transactions */}
                <div className="rounded-2xl bg-green-50 border border-green-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-slate-600">Matched</p>
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{matchedCount}</p>
                    <p className="text-xs text-slate-500 mt-1">{matchPercentage}% of statements</p>
                </div>

                {/* Unmatched Transactions */}
                <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-slate-600">Unmatched</p>
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{unmatchedCount}</p>
                    <p className="text-xs text-slate-500 mt-1">Need reconciliation</p>
                </div>
            </div>

            {/* Health Status */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Ledger Health Status</h3>
                
                <div className="space-y-4">
                    {/* Match Rate Indicator */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-slate-700">Transaction Match Rate</span>
                            <span className={`text-sm font-semibold ${matchPercentage >= 80 ? 'text-green-600' : matchPercentage >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                {matchPercentage}%
                            </span>
                        </div>
                        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                                className={`h-full transition-all ${matchPercentage >= 80 ? 'bg-green-500' : matchPercentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                style={{ width: `${matchPercentage}%` }}
                            />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            {matchPercentage >= 80 ? 'Excellent reconciliation status' : matchPercentage >= 50 ? 'Moderate reconciliation - some unmatched items' : 'Poor reconciliation - requires attention'}
                        </p>
                    </div>

                    {/* Reconciliation Status */}
                    <div className="pt-4 border-t border-slate-200">
                        <div className="flex items-center gap-2 text-sm">
                            {unmatchedCount === 0 ? (
                                <>
                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                    <span className="text-green-700 font-medium">All transactions reconciled</span>
                                </>
                            ) : (
                                <>
                                    <AlertCircle className="h-4 w-4 text-orange-600" />
                                    <span className="text-orange-700 font-medium">{unmatchedCount} transactions pending reconciliation</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Matched Transactions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Matches</h3>
                
                {matchedResults.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {matchedResults.slice(0, 10).map((result, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-slate-700">{result.statement}</p>
                                    <p className="text-xs text-slate-500">→ {result.bill}</p>
                                </div>
                                {result.matched && (
                                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-slate-500 text-center py-4">No matched transactions available</p>
                )}
            </div>
        </div>
    );
};

export default LedgerSummary;
