import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import legalConfig from '../config/legalConfig.json';
import { FileText } from 'lucide-react';

const NocGenerator: React.FC<{ tenant?: any }> = ({ tenant }) => {
    const [nocData, setNocData] = useState({
        memberName: tenant?.name || '',
        memberId: tenant?.id || '',
        balance: tenant?.dues || 0,
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setNocData({ ...nocData, [name]: value });
    };

    const generateNoc = () => {
        if (nocData.balance === 0) {
            const doc = new jsPDF();
            doc.text(`No Objection Certificate`, 10, 10);
            doc.text(`This is to certify that ${nocData.memberName} (ID: ${nocData.memberId}) has a zero balance with the society.`, 10, 20);
            doc.text(`Society: ${tenant?.name}`, 10, 30);
            doc.save(`${nocData.memberName}_NOC.pdf`);
        } else {
            alert('NOC can only be generated for members with a zero balance.');
        }
    };

    return (
        <div className="bg-white shadow-xl rounded-xl p-6 border border-slate-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center">
                <FileText className="h-5 w-5 text-indigo-500 mr-2" />
                Generate No Objection Certificate
            </h2>
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Member Name</label>
                        <input
                            type="text"
                            name="memberName"
                            placeholder="Member Name"
                            value={nocData.memberName}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Member ID</label>
                        <input
                            type="text"
                            name="memberId"
                            placeholder="Member ID"
                            value={nocData.memberId}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Balance</label>
                        <input
                            type="number"
                            name="balance"
                            placeholder="Balance"
                            value={nocData.balance}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                </div>
                <button 
                    onClick={generateNoc} 
                    className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white font-semibold py-3 px-6 rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition-all duration-200 shadow-md"
                >
                    Generate NOC
                </button>
            </div>
        </div>
    );
};

export default NocGenerator;