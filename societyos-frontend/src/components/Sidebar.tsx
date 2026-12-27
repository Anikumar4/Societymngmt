import React from 'react';
import { Building2, History } from 'lucide-react';

const Sidebar: React.FC<{
    tenants?: any[];
    selectedTenant?: any;
    onSelectTenant?: (tenant: any) => void;
    activeModule?: 'dashboard' | 'audit_log';
    onSelectModule?: (module: 'dashboard' | 'audit_log') => void;
}> = ({ tenants = [], selectedTenant, onSelectTenant, activeModule = 'dashboard', onSelectModule }) => {
    return (
        <div className="w-80 bg-gradient-to-b from-slate-800 to-slate-900 text-white shadow-xl min-h-screen">
            <div className="p-6 border-b border-slate-700">
                <div className="flex items-center space-x-3">
                    <Building2 className="h-8 w-8 text-indigo-400" />
                    <h2 className="text-xl font-bold">SocietyOS</h2>
                </div>
                <p className="text-slate-300 text-sm mt-1">Multi-Tenant Manager</p>
            </div>
            <div className="p-4">
                <h3 className="text-slate-300 text-sm font-semibold uppercase tracking-wide mb-3">Select Society</h3>
                <ul className="space-y-2">
                    {tenants.map((tenant) => (
                        <li key={tenant.id}>
                            <button
                                className={`w-full text-left p-3 rounded-lg transition-all duration-200 ${
                                    selectedTenant?.id === tenant.id
                                        ? 'bg-indigo-600 text-white shadow-md'
                                        : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                                }`}
                                onClick={() => onSelectTenant && onSelectTenant(tenant)}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="font-medium">{tenant.name}</div>
                                    <span className="text-xs rounded-full bg-white/10 px-2 py-0.5">₹{tenant.debt?.toLocaleString()}</span>
                                </div>
                                <div className="text-xs opacity-75 mt-1">Wing Management • {tenant.debt > 1000 ? 'High dues' : 'Healthy'}</div>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="border-t border-slate-700 p-4 mt-4">
                <button
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${activeModule === 'audit_log' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}
                    onClick={() => onSelectModule?.('audit_log')}
                >
                    <History className="h-4 w-4" />
                    <span>System Audit Log</span>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;