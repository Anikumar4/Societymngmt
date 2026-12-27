import React, { useMemo, useState } from 'react';
import { Phone, Mail, User, Home, Users, AlertCircle, FileText, ArrowLeft, Filter, ChevronDown, Download, LayoutGrid, LayoutList, Upload } from 'lucide-react';
import { SOCIETY_DATA } from '../data/societyData';

interface Member {
  flatNo: string;
  primaryName: string;
  assetOwnerName?: string;
  flatArea?: number;
  ledgerBalance?: number;
  residentType: 'Owner' | 'Tenant' | 'Vacant';
  policeVerified: boolean;
  agreementEndDate: string | null;
  agentName: string | null;
  mobile: string;
  email: string;
  intercomExt: string;
  emergencyContact: string;
  shareCertificateNo?: string;
  nominees?: string[];
  isNomineeRegistered?: boolean;
  nomineeName?: string;
  agreementRegNo?: string;
  policeVerificationDate?: string;
  isPvExpired?: boolean;
  registeredVehicles?: Array<{ plateNo: string; stickerId: string }>;
  documents?: Array<{ docType: string; fileName: string; size: number; uploadedAt: string }>;
}

const getBorderColor = (type: string) =>
  type === 'Owner' ? 'border-blue-500' : 'border-amber-500';

const getDot = (color: string, title: string) => (
  <span title={title} className={`inline-block w-2.5 h-2.5 rounded-full mr-1 ${color === 'green' ? 'bg-green-500' : 'bg-red-500'}`} />
);

const getAllowedDocumentTypes = (residentType?: Member['residentType']) => {
  if (residentType === 'Owner') {
    return ['Index II', 'Sale/Transfer Deed', 'Share Certificate', 'Other'];
  }
  if (residentType === 'Tenant') {
    return ['Rent Agreement', 'Police Verification', 'Other'];
  }
  return ['Other'];
};

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const getRequiredDocuments = (residentType?: Member['residentType']) => {
  if (residentType === 'Owner') {
    return ['Index II', 'Sale/Transfer Deed', 'Share Certificate'];
  }
  if (residentType === 'Tenant') {
    return ['Rent Agreement', 'Police Verification'];
  }
  return [];
};

const calculateCompliancePercentage = (member: Member | Partial<Member>) => {
  const required = getRequiredDocuments(member.residentType);
  if (required.length === 0) return 100;
  
  const uploaded = member.documents || [];
  const providedDocTypes = new Set(uploaded.map(doc => doc.docType));
  const compliantDocs = required.filter(docType => providedDocTypes.has(docType)).length;
  
  return Math.round((compliantDocs / required.length) * 100);
};

interface MemberDirectoryProps {
  selectedSociety: string;
  onClose?: () => void;
  logGlobalAction?: (module: string, operator: string, actionType: string, unitNo: string, description: string) => void;
}

const MemberDirectory: React.FC<MemberDirectoryProps> = ({ selectedSociety, onClose, logGlobalAction }) => {
  const societyData = (SOCIETY_DATA as unknown as Record<string, { members: Member[] }>)[selectedSociety];

  const members = useMemo<Member[]>(() => {
    if (!selectedSociety || !societyData) return [];
    return societyData.members || [];
  }, [selectedSociety, societyData]);

  const [directoryTab, setDirectoryTab] = useState<'members' | 'occupancy' | 'audit_log'>('members');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterOccupancy, setFilterOccupancy] = useState<'all' | 'owner-occupied' | 'tenant-occupied' | 'vacant'>('all');
  const [filterComplianceStatus, setFilterComplianceStatus] = useState<'all' | 'compliant' | 'red-flags'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [auditSearchTerm, setAuditSearchTerm] = useState<string>('');
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);
  const [editingUnitData, setEditingUnitData] = useState<Member | null>(null);
  const [formData, setFormData] = useState<Partial<Member> | null>(null);
  const [isComplianceViewOpen, setIsComplianceViewOpen] = useState<boolean>(false);
  const [complianceViewMember, setComplianceViewMember] = useState<Member | null>(null);
  const [isAssetModalOpen, setIsAssetModalOpen] = useState<boolean>(false);
  const [assetEditingUnit, setAssetEditingUnit] = useState<Member | null>(null);
  const [assetFormData, setAssetFormData] = useState<{ nominees: Array<{ name: string; relationship: string; sharePercent: number }>; initiateTransfer: boolean; newOwnerName: string; transferDate: string } | null>(null);
  const [uploadDocType, setUploadDocType] = useState<string>('Other');
  const [auditLogs, setAuditLogs] = useState<Array<{ timestamp: string; user: string; action: string; unit: string; description: string }>>([
    { timestamp: '2026-06-28 14:32', user: 'Admin (System)', action: 'SYNC_DATA', unit: 'All', description: 'Initial data sync from cooperative registry' },
    { timestamp: '2026-06-27 09:15', user: 'P. Sharma (Secretary)', action: 'UPDATE_TENANT', unit: 'A-12', description: 'Updated police verification date for tenant' },
  ]);

  const isRedFlag = (member: Member) => {
    if (member.residentType === 'Owner') {
      return member.isNomineeRegistered === false;
    }
    if (member.residentType === 'Tenant') {
      return !member.policeVerificationDate || member.isPvExpired === true;
    }
    return false;
  };

  const getAuditActionBadgeClass = (action: string) => {
    switch (action) {
      case 'OWNERSHIP_TRANSFER':
        return 'bg-purple-100 text-purple-700';
      case 'VEHICLE_CHANGE':
        return 'bg-amber-100 text-amber-700';
      case 'DOCUMENT_UPLOAD':
        return 'bg-cyan-100 text-cyan-700';
      case 'UPDATE_TENANT':
      case 'NOMINEE_UPDATE':
        return 'bg-emerald-100 text-emerald-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const filteredAuditLogs = useMemo(() => {
    const normalized = auditSearchTerm.trim().toLowerCase();
    if (!normalized) return auditLogs;

    return auditLogs.filter((entry) =>
      entry.unit.toLowerCase().includes(normalized) ||
      entry.user.toLowerCase().includes(normalized) ||
      entry.description.toLowerCase().includes(normalized)
    );
  }, [auditLogs, auditSearchTerm]);

  const filtered = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    
    if (directoryTab === 'members') {
      // Show all members (all resident types) with search filter
      return members.filter((member: Member) => {
        const matchesSearch = 
          member.flatNo.toLowerCase().includes(normalizedSearch) ||
          member.assetOwnerName?.toLowerCase().includes(normalizedSearch) ||
          member.primaryName.toLowerCase().includes(normalizedSearch) ||
          member.agentName?.toLowerCase().includes(normalizedSearch);
        
        return matchesSearch;
      });
    } else if (directoryTab === 'occupancy') {
      // Show all members with occupancy and compliance filtering
      return members.filter((member: Member) => {
        const matchesSearch = 
          member.flatNo.toLowerCase().includes(normalizedSearch) ||
          member.assetOwnerName?.toLowerCase().includes(normalizedSearch) ||
          member.primaryName.toLowerCase().includes(normalizedSearch) ||
          member.agentName?.toLowerCase().includes(normalizedSearch);
        
        const matchesOccupancy =
          filterOccupancy === 'all' ||
          (filterOccupancy === 'owner-occupied' && member.residentType === 'Owner') ||
          (filterOccupancy === 'tenant-occupied' && member.residentType === 'Tenant') ||
          (filterOccupancy === 'vacant' && member.residentType === 'Vacant');
        
        // Determine if member has a red flag (only relevant for tenants)
        const isRedFlag = member.residentType === 'Tenant' && (!member.policeVerificationDate || member.isPvExpired === true);
        
        // Apply compliance filter - for non-tenants, only show when filtering 'all'
        const matchesCompliance =
          filterComplianceStatus === 'all' ||
          (filterComplianceStatus === 'compliant' && member.residentType === 'Tenant' && !isRedFlag) ||
          (filterComplianceStatus === 'compliant' && member.residentType !== 'Tenant') ||
          (filterComplianceStatus === 'red-flags' && isRedFlag);
        
        return matchesSearch && matchesOccupancy && matchesCompliance;
      });
    }
    
    return [];
  }, [directoryTab, searchTerm, filterOccupancy, filterComplianceStatus, members]);

  const parseFlatNumber = (flatNo: string): [string, number] => {
    const parts = flatNo.split('-');
    const block = parts[0] || '';
    const unit = Number(parts[1] || '0');
    return [block, unit];
  };

  const summary = useMemo(() => {
    let total = members.length;
    let ownerOccupied = 0;
    let tenantOccupied = 0;
    let vacant = 0;

    members.forEach((member) => {
      if (member.residentType === 'Owner') ownerOccupied += 1;
      else if (member.residentType === 'Tenant') tenantOccupied += 1;
      else vacant += 1;
    });

    return { total, ownerOccupied, tenantOccupied, vacant };
  }, [members]);

  const priorityTenants = useMemo(() => {
    return members
      .filter((member) => member.residentType === 'Tenant' && isRedFlag(member))
      .slice(0, 3);
  }, [members]);

  const handleExportStatutoryForm = (dataset: Member[], formType: 'I' | 'J') => {
    const escapeCsvValue = (value: string | number) => {
      const stringValue = String(value);
      return /[",\n]/.test(stringValue) ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
    };

    const headers = formType === 'I'
      ? ['Serial No', 'Flat No', 'Member Name', 'Share Certificate No', 'Nominee Name', 'Occupancy Type']
      : ['Serial No', 'Member Name', 'Father/Husband Name', 'Flat/Unit No', 'Share Certificate No', 'No. of Shares', 'Amount Paid', 'Date of Admission', 'Occupancy Type', 'Nominee Name', 'Contact No', 'Remarks'];

    const rows = dataset.map((member, index) => formType === 'I'
      ? [
          index + 1,
          member.flatNo,
          member.primaryName,
          member.residentType === 'Owner' ? member.shareCertificateNo || '' : '',
          member.residentType === 'Owner' ? member.nomineeName || '' : '',
          member.residentType,
        ]
      : [
          index + 1,
          member.primaryName,
          '',
          member.flatNo,
          member.residentType === 'Owner' ? member.shareCertificateNo || '' : '',
          '1',
          '',
          '',
          member.residentType,
          member.nomineeName || member.nominees?.[0] || '',
          member.mobile || '',
          member.residentType === 'Vacant' ? 'Vacant unit' : 'Active member',
        ]);

    const csvLines: string[] = [];

    if (formType === 'J') {
      csvLines.push(`Form Type,${escapeCsvValue('Form J - Register of Members')}`);
      csvLines.push(`Society Name,${escapeCsvValue(selectedSociety)}`);
      csvLines.push(`Prepared On,${escapeCsvValue(new Date().toLocaleDateString('en-IN'))}`);
      csvLines.push('');
    }

    csvLines.push(headers.join(','));
    csvLines.push(...rows.map((row) => row.map(escapeCsvValue).join(',')));

    const csv = csvLines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedSociety.replace(/\s+/g, '_')}_Statutory_${formType}-Form.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const handleEscalateNotice = (member: Member) => {
    const message = `Dispatching automated non-compliance notice draft for Unit ${member.flatNo} to Communication Hub templates.`;
    console.log(message);
    window.alert(message);
  };

  const openComplianceView = (member: Member) => {
    setComplianceViewMember(member);
    setIsComplianceViewOpen(true);
  };

  const closeComplianceView = () => {
    setIsComplianceViewOpen(false);
    setComplianceViewMember(null);
  };

  const openEditDrawer = (member: Member) => {
    setEditingUnitData(member);
    setFormData({ ...member, documents: member.documents || [] });
    setUploadDocType(getAllowedDocumentTypes(member.residentType)[0] || 'Other');
    setIsEditDrawerOpen(true);
  };

  const closeEditDrawer = () => {
    setIsEditDrawerOpen(false);
    setEditingUnitData(null);
    setFormData(null);
  };

  const handleAddVehicle = () => {
    if (!formData) return;
    const updatedVehicles = [...(formData.registeredVehicles || []), { plateNo: '', stickerId: '' }];
    setFormData({ ...formData, registeredVehicles: updatedVehicles });
  };

  const handleDocumentUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!formData) return;
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const nextDocuments = files.map((file) => ({
      docType: uploadDocType,
      fileName: file.name,
      size: file.size,
      uploadedAt: new Date().toLocaleString('en-IN'),
    }));

    setFormData({
      ...formData,
      documents: [...(formData.documents || []), ...nextDocuments],
    });
    event.target.value = '';
  };

  const handleRemoveDocument = (index: number) => {
    if (!formData) return;
    const updatedDocuments = (formData.documents || []).filter((_, i) => i !== index);
    setFormData({ ...formData, documents: updatedDocuments });
  };

  const handleRemoveVehicle = (index: number) => {
    if (!formData) return;
    const updatedVehicles = (formData.registeredVehicles || []).filter((_, i) => i !== index);
    setFormData({ ...formData, registeredVehicles: updatedVehicles });
  };

  const handleSaveChanges = () => {
    if (!formData || !editingUnitData) return;

    const now = new Date();
    const timestamp = `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    const user = 'M. Joshi (Manager)';
    const targetUnit = editingUnitData.flatNo;

    let description = `Updated `;
    const changes: string[] = [];

    if (formData.primaryName !== editingUnitData.primaryName) changes.push(`Name to ${formData.primaryName}`);
    if (formData.mobile !== editingUnitData.mobile) changes.push(`Mobile to ${formData.mobile}`);
    if (formData.email !== editingUnitData.email) changes.push(`Email to ${formData.email}`);
    if (formData.agreementRegNo !== editingUnitData.agreementRegNo) changes.push(`Agreement Reg to ${formData.agreementRegNo}`);
    if (formData.agreementEndDate !== editingUnitData.agreementEndDate) changes.push(`Lease End to ${formData.agreementEndDate}`);
    if (formData.policeVerificationDate !== editingUnitData.policeVerificationDate) changes.push(`PV Date to ${formData.policeVerificationDate}`);
    if ((formData.registeredVehicles?.length || 0) !== (editingUnitData.registeredVehicles?.length || 0)) changes.push(`vehicle records (${formData.registeredVehicles?.length || 0} vehicles)`);
    if ((formData.documents?.length || 0) !== (editingUnitData.documents?.length || 0)) changes.push(`documents (${formData.documents?.length || 0} files)`);

    description += changes.join(', ') || 'record metadata';

    const actionType = changes.some(c => c.includes('documents')) ? 'DOCUMENT_UPLOAD' : changes.some(c => c.includes('vehicle')) ? 'VEHICLE_CHANGE' : 'UPDATE_TENANT';

    executeDataModification(targetUnit, actionType, description, formData);
    closeEditDrawer();
  };

  const executeDataModification = (unitNo: string, actionType: string, description: string, updatedFields: Partial<Member>) => {
    const now = new Date();
    const timestamp = `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    const user = 'M. Joshi (Manager)';

    const newLogEntry = {
      timestamp,
      user,
      action: actionType,
      unit: unitNo,
      description,
    };

    setAuditLogs((prev) => [newLogEntry, ...prev]);
    logGlobalAction?.('Directory', user, actionType, unitNo, description);

    console.log('\n===== AUDIT LOG ENTRY CREATED =====');
    console.table(newLogEntry);
    console.log('==================================\n');

    window.alert(`✓ Changes saved for Unit ${unitNo}`);
  };

  const openAssetModal = (member: Member) => {
    setAssetEditingUnit(member);
    setAssetFormData({
      nominees: (member.nominees || []).map((name) => ({ name, relationship: '', sharePercent: 0 })),
      initiateTransfer: false,
      newOwnerName: '',
      transferDate: '',
    });
    setIsAssetModalOpen(true);
  };

  const closeAssetModal = () => {
    setIsAssetModalOpen(false);
    setAssetEditingUnit(null);
    setAssetFormData(null);
  };

  const handleSaveAssetChanges = () => {
    if (!assetFormData || !assetEditingUnit) return;

    const targetUnit = assetEditingUnit.flatNo;
    let description = '';

    if (assetFormData.initiateTransfer && assetFormData.newOwnerName && assetFormData.transferDate) {
      const oldOwner = assetEditingUnit.assetOwnerName || assetEditingUnit.primaryName;
      description = `Ownership legally transferred from ${oldOwner} to ${assetFormData.newOwnerName} (Effective: ${assetFormData.transferDate})`;
    } else {
      const nomineeNames = assetFormData.nominees.map((n) => n.name).filter((n) => n);
      description = `Updated nominee list with ${nomineeNames.length} nominee(s): ${nomineeNames.join(', ')}`;
    }

    executeDataModification(targetUnit, assetFormData.initiateTransfer ? 'OWNERSHIP_TRANSFER' : 'NOMINEE_UPDATE', description, {});
    closeAssetModal();
  };

  return (
    <div className="p-4">
      {onClose && (
        <button
          className="flex items-center gap-2 self-start mb-4 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg shadow"
          onClick={onClose}
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>
      )}

      <div className="mb-4 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {[
          { key: 'members', label: 'Members Master Directory', icon: '👥' },
          { key: 'occupancy', label: 'Occupancy & Compliance', icon: '🏢' },
          { key: 'audit_log', label: 'System Audit Log', icon: '📋' },
        ].map((tab) => {
          const active = tab.key === directoryTab;
          return (
            <button
              key={tab.key}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              onClick={() => setDirectoryTab(tab.key as 'members' | 'occupancy' | 'audit_log')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-white rounded-2xl shadow p-4 border-l-4 border-indigo-500 flex items-center gap-2">
          <Home className="h-5 w-5 text-indigo-500" />
          <div>
            <div className="text-xs text-slate-500">Total Units</div>
            <div className="font-semibold text-slate-700 text-sm">{summary.total}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 border-l-4 border-blue-500 flex items-center gap-2">
          <User className="h-5 w-5 text-blue-500" />
          <div>
            <div className="text-xs text-slate-500">Owner-Occupied</div>
            <div className="font-semibold text-slate-700 text-sm">{summary.ownerOccupied}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 border-l-4 border-amber-500 flex items-center gap-2">
          <Users className="h-5 w-5 text-amber-500" />
          <div>
            <div className="text-xs text-slate-500">Tenant-Occupied</div>
            <div className="font-semibold text-slate-700 text-sm">{summary.tenantOccupied}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 border-l-4 border-slate-400 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-slate-400" />
          <div>
            <div className="text-xs text-slate-500">Vacant</div>
            <div className="font-semibold text-slate-700 text-sm">{summary.vacant}</div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <input
          className="w-full lg:w-96 border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
          placeholder={directoryTab === 'members' ? 'Search by flat, name, or owner...' : directoryTab === 'occupancy' ? 'Search by flat, name, or agent...' : 'Search audit logs...'}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          {directoryTab === 'members' && (
            <button
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm"
              onClick={() => handleExportStatutoryForm(filtered, 'I')}
            >
              <Download className="h-4 w-4" /> Export Statutory I-Form
            </button>
          )}
          {directoryTab === 'members' && (
            <button
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm"
              onClick={() => handleExportStatutoryForm(filtered, 'J')}
            >
              <Download className="h-4 w-4" /> Export Statutory J-Form
            </button>
          )}
        </div>
      </div>

      {directoryTab === 'occupancy' && (
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-slate-600 py-1.5">Occupancy Status:</span>
            {[
              { key: 'all', label: 'All Units' },
              { key: 'owner-occupied', label: 'Owner-Occupied' },
              { key: 'tenant-occupied', label: 'Tenant-Occupied' },
              { key: 'vacant', label: 'Vacant' },
            ].map((pill) => {
              const isActive = filterOccupancy === pill.key;
              return (
                <button
                  key={pill.key}
                  className={`rounded-full px-3 py-1.5 text-sm transition ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  onClick={() => setFilterOccupancy(pill.key as 'all' | 'owner-occupied' | 'tenant-occupied' | 'vacant')}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-slate-600 py-1.5">Compliance Status:</span>
            {[
              { key: 'all', label: 'All Compliances' },
              { key: 'compliant', label: 'Compliant' },
              { key: 'red-flags', label: 'Red Flags / Alerts' },
            ].map((pill) => {
              const isActive = filterComplianceStatus === pill.key;
              return (
                <button
                  key={pill.key}
                  className={`rounded-full px-3 py-1.5 text-sm transition ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  onClick={() => setFilterComplianceStatus(pill.key as 'all' | 'compliant' | 'red-flags')}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {directoryTab === 'audit_log' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-gray-100 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-700">Administrative Audit Trail</p>
                <p className="text-xs text-slate-500">Live history of manager transactions and compliance events</p>
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by unit or operator..."
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-sm text-slate-700">
              <thead>
                <tr className="bg-gray-100 text-left text-xs uppercase tracking-[0.12em] text-slate-500">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Operator</th>
                  <th className="px-4 py-3">Target Unit</th>
                  <th className="px-4 py-3">Action Tag</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredAuditLogs.map((entry, index) => (
                  <tr key={`${entry.unit}-${entry.timestamp}-${index}`} className="border-t border-slate-200 hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{entry.timestamp}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.user}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{entry.unit}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${getAuditActionBadgeClass(entry.action)}`}>
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{entry.description}</td>
                  </tr>
                ))}
                {filteredAuditLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">No audit entries found for the current filter.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : directoryTab === 'members' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full border-collapse text-sm text-slate-700">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-500">
                <th className="px-4 py-3">Flat No</th>
                <th className="px-4 py-3">Member Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Owner/Agent</th>
                <th className="px-4 py-3 text-center">Details</th>
              </tr>
            </thead>
            <tbody>
              {[...filtered].sort((a, b) => {
                const [blockA, unitA] = parseFlatNumber(a.flatNo);
                const [blockB, unitB] = parseFlatNumber(b.flatNo);
                if (blockA !== blockB) {
                  return blockA.localeCompare(blockB);
                }
                return unitA - unitB;
              }).map((member) => (
                <tr key={member.flatNo} className="border-t border-slate-200 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    <button
                      onClick={() => openComplianceView(member)}
                      className="text-indigo-600 hover:text-indigo-700 hover:underline font-semibold"
                    >
                      {member.flatNo}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{member.primaryName}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                      member.residentType === 'Owner' ? 'bg-blue-100 text-blue-700' :
                      member.residentType === 'Tenant' ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {member.residentType}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{member.mobile || '-'}</td>
                  <td className="px-4 py-3 text-slate-700 text-xs truncate">{member.email || '-'}</td>
                  <td className="px-4 py-3 text-slate-700 text-xs">
                    {member.residentType === 'Owner' ? member.assetOwnerName ? '(Asset Owner)' : '-' : member.agentName || '-'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => openComplianceView(member)}
                      className="text-indigo-600 hover:text-indigo-700 text-xs font-semibold"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">No member records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : directoryTab === 'occupancy' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full border-collapse text-sm text-slate-700">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-500">
                <th className="px-4 py-3">Flat No</th>
                <th className="px-4 py-3">Owner Name</th>
                <th className="px-4 py-3">Occupancy Status</th>
                <th className="px-4 py-3">Current Resident</th>
                <th className="px-4 py-3">Police Verification</th>
                <th className="px-4 py-3">Compliance</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {[...filtered].sort((a, b) => {
                const [blockA, unitA] = parseFlatNumber(a.flatNo);
                const [blockB, unitB] = parseFlatNumber(b.flatNo);
                if (blockA !== blockB) {
                  return blockA.localeCompare(blockB);
                }
                return unitA - unitB;
              }).map((member) => {
                const ownerName = member.assetOwnerName || member.primaryName;
                const occupancyStatus = member.residentType === 'Owner'
                  ? 'Owner-Occupied'
                  : member.residentType === 'Tenant'
                    ? 'Tenant-Occupied'
                    : 'Vacant';
                const occupancyColor = member.residentType === 'Owner'
                  ? 'bg-blue-100 text-blue-700'
                  : member.residentType === 'Tenant'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-slate-100 text-slate-700';
                const memberIsRedFlag = isRedFlag(member);
                
                return (
                  <tr key={member.flatNo} className={`border-t border-slate-200 hover:bg-slate-50 ${memberIsRedFlag && member.residentType === 'Tenant' ? 'bg-red-50' : ''}`}>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      <button
                        onClick={() => openComplianceView(member)}
                        className="text-indigo-600 hover:text-indigo-700 hover:underline font-semibold"
                      >
                        {member.flatNo}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{ownerName}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${occupancyColor}`}>
                        {occupancyStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {member.residentType === 'Tenant' ? (
                        <div>
                          <div className="font-medium">{member.primaryName}</div>
                          <div className="text-xs text-slate-500">{member.agentName || 'Direct'}</div>
                        </div>
                      ) : member.residentType === 'Owner' ? (
                        <span className="text-slate-500">Self-Residing</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {member.residentType === 'Tenant' ? (
                        member.policeVerificationDate ? (
                          <div>
                            <div className="font-medium">{member.policeVerificationDate}</div>
                            {member.isPvExpired && (
                              <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600 mt-1">Expired</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-red-600 font-semibold">Missing</span>
                        )
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${memberIsRedFlag ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {memberIsRedFlag ? 'Alert' : 'OK'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {member.residentType === 'Tenant' && memberIsRedFlag && (
                        <button
                          className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-200"
                          onClick={() => handleEscalateNotice(member)}
                        >
                          Escalate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">No records found for the current filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {priorityTenants.length > 0 && (
            <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Priority Units - Action Required</p>
                  <p className="text-xs text-slate-500">Red flag alerts across all residents</p>
                </div>
                <span className="rounded-full bg-red-100 px-2 py-1 text-[11px] font-semibold text-red-600">{priorityTenants.length} flagged</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {priorityTenants.map((tenant) => (
                  <div key={tenant.flatNo} className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span className="font-semibold">{tenant.flatNo}</span> • {tenant.primaryName} • PV Missing/Expired
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full border-collapse text-sm text-slate-700">
              <thead>
                <tr className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-500">
                  <th className="px-4 py-3">Flat No</th>
                  <th className="px-4 py-3">Property Owner</th>
                  <th className="px-4 py-3">Tenant Name</th>
                  <th className="px-4 py-3">Police Verification</th>
                  <th className="px-4 py-3">Lease Status</th>
                  <th className="px-4 py-3">Compliance</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {[...filtered].sort((a, b) => {
                  const [blockA, unitA] = parseFlatNumber(a.flatNo);
                  const [blockB, unitB] = parseFlatNumber(b.flatNo);
                  if (blockA !== blockB) {
                    return blockA.localeCompare(blockB);
                  }
                  return unitA - unitB;
                }).map((member) => {
                  const memberIsRedFlag = isRedFlag(member);
                  return (
                    <tr key={member.flatNo} className={`border-t border-slate-200 hover:bg-slate-50 ${memberIsRedFlag ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        <button
                          onClick={() => openComplianceView(member)}
                          className="text-indigo-600 hover:text-indigo-700 hover:underline font-semibold"
                        >
                          {member.flatNo}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-700 text-xs">{member.assetOwnerName || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{member.primaryName}</td>
                      <td className="px-4 py-3">
                        {member.policeVerificationDate ? (
                          <div className="text-xs">
                            <div className="font-medium">{member.policeVerificationDate}</div>
                            {member.isPvExpired && (
                              <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600 mt-1">Expired</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-red-600 font-semibold text-xs">Missing</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {member.agreementEndDate ? (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            {member.agreementEndDate}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${memberIsRedFlag ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {memberIsRedFlag ? 'Alert' : 'OK'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-200"
                          onClick={() => handleEscalateNotice(member)}
                        >
                          Escalate
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">No tenant records found for the current filter.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isEditDrawerOpen && formData && (
        <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-xl z-50 border-l border-slate-200 overflow-y-auto">
          <div className="p-4 border-b border-slate-200 sticky top-0 bg-white flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">Update {editingUnitData?.flatNo}</h2>
            <button
              onClick={closeEditDrawer}
              className="text-slate-500 hover:text-slate-700 text-2xl leading-none"
            >
              ×
            </button>
          </div>

          <div className="p-4 space-y-6">
            {/* Resident Metadata */}
            <div>
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Resident Metadata</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Name</label>
                  <input
                    type="text"
                    value={formData.primaryName || ''}
                    onChange={(e) => setFormData({ ...formData, primaryName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Mobile</label>
                  <input
                    type="text"
                    value={formData.mobile || ''}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
              </div>
            </div>

            {/* Lease & Compliance */}
            {formData.residentType === 'Tenant' && (
              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Lease & Compliance</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Agreement Reg No</label>
                    <input
                      type="text"
                      value={formData.agreementRegNo || ''}
                      onChange={(e) => setFormData({ ...formData, agreementRegNo: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Lease End Date</label>
                    <input
                      type="date"
                      value={formData.agreementEndDate || ''}
                      onChange={(e) => setFormData({ ...formData, agreementEndDate: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Police Verification Date</label>
                    <input
                      type="date"
                      value={formData.policeVerificationDate || ''}
                      onChange={(e) => setFormData({ ...formData, policeVerificationDate: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Document Upload Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-700">Document Upload</h3>
                <span className="text-[11px] font-medium text-slate-500">{formData.residentType === 'Owner' ? 'Owners: Index II / Sale Deed / Share Certificate' : 'Tenants: Rent Agreement / Police Verification'}</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Document Type</label>
                  <select
                    value={uploadDocType}
                    onChange={(e) => setUploadDocType(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    {getAllowedDocumentTypes(formData.residentType).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4" />
                  Upload document(s)
                  <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleDocumentUpload} />
                </label>

                <div className="text-[11px] text-slate-500">
                  Files are stored in this session and can be reviewed before saving the resident record.
                </div>

                {(formData.documents || []).length > 0 ? (
                  <div className="space-y-2">
                    {(formData.documents || []).map((document, index) => (
                      <div key={`${document.fileName}-${index}`} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                        <div>
                          <div className="font-medium text-slate-700">{document.fileName}</div>
                          <div className="text-[11px] text-slate-500">{document.docType} • {formatFileSize(document.size)} • {document.uploadedAt}</div>
                        </div>
                        <button
                          onClick={() => handleRemoveDocument(index)}
                          className="text-xs font-semibold text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                    No documents uploaded yet for this resident.
                  </div>
                )}
              </div>
            </div>

            {/* Document Compliance Checklist */}
            {formData.residentType !== 'Vacant' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-700">Document Compliance</h3>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${calculateCompliancePercentage(formData) === 100 ? 'bg-emerald-100 text-emerald-700' : calculateCompliancePercentage(formData) >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                    {calculateCompliancePercentage(formData)}% Complete
                  </span>
                </div>

                {/* Compliance Progress Bar */}
                <div className="mb-4">
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${calculateCompliancePercentage(formData) === 100 ? 'bg-emerald-500' : calculateCompliancePercentage(formData) >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${calculateCompliancePercentage(formData)}%` }}
                    />
                  </div>
                </div>

                {/* Required Documents Checklist */}
                <div className="space-y-2">
                  {getRequiredDocuments(formData.residentType).map((requiredDoc) => {
                    const isProvided = (formData.documents || []).some(doc => doc.docType === requiredDoc);
                    return (
                      <div key={requiredDoc} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <div className={`flex-shrink-0 w-5 h-5 rounded flex items-center justify-center font-bold text-sm ${isProvided ? 'bg-emerald-500 text-white' : 'bg-red-200 text-red-700'}`}>
                          {isProvided ? '✓' : '✕'}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-slate-700">{requiredDoc}</div>
                          {isProvided && (
                            <div className="text-xs text-slate-500">
                              {(formData.documents || [])
                                .filter(doc => doc.docType === requiredDoc)
                                .map(doc => doc.fileName)
                                .join(', ')}
                            </div>
                          )}
                        </div>
                        {!isProvided && (
                          <span className="text-xs font-semibold text-red-600">Missing</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Vehicle Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-700">Registered Vehicles</h3>
                <button
                  onClick={handleAddVehicle}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  + Add Vehicle
                </button>
              </div>
              <div className="space-y-2">
                {(formData.registeredVehicles || []).map((vehicle, index) => (
                  <div key={index} className="flex gap-2 items-end">
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Plate No"
                        value={vehicle.plateNo || ''}
                        onChange={(e) => {
                          const updated = [...(formData.registeredVehicles || [])];
                          updated[index].plateNo = e.target.value;
                          setFormData({ ...formData, registeredVehicles: updated });
                        }}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    </div>
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Sticker ID"
                        value={vehicle.stickerId || ''}
                        onChange={(e) => {
                          const updated = [...(formData.registeredVehicles || [])];
                          updated[index].stickerId = e.target.value;
                          setFormData({ ...formData, registeredVehicles: updated });
                        }}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    </div>
                    <button
                      onClick={() => handleRemoveVehicle(index)}
                      className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-4 border-t border-slate-200">
              <button
                onClick={handleSaveChanges}
                className="flex-1 rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-semibold hover:bg-indigo-700"
              >
                Save Changes
              </button>
              <button
                onClick={closeEditDrawer}
                className="flex-1 rounded-lg bg-slate-100 text-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {isAssetModalOpen && assetFormData && assetEditingUnit && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-96 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-semibold text-slate-800">Manage Asset • {assetEditingUnit.flatNo}</h2>
              <button
                onClick={closeAssetModal}
                className="text-slate-500 hover:text-slate-700 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Nominee Management Section */}
              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Nominee Management</h3>
                <div className="space-y-2">
                  {assetFormData.nominees.map((nominee, index) => (
                    <div key={index} className="flex gap-2 items-end">
                      <div className="flex-1">
                        <input
                          type="text"
                          placeholder="Nominee Name"
                          value={nominee.name}
                          onChange={(e) => {
                            const updated = [...assetFormData.nominees];
                            updated[index].name = e.target.value;
                            setAssetFormData({ ...assetFormData, nominees: updated });
                          }}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          placeholder="Relationship"
                          value={nominee.relationship}
                          onChange={(e) => {
                            const updated = [...assetFormData.nominees];
                            updated[index].relationship = e.target.value;
                            setAssetFormData({ ...assetFormData, nominees: updated });
                          }}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                      </div>
                      <div className="flex-1">
                        <input
                          type="number"
                          placeholder="Share %"
                          value={nominee.sharePercent}
                          onChange={(e) => {
                            const updated = [...assetFormData.nominees];
                            updated[index].sharePercent = Number(e.target.value);
                            setAssetFormData({ ...assetFormData, nominees: updated });
                          }}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                      </div>
                      <button
                        onClick={() => {
                          const updated = assetFormData.nominees.filter((_, i) => i !== index);
                          setAssetFormData({ ...assetFormData, nominees: updated });
                        }}
                        className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setAssetFormData({ ...assetFormData, nominees: [...assetFormData.nominees, { name: '', relationship: '', sharePercent: 0 }] })}
                  className="mt-3 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  + Add Nominee
                </button>
              </div>

              {/* Ownership Transfer Section */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="checkbox"
                    id="transferCheckbox"
                    checked={assetFormData.initiateTransfer}
                    onChange={(e) => setAssetFormData({ ...assetFormData, initiateTransfer: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <label htmlFor="transferCheckbox" className="text-sm font-semibold text-slate-700">Initiate Ownership Transfer (Flat Sale/Inheritance)</label>
                </div>

                {assetFormData.initiateTransfer && (
                  <div className="space-y-3 bg-emerald-50 p-4 rounded-lg border border-emerald-100">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">New Owner Name</label>
                      <input
                        type="text"
                        value={assetFormData.newOwnerName}
                        onChange={(e) => setAssetFormData({ ...assetFormData, newOwnerName: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Effective Transfer Date</label>
                      <input
                        type="date"
                        value={assetFormData.transferDate}
                        onChange={(e) => setAssetFormData({ ...assetFormData, transferDate: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-4 border-t border-slate-200">
                <button
                  onClick={handleSaveAssetChanges}
                  className="flex-1 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-700"
                >
                  Save Asset Changes
                </button>
                <button
                  onClick={closeAssetModal}
                  className="flex-1 rounded-lg bg-slate-100 text-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isComplianceViewOpen && complianceViewMember && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 sticky top-0 bg-white flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">Flat Details & Compliance</h2>
                <p className="text-sm text-slate-500">Unit {complianceViewMember.flatNo} • {complianceViewMember.primaryName}</p>
              </div>
              <button
                onClick={closeComplianceView}
                className="text-slate-500 hover:text-slate-700 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Resident Overview */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-1">Resident Name</p>
                  <p className="text-sm font-semibold text-slate-800">{complianceViewMember.primaryName}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-1">Resident Type</p>
                  <p className="text-sm font-semibold text-slate-800">{complianceViewMember.residentType}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-1">Mobile</p>
                  <p className="text-sm font-semibold text-slate-800">{complianceViewMember.mobile || '-'}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-1">Email</p>
                  <p className="text-sm font-semibold text-slate-800 truncate">{complianceViewMember.email || '-'}</p>
                </div>
              </div>

              {/* Ownership Details (for Owners) */}
              {complianceViewMember.residentType === 'Owner' && (
                <div className="rounded-lg bg-indigo-50 p-4 border border-indigo-200">
                  <h3 className="text-sm font-semibold text-indigo-900 mb-3">Ownership Details</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs font-medium text-indigo-700">Share Certificate No</p>
                      <p className="font-semibold text-indigo-900">{complianceViewMember.shareCertificateNo || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-indigo-700">Nominee Name</p>
                      <p className="font-semibold text-indigo-900">{complianceViewMember.nomineeName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-indigo-700">Intercom Ext</p>
                      <p className="font-semibold text-indigo-900">{complianceViewMember.intercomExt || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-indigo-700">Ledger Balance</p>
                      <p className={`font-semibold ${(complianceViewMember.ledgerBalance ?? 0) < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        ₹{Math.abs(complianceViewMember.ledgerBalance ?? 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tenant Details (for Tenants) */}
              {complianceViewMember.residentType === 'Tenant' && (
                <div className="rounded-lg bg-amber-50 p-4 border border-amber-200">
                  <h3 className="text-sm font-semibold text-amber-900 mb-3">Lease Information</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs font-medium text-amber-700">Property Owner</p>
                      <p className="font-semibold text-amber-900">{complianceViewMember.assetOwnerName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-amber-700">Agent/Landlord</p>
                      <p className="font-semibold text-amber-900">{complianceViewMember.agentName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-amber-700">Agreement Reg No</p>
                      <p className="font-semibold text-amber-900">{complianceViewMember.agreementRegNo || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-amber-700">Lease End Date</p>
                      <p className="font-semibold text-amber-900">{complianceViewMember.agreementEndDate || '-'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs font-medium text-amber-700">Police Verification</p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="font-semibold text-amber-900">{complianceViewMember.policeVerificationDate || 'Not Provided'}</p>
                        {complianceViewMember.isPvExpired && (
                          <span className="inline-flex rounded-full bg-red-200 text-red-700 px-2 py-0.5 text-[10px] font-semibold">Expired</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Document Compliance */}
              {complianceViewMember.residentType !== 'Vacant' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700">Document Compliance</h3>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${calculateCompliancePercentage(complianceViewMember) === 100 ? 'bg-emerald-100 text-emerald-700' : calculateCompliancePercentage(complianceViewMember) >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                      {calculateCompliancePercentage(complianceViewMember)}% Complete
                    </span>
                  </div>

                  {/* Compliance Progress Bar */}
                  <div className="mb-4">
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${calculateCompliancePercentage(complianceViewMember) === 100 ? 'bg-emerald-500' : calculateCompliancePercentage(complianceViewMember) >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                        style={{ width: `${calculateCompliancePercentage(complianceViewMember)}%` }}
                      />
                    </div>
                  </div>

                  {/* Required Documents Checklist */}
                  <div className="space-y-2 mb-4">
                    {getRequiredDocuments(complianceViewMember.residentType).map((requiredDoc) => {
                      const isProvided = (complianceViewMember.documents || []).some(doc => doc.docType === requiredDoc);
                      return (
                        <div key={requiredDoc} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <div className={`flex-shrink-0 w-5 h-5 rounded flex items-center justify-center font-bold text-sm mt-0.5 ${isProvided ? 'bg-emerald-500 text-white' : 'bg-red-200 text-red-700'}`}>
                            {isProvided ? '✓' : '✕'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-slate-700">{requiredDoc}</div>
                            {isProvided && (
                              <div className="text-xs text-slate-500 mt-1">
                                {(complianceViewMember.documents || [])
                                  .filter(doc => doc.docType === requiredDoc)
                                  .map((doc, idx) => (
                                    <div key={idx} className="line-clamp-1">
                                      📄 {doc.fileName} • {formatFileSize(doc.size)}
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                          {!isProvided && (
                            <span className="text-xs font-semibold text-red-600 whitespace-nowrap">Missing</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Registered Vehicles (for Owners) */}
              {complianceViewMember.residentType === 'Owner' && (complianceViewMember.registeredVehicles || []).length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-2">Registered Vehicles</h3>
                  <div className="space-y-2">
                    {(complianceViewMember.registeredVehicles || []).map((vehicle, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">
                        <div>
                          <p className="font-medium text-slate-800">{vehicle.plateNo}</p>
                          <p className="text-xs text-slate-500">Sticker: {vehicle.stickerId}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-4 border-t border-slate-200">
                <button
                  onClick={() => {
                    closeComplianceView();
                    openEditDrawer(complianceViewMember);
                  }}
                  className="flex-1 rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-semibold hover:bg-indigo-700 transition"
                >
                  Edit Details
                </button>
                <button
                  onClick={closeComplianceView}
                  className="flex-1 rounded-lg bg-slate-100 text-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-200 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberDirectory;

