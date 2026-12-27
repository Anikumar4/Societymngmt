import React from 'react';
import { Smartphone, CreditCard, Receipt, FileCheck } from 'lucide-react';

const ResidentPWA: React.FC = () => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex flex-col items-center justify-center p-6">
            <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                    <div className="bg-indigo-600 p-4 rounded-full">
                        <Smartphone className="h-12 w-12 text-white" />
                    </div>
                </div>
                <h1 className="text-4xl font-bold text-slate-800 mb-2">Welcome to SocietyOS</h1>
                <p className="text-lg text-slate-600">Your mobile-first interface for managing society services.</p>
            </div>
            <div className="bg-white shadow-xl rounded-2xl p-8 w-full max-w-md border border-slate-200">
                <h2 className="text-2xl font-semibold text-slate-800 mb-6 text-center">Quick Actions</h2>
                <div className="space-y-4">
                    <button className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-4 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-lg flex items-center justify-center space-x-3">
                        <CreditCard className="h-5 w-5" />
                        <span className="font-semibold">Make Maintenance Payment</span>
                    </button>
                    <button className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-4 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg flex items-center justify-center space-x-3">
                        <Receipt className="h-5 w-5" />
                        <span className="font-semibold">View Receipt History</span>
                    </button>
                    <button className="w-full bg-gradient-to-r from-purple-500 to-purple-600 text-white py-4 rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all duration-200 shadow-lg flex items-center justify-center space-x-3">
                        <FileCheck className="h-5 w-5" />
                        <span className="font-semibold">Request No Objection Certificate</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ResidentPWA;