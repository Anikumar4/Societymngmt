import React from 'react';
import { FileText, ShieldCheck, HardDrive, Eye, Upload, AlertTriangle } from 'lucide-react';

interface Document {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'Uploaded' | 'Missing' | 'Digital Only';
  isCritical?: boolean;
}

const documents: Document[] = [
  {
    id: 'oc',
    name: 'Occupation Certificate (OC)',
    description: 'Official certificate confirming the building is fit for occupation',
    category: 'Property & Foundational',
    status: 'Uploaded',
    isCritical: true,
  },
  {
    id: 'bye-laws',
    name: 'Society Bye-laws',
    description: 'Rules and regulations governing the society operations',
    category: 'Property & Foundational',
    status: 'Digital Only',
    isCritical: true,
  },
  {
    id: 'conveyance',
    name: 'Conveyance Deed',
    description: 'Legal document transferring land ownership to the society',
    category: 'Ownership & Land',
    status: 'Missing',
    isCritical: true,
  },
  {
    id: 'ij-forms',
    name: 'I & J Forms',
    description: 'Forms 1 and 7 for society registration and amendments',
    category: 'Statutory Registers',
    status: 'Uploaded',
  },
  {
    id: 'audit-2024-25',
    name: 'Audit Report 2024-25',
    description: 'Annual financial audit report for the fiscal year',
    category: 'Financial & Legal',
    status: 'Missing',
    isCritical: true,
  },
];

const SocietyVault: React.FC = () => {
  // Calculate completion stats
  const totalDocs = documents.length;
  const uploadedDocs = documents.filter(doc => doc.status === 'Uploaded').length;
  const completionPercentage = Math.round((uploadedDocs / totalDocs) * 100);

  // Get missing critical documents
  const missingCritical = documents.filter(doc => doc.status === 'Missing' && doc.isCritical).slice(0, 3);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Uploaded':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <ShieldCheck className="w-3 h-3 mr-1" />
            Verified
          </span>
        );
      case 'Missing':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Pending
          </span>
        );
      case 'Digital Only':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <HardDrive className="w-3 h-3 mr-1" />
            E-Copy
          </span>
        );
      default:
        return null;
    }
  };

  const getActionButton = (status: string) => {
    if (status === 'Uploaded') {
      return (
        <button className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
          <Eye className="w-4 h-4 mr-1" />
          View
        </button>
      );
    }
    if (status === 'Missing') {
      return (
        <button className="inline-flex items-center px-3 py-1.5 border border-indigo-300 rounded-md text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100">
          <Upload className="w-4 h-4 mr-1" />
          Upload
        </button>
      );
    }
    return null;
  };

  const categories = ['Property & Foundational', 'Ownership & Land', 'Statutory Registers', 'Financial & Legal'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 rounded-lg shadow-lg p-6 text-white">
        <div className="flex items-center mb-4">
          <ShieldCheck className="h-8 w-8 text-indigo-300 mr-3" />
          <h1 className="text-2xl font-bold">Society Vault</h1>
        </div>
        <p className="text-slate-300">Secure storage for all society documents and records</p>
      </div>

      {/* Vault Completion Score */}
      <div className="bg-white rounded-lg shadow-sm p-6 border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Vault Completion</h2>
          <span className="text-2xl font-bold text-indigo-600">{completionPercentage}%</span>
        </div>
        <p className="text-slate-600 mb-4">
          {uploadedDocs} of {totalDocs} mandatory documents are secured
        </p>
        <div className="w-full bg-slate-200 rounded-full h-3">
          <div
            className="bg-indigo-500 h-3 rounded-full transition-all duration-500"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>

      {/* Missing Documents Alert */}
      {missingCritical.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <AlertTriangle className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-red-800 mb-2">Missing Critical Documents</h3>
              <ul className="text-sm text-red-700 space-y-1">
                {missingCritical.map(doc => (
                  <li key={doc.id}>• {doc.name}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Document Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {categories.map(category => {
          const categoryDocs = documents.filter(doc => doc.category === category);
          return (
            <div key={category} className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-4 border-b border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800 flex items-center">
                  <FileText className="h-5 w-5 text-indigo-500 mr-2" />
                  {category}
                </h3>
              </div>
              <div className="p-4 space-y-4">
                {categoryDocs.map(doc => (
                  <div key={doc.id} className="flex items-start justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-900">{doc.name}</h4>
                      <p className="text-sm text-slate-600 mt-1">{doc.description}</p>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      {getStatusBadge(doc.status)}
                      {getActionButton(doc.status)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SocietyVault;