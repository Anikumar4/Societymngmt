import React from 'react';
import { Calendar, AlertTriangle } from 'lucide-react';

const ComplianceMonitor: React.FC = () => {
    const today = new Date(2026, 3, 18); // April 18, 2026 (months are 0-based)
    const targetDate = new Date(2026, 8, 30); // September 30, 2026

    const totalDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const daysRemaining = Math.max(0, totalDays);

    const progressPercentage = Math.max(0, Math.min(100, ((totalDays - daysRemaining) / totalDays) * 100));
    const isUrgent = daysRemaining <= 30;

    const formatDays = (days: number) => {
        if (days === 0) return 'Overdue';
        if (days === 1) return '1 day';
        return `${days} days`;
    };

    const Card = ({ title, icon: Icon }: { title: string; icon: React.ComponentType<any> }) => (
        <div className="bg-white shadow-xl rounded-xl p-6 border border-slate-200">
            <div className="flex items-center mb-4">
                <Icon className="h-6 w-6 text-indigo-500 mr-3" />
                <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
            </div>
            <div className="mb-4">
                <div className="text-3xl font-bold text-slate-800 mb-1">
                    {formatDays(daysRemaining)}
                </div>
                <p className="text-slate-600 text-sm">until September 30, 2026</p>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-3 mb-2">
                <div
                    className={`h-3 rounded-full transition-all duration-500 ${isUrgent ? 'bg-red-500' : 'bg-green-500'}`}
                    style={{ width: `${progressPercentage}%` }}
                ></div>
            </div>
            <p className={`text-sm font-medium ${isUrgent ? 'text-red-600' : 'text-green-600'}`}>
                {isUrgent ? 'Urgent: Action Required' : 'On Track'}
            </p>
        </div>
    );

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card title="Statutory Audit" icon={Calendar} />
            <Card title="AGM Status" icon={AlertTriangle} />
        </div>
    );
};

export default ComplianceMonitor;