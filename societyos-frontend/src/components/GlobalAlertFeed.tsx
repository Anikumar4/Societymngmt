import React, { useEffect, useState } from 'react';
import { fetchAlerts } from '../services/api';
import { Bell, AlertCircle, CheckCircle } from 'lucide-react';

interface AlertItem {
    id: number;
    message: string;
    type: string;
}

const GlobalAlertFeed: React.FC<{ tenant?: any }> = ({ tenant }) => {
    const [alerts, setAlerts] = useState<AlertItem[]>([]);
    
    useEffect(() => {
        const getAlerts = async () => {
            try {
                const response = await fetchAlerts();
                setAlerts(response);
            } catch (error) {
                console.error('Error fetching alerts:', error);
            }
        };

        getAlerts();
    }, []);

    const getAlertIcon = (type: string) => {
        switch (type) {
            case 'urgent': return <AlertCircle className="h-5 w-5 text-red-500" />;
            case 'warning': return <Bell className="h-5 w-5 text-yellow-500" />;
            default: return <CheckCircle className="h-5 w-5 text-green-500" />;
        }
    };

    const getAlertStyle = (type: string) => {
        switch (type) {
            case 'urgent': return 'bg-red-50 border-red-200 text-red-800';
            case 'warning': return 'bg-yellow-50 border-yellow-200 text-yellow-800';
            default: return 'bg-green-50 border-green-200 text-green-800';
        }
    };

    return (
        <div className="bg-white shadow-xl rounded-xl p-6 border border-slate-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center">
                <Bell className="h-5 w-5 text-indigo-500 mr-2" />
                Global Alerts
            </h2>
            <div className="space-y-3">
                {alerts.map((alert, index) => (
                    <div key={alert.id} className={`p-4 rounded-lg border ${getAlertStyle(alert.type)}`}>
                        <div className="flex items-start space-x-3">
                            {getAlertIcon(alert.type)}
                            <div className="flex-1">
                                <p className="font-medium">{alert.message}</p>
                                <p className="text-sm opacity-75 mt-1">Alert #{alert.id}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default GlobalAlertFeed;