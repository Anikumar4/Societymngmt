import React, { useEffect, useState } from 'react';
import { fetchBankStatements, fetchMaintenanceBills } from '../services/api';
import { matchStatementsToBills } from '../utils/financial';
import { Edit3, Save, X, Plus, Trash2 } from 'lucide-react';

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

const AutonomousLedger: React.FC<{ tenant?: { name: string } }> = ({ tenant }) => {
    const [bankStatements, setBankStatements] = useState<BankStatement[]>([]);
    const [maintenanceBills, setMaintenanceBills] = useState<MaintenanceBill[]>([]);
    const [matchedResults, setMatchedResults] = useState<MatchedResult[]>([]);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editForm, setEditForm] = useState({ date: '', amount: '', description: '' });
    const [showAddForm, setShowAddForm] = useState(false);
    const [newEntry, setNewEntry] = useState({ date: '', amount: '', description: '' });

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

    const handleEdit = (statement: BankStatement) => {
        setEditingId(statement.id);
        setEditForm({
            date: statement.date,
            amount: statement.amount.toString(),
            description: statement.description,
        });
    };

    const handleSaveEdit = (id: number) => {
        setBankStatements((current) =>
            current.map((stmt) =>
                stmt.id === id
                    ? {
                        ...stmt,
                        date: editForm.date,
                        amount: Number(editForm.amount),
                        description: editForm.description,
                    }
                    : stmt
            )
        );
        setEditingId(null);
    };

    const handleDelete = (id: number) => {
        setBankStatements((current) => current.filter((stmt) => stmt.id !== id));
    };

    const handleAddEntry = () => {
        if (newEntry.date && newEntry.amount && newEntry.description) {
            const newStatement: BankStatement = {
                id: Math.max(...bankStatements.map(s => s.id), 0) + 1,
                date: newEntry.date,
                amount: Number(newEntry.amount),
                description: newEntry.description,
            };
            setBankStatements((current) => [newStatement, ...current]);
            setNewEntry({ date: '', amount: '', description: '' });
            setShowAddForm(false);
        }
    };

    if (!tenant) {
        return (
            <div className="bg-white rounded-xl p-6 border border-slate-200 text-slate-500 text-center">
                No society selected for Autonomous Ledger.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-semibold text-slate-900 flex items-center gap-2 mb-1">
                    <Edit3 className="h-6 w-6 text-indigo-600" />
                    Ledger Entries
                </h2>
                <p className="text-sm text-slate-600">Edit and manage ledger transactions for {tenant.name}</p>
            </div>

            {/* Add New Entry Button */}
            <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
                <Plus className="h-4 w-4" />
                Add New Entry
            </button>

            {/* Add New Entry Form */}
            {showAddForm && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <input
                            type="date"
                            value={newEntry.date}
                            onChange={(e) => setNewEntry((c) => ({ ...c, date: e.target.value }))}
                            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                            placeholder="Date"
                        />
                        <input
                            type="number"
                            value={newEntry.amount}
                            onChange={(e) => setNewEntry((c) => ({ ...c, amount: e.target.value }))}
                            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                            placeholder="Amount"
                        />
                        <input
                            type="text"
                            value={newEntry.description}
                            onChange={(e) => setNewEntry((c) => ({ ...c, description: e.target.value }))}
                            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                            placeholder="Description"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleAddEntry}
                            className="inline-flex items-center gap-1 bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                            <Save className="h-3 w-3" /> Save
                        </button>
                        <button
                            onClick={() => {
                                setShowAddForm(false);
                                setNewEntry({ date: '', amount: '', description: '' });
                            }}
                            className="inline-flex items-center gap-1 bg-slate-300 text-slate-700 px-3 py-1 rounded text-sm hover:bg-slate-400"
                        >
                            <X className="h-3 w-3" /> Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Ledger Entries Table */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50">
                                <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                                <th className="px-4 py-3 text-left font-semibold text-slate-700">Description</th>
                                <th className="px-4 py-3 text-right font-semibold text-slate-700">Amount</th>
                                <th className="px-4 py-3 text-center font-semibold text-slate-700">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bankStatements.map((statement) => (
                                <tr key={statement.id} className="border-b border-slate-100 hover:bg-slate-50">
                                    {editingId === statement.id ? (
                                        <>
                                            <td className="px-4 py-3">
                                                <input
                                                    type="date"
                                                    value={editForm.date}
                                                    onChange={(e) => setEditForm((c) => ({ ...c, date: e.target.value }))}
                                                    className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:border-indigo-500"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <input
                                                    type="text"
                                                    value={editForm.description}
                                                    onChange={(e) => setEditForm((c) => ({ ...c, description: e.target.value }))}
                                                    className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:border-indigo-500"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <input
                                                    type="number"
                                                    value={editForm.amount}
                                                    onChange={(e) => setEditForm((c) => ({ ...c, amount: e.target.value }))}
                                                    className="w-full px-2 py-1 border border-slate-300 rounded text-sm text-right focus:outline-none focus:border-indigo-500"
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    onClick={() => handleSaveEdit(statement.id)}
                                                    className="inline-flex items-center gap-1 text-green-600 hover:text-green-700 font-medium text-sm"
                                                >
                                                    <Save className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => setEditingId(null)}
                                                    className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 font-medium text-sm ml-2"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td className="px-4 py-3 text-slate-700">{statement.date}</td>
                                            <td className="px-4 py-3 text-slate-700">{statement.description}</td>
                                            <td className="px-4 py-3 text-right text-slate-900 font-medium">₹{statement.amount.toLocaleString('en-IN')}</td>
                                            <td className="px-4 py-3 text-center space-x-2">
                                                <button
                                                    onClick={() => handleEdit(statement)}
                                                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium text-sm"
                                                >
                                                    <Edit3 className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(statement.id)}
                                                    className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 font-medium text-sm"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {bankStatements.length === 0 && (
                    <div className="text-center py-8 text-slate-500">
                        No ledger entries. Click "Add New Entry" to create one.
                    </div>
                )}
            </div>
        </div>
    );
};

export default AutonomousLedger;