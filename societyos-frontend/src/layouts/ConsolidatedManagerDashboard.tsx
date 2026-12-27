// Type for defaulter entries in SOCIETY_DATA
import React, { Suspense, lazy, useMemo, useState } from 'react';
import Sidebar from '../components/Sidebar';
import GlobalAlertFeed from '../components/GlobalAlertFeed';
import { SOCIETY_DATA } from '../data/societyData';
import { Users, AlertTriangle, ShieldCheck, Receipt, Gavel } from 'lucide-react';
import { Tenant } from '../hooks/useTenants';

const NocGenerator = lazy(() => import('../components/NocGenerator'));
const GroupedCalendar = lazy(() => import('../components/GroupedCalendar'));
const RoadmapCommandCenter = lazy(() => import('../components/RoadmapCommandCenter'));
const SocietyVault = lazy(() => import('../components/SocietyVault'));
const FinanceCommandCenter = lazy(() => import('../components/FinanceCommandCenter'));
const SystemAuditLog = lazy(() => import('../components/SystemAuditLog'));
const CommunicationHub = lazy(() => import('../components/CommunicationHub'));
const SocietyGovernance = lazy(() => import('./SocietyGovernance'));
const MemberDirectory = lazy(() => import('../components/MemberDirectory'));

type Defaulter = { name: string; debt: number };

type AuditLogEntry = {
    id: string;
    timestamp: string;
    module: string;
    operator: string;
    actionType: string;
    unitNo: string;
    description: string;
};

const ConsolidatedManagerDashboard: React.FC<{
    tenant?: Tenant;
    tenants?: Tenant[];
    selectedTenant?: Tenant | null;
    onSelectTenant?: (tenant: Tenant) => void;
    isLoading?: boolean;
}> = ({ tenant, tenants, selectedTenant, onSelectTenant, isLoading = false }) => {
    const societyData = selectedTenant ? SOCIETY_DATA[selectedTenant.name as keyof typeof SOCIETY_DATA] : null;
    const nextMilestone = societyData?.roadmap?.[0];
    const [activePanel, setActivePanel] = useState<
        'home' | 'governance' | 'roadmap' | 'vault' | 'finance' | 'members' | 'commhub'
    >('home');
    const [activeModule, setActiveModule] = useState<'dashboard' | 'audit_log'>('dashboard');
    const [globalAuditLogs, setGlobalAuditLogs] = useState<AuditLogEntry[]>([
        {
            id: 'audit-1',
            timestamp: '2026-06-28 14:32',
            module: 'Directory',
            operator: 'Admin (System)',
            actionType: 'SYNC_DATA',
            unitNo: 'All',
            description: 'Initial data sync from cooperative registry',
        },
        {
            id: 'audit-2',
            timestamp: '2026-06-27 09:15',
            module: 'Finance',
            operator: 'P. Sharma (Secretary)',
            actionType: 'EXPENSE_ENTRY',
            unitNo: 'RoyalOak A1',
            description: 'Recorded lift motor service expense for maintenance reserve',
        },
    ]);

    const logGlobalAction = (module: string, operator: string, actionType: string, unitNo: string, description: string) => {
        const now = new Date();
        const timestamp = `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
        setGlobalAuditLogs((current) => [{
            id: `${Date.now()}`,
            timestamp,
            module,
            operator,
            actionType,
            unitNo,
            description,
        }, ...current]);
    };

    // Gateway card handlers
    const handleGovernanceClick = () => setActivePanel('governance');
    const handleMembersClick = () => setActivePanel('members');
    const handleComplianceClick = () => setActivePanel('roadmap');
    const handleVaultClick = () => setActivePanel('vault');
    const handleFinanceClick = () => setActivePanel('finance');
    const handleClosePanel = () => setActivePanel('home');
    const handleModuleSelect = (module: 'dashboard' | 'audit_log') => {
        setActiveModule(module);
        setActivePanel('home');
    };

    const getComplianceScore = (status: string) => {
        switch (status) {
            case 'Filed':
                return 92;
            case 'Pending':
                return 72;
            case 'Overdue':
                return 45;
            default:
                return 68;
        }
    };

    const lazyPanelFallback = (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
            Loading module...
        </div>
    );

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
            <Sidebar
                tenants={tenants}
                selectedTenant={selectedTenant}
                onSelectTenant={onSelectTenant}
                activeModule={activeModule}
                onSelectModule={handleModuleSelect}
            />
            <main className="flex-1 p-6">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Consolidated Manager Dashboard</h1>
                    {selectedTenant && <p className="text-slate-600">Managing {selectedTenant.name}</p>}
                </div>
                {isLoading ? (
                    <div className="mb-8 rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm text-slate-600">
                        Loading society data and preparing the dashboard...
                    </div>
                ) : !selectedTenant ? (
                    <div className="mb-8 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 shadow-sm text-slate-600">
                        Choose a society from the sidebar to view live governance, finance, and compliance insights.
                    </div>
                ) : null}
                {activeModule === 'audit_log' && (
                    <div className="mt-2">
                        <Suspense fallback={lazyPanelFallback}>
                            <SystemAuditLog logs={globalAuditLogs} />
                        </Suspense>
                    </div>
                )}
                {activeModule === 'dashboard' && societyData && (
                    <>
                        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                    <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Live snapshot</p>
                                    <h2 className="mt-1 text-xl font-semibold text-slate-800">{selectedTenant?.name ?? 'Society'}</h2>
                                    <p className="mt-2 text-sm text-slate-600">Occupancy is {societyData.occupancy}% and the latest compliance status is {societyData.compliance.toLowerCase()}.</p>
                                </div>
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-xs text-slate-500">Occupancy</p>
                                        <p className="text-lg font-semibold text-slate-800">{societyData.occupancy}%</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-xs text-slate-500">Dues</p>
                                        <p className="text-lg font-semibold text-slate-800">₹{societyData.totalDues.toLocaleString()}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-xs text-slate-500">Requests</p>
                                        <p className="text-lg font-semibold text-slate-800">{societyData.requests}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-xs text-slate-500">Next milestone</p>
                                        <p className="text-sm font-semibold text-slate-800">{nextMilestone?.name ?? 'No milestone'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
                        {/* Governance Gateway Card */}
                        <div className="bg-gradient-to-r from-indigo-500 to-indigo-700 text-white shadow-lg rounded-xl p-6 cursor-pointer transition hover:shadow-2xl" onClick={handleGovernanceClick} role="button" tabIndex={0}>
                            <div className="flex items-center justify-between mb-2">
                                <div>
                                    <p className="text-indigo-100 text-sm font-medium">Governance Hub</p>
                                    <p className="text-2xl font-bold text-white">Resolutions</p>
                                </div>
                                <Gavel className="h-8 w-8 text-indigo-200" />
                            </div>
                            <div className="text-xs text-slate-200">Next Meeting: 15-Mar-2026</div>
                        </div>
                        {/* Society Vault Card */}
                        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg rounded-xl p-6 cursor-pointer transition hover:shadow-2xl" onClick={handleVaultClick} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleVaultClick(); }}} role="button" tabIndex={0}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-purple-100 text-sm font-medium">Society Vault</p>
                                    <p className="text-2xl font-bold">Documents</p>
                                </div>
                                <ShieldCheck className="h-8 w-8 text-purple-200" />
                            </div>
                        </div>
                        {/* Finance Hub Card */}
                        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg rounded-xl p-6 cursor-pointer transition hover:shadow-2xl" onClick={handleFinanceClick} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleFinanceClick(); }}} role="button" tabIndex={0}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-emerald-100 text-sm font-medium">Finance Hub</p>
                                    <p className="text-2xl font-bold">Ledger</p>
                                </div>
                                <Receipt className="h-8 w-8 text-emerald-200" />
                            </div>
                        </div>
                        {/* Members Directory Card */}
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg rounded-xl p-6 cursor-pointer transition hover:shadow-2xl" onClick={handleMembersClick} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleMembersClick(); }}} role="button" tabIndex={0}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-blue-100 text-sm font-medium">Members Directory</p>
                                    <p className="text-2xl font-bold">View</p>
                                </div>
                                <Users className="h-8 w-8 text-blue-200" />
                            </div>
                        </div>
                        {/* Compliance Score Card */}
                        <div className="h-full rounded-xl border border-emerald-200 bg-emerald-50 shadow-lg p-6 cursor-pointer transition hover:shadow-2xl" onClick={handleComplianceClick} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleComplianceClick(); }}} role="button" tabIndex={0}>
                            <div className="flex h-full flex-col justify-between gap-6">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-700/70">Compliance Score</p>
                                        <p className="mt-3 text-5xl font-semibold leading-none text-emerald-700">{societyData ? getComplianceScore(societyData.compliance) : 0}%</p>
                                    </div>
                                    <ShieldCheck className="h-10 w-10 text-emerald-700" />
                                </div>
                                <div className="rounded-3xl bg-white/80 px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm">
                                    Society is Audit-Ready
                                </div>
                            </div>
                        </div>
                    </div>
                    </>
                )}
                {activePanel === 'governance' && (
                    <div className="mt-8">
                        <Suspense fallback={lazyPanelFallback}>
                            <SocietyGovernance onBack={handleClosePanel} selectedSociety={selectedTenant?.name} logGlobalAction={logGlobalAction} />
                        </Suspense>
                    </div>
                )}
                {activePanel === 'roadmap' && (
                    <div className="mt-8">
                        <Suspense fallback={lazyPanelFallback}>
                            <RoadmapCommandCenter selectedSociety={selectedTenant} onClose={handleClosePanel} />
                        </Suspense>
                    </div>
                )}
                {activePanel === 'vault' && (
                    <div className="mt-8">
                        <Suspense fallback={lazyPanelFallback}>
                            <SocietyVault selectedSociety={selectedTenant} onClose={handleClosePanel} />
                        </Suspense>
                    </div>
                )}
                {activePanel === 'finance' && (
                    <div className="mt-8">
                        <Suspense fallback={lazyPanelFallback}>
                            <FinanceCommandCenter selectedSociety={selectedTenant} onClose={handleClosePanel} logGlobalAction={logGlobalAction} />
                        </Suspense>
                    </div>
                )}
                {activePanel === 'members' && (
                    <div className="mt-8">
                        <Suspense fallback={lazyPanelFallback}>
                            <MemberDirectory selectedSociety={selectedTenant ? selectedTenant.name : ''} logGlobalAction={logGlobalAction} />
                        </Suspense>
                        <div className="mt-4">
                            <button className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg" onClick={handleClosePanel}>Back to Dashboard</button>
                        </div>
                    </div>
                )}
                {activePanel === 'commhub' && (
                    <div className="mt-8">
                        <Suspense fallback={lazyPanelFallback}>
                            <CommunicationHub onClose={handleClosePanel} selectedSociety={selectedTenant?.name} logGlobalAction={logGlobalAction} />
                        </Suspense>
                    </div>
                )}
                {/* Default dashboard content if no module/panel is active */}
                {activeModule === 'dashboard' && !activePanel && societyData && (
                    <>
                        <div className="grid grid-cols-1 gap-8 mb-8">
                            <Suspense fallback={lazyPanelFallback}>
                                <GroupedCalendar />
                            </Suspense>
                            <div className="bg-white shadow-xl rounded-xl p-6 border border-slate-200">
                                <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center">
                                    <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
                                    Defaulters
                                </h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full table-auto">
                                        <thead>
                                            <tr className="bg-slate-100 text-slate-700">
                                                <th className="px-4 py-3 text-left font-semibold">Flat & Name</th>
                                                <th className="px-4 py-3 text-left font-semibold">Debt Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {societyData.defaulters.map((defaulter: Defaulter, index: number) => (
                                                <tr key={index} className="border-t border-slate-200 hover:bg-slate-50">
                                                    <td className="px-4 py-3 text-slate-800">{defaulter.name}</td>
                                                    <td className="px-4 py-3 text-red-600 font-semibold">₹{defaulter.debt.toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <GlobalAlertFeed tenant={tenant} />
                            <Suspense fallback={lazyPanelFallback}>
                                <NocGenerator tenant={tenant} />
                            </Suspense>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
};

export default ConsolidatedManagerDashboard;