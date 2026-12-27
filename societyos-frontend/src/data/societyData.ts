// src/data/societyData.ts
interface RoadmapItem {
  id: string;
  category: 'Statutory' | 'Maintenance' | 'Fiscal';
  name: string;
  dueDate: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed';
  icon: 'Shield' | 'Wrench' | 'FileText';
}

interface MemberRecord {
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
}

const buildFlatRoster = (): MemberRecord[] => {
  const ownerNames = [
    'R. Gupta', 'M. Singh', 'S. Patel', 'A. Sharma', 'P. Kapoor', 'V. Rao', 'K. Das', 'N. Iyer',
    'T. Malhotra', 'S. Joshi', 'D. Bhatt', 'H. Verma', 'C. Menon', 'R. Nair', 'A. Bhatia', 'L. Shah', 'F. Khan', 'J. Thomas'
  ];
  const tenantNames = [
    'A. Kumar', 'P. Jain', 'L. Rao', 'M. Desai', 'K. Sen', 'B. Chawla', 'Y. Sethi', 'N. Agarwal', 'T. Bansal',
    'R. Shah', 'V. Mishra', 'S. Goyal', 'D. Khatri', 'H. Mehra', 'C. Prasad', 'A. Kulkarni', 'P. Reddy', 'M. Banerjee',
    'K. Arora', 'R. Vyas', 'S. Tiwari', 'N. Sinha', 'B. Dutta', 'A. Roy', 'P. Nanda', 'V. Choudhary', 'O. Khanna'
  ];

  return Array.from({ length: 64 }, (_, index) => {
    const flatNo = `A-${String(index + 1).padStart(2, '0')}`;
    const isOwner = index < 18;
    const primaryName = isOwner ? ownerNames[index] : tenantNames[index % tenantNames.length];
      const assetOwnerName = ownerNames[index % ownerNames.length];
      const agreementEndDate = isOwner ? null : '2026-12-31';
      const agentName = isOwner ? null : 'Apex Realty';
      const policeVerified = isOwner ? true : index % 2 === 0;
      const shareCertificateNo = isOwner ? `SH-${1024 + index}` : undefined;
      const nominees = isOwner && index % 4 !== 0 ? [`Nominee ${index + 1}`] : [];
      const isNomineeRegistered = isOwner ? nominees.length > 0 : undefined;
      const nomineeName = nominees.length > 0 ? nominees[0] : undefined;
      const agreementRegNo = isOwner ? undefined : `PCMC-LL-${8832 + index}`;
      const policeVerificationDate = isOwner ? undefined : index % 3 === 0 ? '2025-02-15' : '2026-05-20';
      const isPvExpired = isOwner ? undefined : index % 3 === 0;
      const registeredVehicles = [
        { plateNo: `MH${String(12 + index).padStart(2, '0')}AB${String(1000 + index).slice(-4)}`, stickerId: `ST-${100 + index}` },
        ...(index % 2 === 0 ? [{ plateNo: `MH${String(14 + index).padStart(2, '0')}CD${String(2000 + index).slice(-4)}`, stickerId: `ST-${200 + index}` }] : []),
      ];
      const flatArea = 600 + ((index % 6) * 120);
      const ledgerBalance = ((index % 5 === 0 ? -1 : 1) * ((index * 450) % 22000 + 1800));

    return {
      flatNo,
      primaryName,
      assetOwnerName,
      flatArea,
      ledgerBalance,
      residentType: isOwner ? 'Owner' : 'Tenant',
      policeVerified,
      agreementEndDate,
      agentName,
      mobile: isOwner ? `9876${String(100000 + index + 1).slice(-5)}` : `900${String(100000 + index + 1).slice(-5)}`,
      email: `${primaryName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      intercomExt: String(100 + index + 1),
      emergencyContact: isOwner ? `9112${String(100000 + index + 1).slice(-5)}` : `9988${String(100000 + index + 1).slice(-5)}`,
      shareCertificateNo,
      nominees,
      isPvExpired,
      registeredVehicles,
    };
  });
};

export const SOCIETY_DATA = {
  'RoyalOak A1': {
    members: buildFlatRoster(),
    totalDues: 120000,
    occupancy: 85,
    requests: 12,
    compliance: 'Filed',
    defaulters: [
      { name: 'Flat 101 - R. Gupta', debt: 15000 },
      { name: 'Flat 203 - S. Patel', debt: 22000 },
      { name: 'Flat 305 - M. Singh', debt: 8000 },
    ],
    complianceChecklist: [
      { id: 'agm', status: 'completed', lastCompleted: '2025-09-25' },
      { id: 'gbm', status: 'pending', lastCompleted: null },
      { id: 'statutory_audit', status: 'pending', lastCompleted: '2025-09-20' },
      { id: 'financial_audit', status: 'pending', lastCompleted: '2025-09-20' },
      { id: 'tax_filings', status: 'pending', lastCompleted: '2026-03-15' },
      { id: 'building_maintenance', status: 'completed', lastCompleted: '2026-04-15' },
      { id: 'insurance_renewal', status: 'pending', lastCompleted: '2025-06-10' },
      { id: 'bank_reconciliation', status: 'completed', lastCompleted: '2026-04-05' },
    ],
    roadmap: [
      { id: 'stat-a1-1', category: 'Statutory', name: 'Financial Audit Preparation', dueDate: '2026-05-15', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a1-2', category: 'Statutory', name: 'Auditor Appointment Letter', dueDate: '2026-06-01', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a1-3', category: 'Statutory', name: 'Drafting Annual Report', dueDate: '2026-07-20', assignedTo: 'Secretary', priority: 'High', status: 'In Progress', icon: 'Shield' },
      { id: 'stat-a1-4', category: 'Statutory', name: 'AGM 14-Day Notice Dispatch', dueDate: '2026-08-14', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a1-5', category: 'Statutory', name: 'Filing Online Returns (O-Form)', dueDate: '2026-09-30', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'maint-a1-1', category: 'Maintenance', name: 'Lift AMC - Monthly Service', dueDate: '2026-05-01', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Wrench' },
      { id: 'maint-a1-2', category: 'Maintenance', name: 'Water Tank Cleaning (Pre-Monsoon)', dueDate: '2026-05-25', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-a1-3', category: 'Maintenance', name: 'Fire Safety Equipment Audit', dueDate: '2026-06-10', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-a1-4', category: 'Maintenance', name: 'Generator/DG Set Load Test', dueDate: '2026-06-15', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-a1-5', category: 'Maintenance', name: 'Monsoon Waterproofing Check', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Low', status: 'Pending', icon: 'Wrench' },
      { id: 'fiscal-a1-1', category: 'Fiscal', name: 'Monthly TDS Deposit', dueDate: '2026-05-07', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a1-2', category: 'Fiscal', name: 'Staff Salaries & PF', dueDate: '2026-05-01', assignedTo: 'Secretary', priority: 'High', status: 'Completed', icon: 'FileText' },
      { id: 'fiscal-a1-3', category: 'Fiscal', name: 'GST R1 & 3B Filing', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a1-4', category: 'Fiscal', name: 'Property Tax Payment (1st Installment)', dueDate: '2026-05-31', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a1-5', category: 'Fiscal', name: 'Sinking Fund Interest Entry', dueDate: '2026-04-30', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'FileText' },
    ] as RoadmapItem[],
    vault: {
      Foundational: [
        { name: 'Occupation Certificate (OC)', status: 'Green', lastUpdated: '2025-03-15' },
        { name: 'Registration Certificate', status: 'Green', lastUpdated: '2024-11-20' },
        { name: 'Approved Plans', status: 'Green', lastUpdated: '2024-08-10' },
      ],
      Ownership: [
        { name: 'Conveyance Deed', status: 'Red', lastUpdated: null },
        { name: 'Land 7/12 Extract', status: 'Red', lastUpdated: null },
        { name: 'Index-II', status: 'Red', lastUpdated: null },
      ],
      'Statutory Registers': [
        { name: 'I & J Forms', status: 'Green', lastUpdated: '2026-01-15' },
      ],
      Financial: [
        { name: 'Bank Statements', status: 'Green', lastUpdated: '2026-04-01' },
        { name: 'Audit Reports', status: 'Green', lastUpdated: '2025-12-31' },
      ],
    },
  },
  'RoyalOak A2': {
    members: [
      {
        flatNo: 'A2-201', primaryName: 'A. Kumar', assetOwnerName: 'C. Kohli', flatArea: 1250, ledgerBalance: 8200, residentType: 'Owner', policeVerified: true, agreementEndDate: null, agentName: null, mobile: '9876501234', email: 'akumar@example.com', intercomExt: '201', emergencyContact: '9001234567', shareCertificateNo: 'SH-2101', nominees: ['R. Kumar'], isNomineeRegistered: true, nomineeName: 'R. Kumar'
      },
      {
        flatNo: 'A2-202', primaryName: 'P. Jain', assetOwnerName: 'M. Banerjee', flatArea: 1320, ledgerBalance: -4600, residentType: 'Tenant', policeVerified: false, agreementEndDate: '2026-02-28', agentName: 'Urban Realty', mobile: '9123409876', email: 'pjain@example.com', intercomExt: '202', emergencyContact: '9112345678', shareCertificateNo: 'SH-2110', nominees: ['S. Khan'], isNomineeRegistered: true, nomineeName: 'S. Khan', agreementRegNo: 'PCMC-LL-8832', policeVerificationDate: '2025-11-01', isPvExpired: false, registeredVehicles: [{ plateNo: 'MH14AB2345', stickerId: 'ST-301' }]
      },
      {
        flatNo: 'A2-203', primaryName: 'Vacant', assetOwnerName: 'S. Ghosh', flatArea: 1180, ledgerBalance: 2400, residentType: 'Vacant', policeVerified: false, agreementEndDate: null, agentName: null, mobile: '', email: '', intercomExt: '', emergencyContact: '', shareCertificateNo: 'SH-2120', nominees: [], isNomineeRegistered: false
      },
      {
        flatNo: 'A2-204', primaryName: 'L. Rao', assetOwnerName: 'D. Reddy', flatArea: 980, ledgerBalance: 7200, residentType: 'Tenant', policeVerified: true, agreementEndDate: '2026-01-15', agentName: 'Apex Realty', mobile: '9001122000', email: 'lrao@example.com', intercomExt: '204', emergencyContact: '9009988776', shareCertificateNo: 'SH-2135', nominees: ['N. Reddy'], isNomineeRegistered: true, nomineeName: 'N. Reddy', agreementRegNo: 'PCMC-LL-8840', policeVerificationDate: '2025-08-15', isPvExpired: true, registeredVehicles: [{ plateNo: 'MH15CD4400', stickerId: 'ST-302' }]
      },
      {
        flatNo: 'A2-205', primaryName: 'N. Mehta', assetOwnerName: 'N. Mehta', flatArea: 1430, ledgerBalance: 15000, residentType: 'Owner', policeVerified: true, agreementEndDate: null, agentName: null, mobile: '9988700000', email: 'nmehta@example.com', intercomExt: '205', emergencyContact: '9988776655', shareCertificateNo: 'SH-2143', nominees: ['R. Mehta'], isNomineeRegistered: true, nomineeName: 'R. Mehta'
      },
    ],
    totalDues: 180000,
    occupancy: 92,
    requests: 8,
    compliance: 'Pending',
    defaulters: [
      { name: 'Flat 102 - A. Kumar', debt: 25000 },
      { name: 'Flat 204 - P. Jain', debt: 18000 },
      { name: 'Flat 306 - L. Rao', debt: 12000 },
      { name: 'Flat 408 - N. Mehta', debt: 9000 },
    ],
    complianceChecklist: [
      { id: 'agm', status: 'pending', lastCompleted: '2024-09-30' },
      { id: 'gbm', status: 'completed', lastCompleted: '2026-04-10' },
      { id: 'statutory_audit', status: 'pending', lastCompleted: null },
      { id: 'financial_audit', status: 'pending', lastCompleted: null },
      { id: 'tax_filings', status: 'pending', lastCompleted: '2025-03-20' },
      { id: 'building_maintenance', status: 'pending', lastCompleted: '2026-03-15' },
      { id: 'insurance_renewal', status: 'completed', lastCompleted: '2026-04-01' },
      { id: 'bank_reconciliation', status: 'pending', lastCompleted: '2026-03-05' },
    ],
    roadmap: [
      { id: 'stat-a2-1', category: 'Statutory', name: 'Financial Audit Preparation', dueDate: '2026-05-15', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a2-2', category: 'Statutory', name: 'Auditor Appointment Letter', dueDate: '2026-06-01', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Shield' },
      { id: 'stat-a2-3', category: 'Statutory', name: 'Drafting Annual Report', dueDate: '2026-07-20', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a2-4', category: 'Statutory', name: 'AGM 14-Day Notice Dispatch', dueDate: '2026-08-14', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a2-5', category: 'Statutory', name: 'Filing Online Returns (O-Form)', dueDate: '2026-09-30', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'maint-a2-1', category: 'Maintenance', name: 'Lift AMC - Monthly Service', dueDate: '2026-04-15', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-a2-2', category: 'Maintenance', name: 'Water Tank Cleaning (Pre-Monsoon)', dueDate: '2026-05-25', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-a2-3', category: 'Maintenance', name: 'Fire Safety Equipment Audit', dueDate: '2026-06-10', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-a2-4', category: 'Maintenance', name: 'Generator/DG Set Load Test', dueDate: '2026-06-15', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Wrench' },
      { id: 'maint-a2-5', category: 'Maintenance', name: 'Monsoon Waterproofing Check', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Low', status: 'Pending', icon: 'Wrench' },
      { id: 'fiscal-a2-1', category: 'Fiscal', name: 'Monthly TDS Deposit', dueDate: '2026-04-07', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a2-2', category: 'Fiscal', name: 'Staff Salaries & PF', dueDate: '2026-05-01', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a2-3', category: 'Fiscal', name: 'GST R1 & 3B Filing', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a2-4', category: 'Fiscal', name: 'Property Tax Payment (1st Installment)', dueDate: '2026-05-31', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a2-5', category: 'Fiscal', name: 'Sinking Fund Interest Entry', dueDate: '2026-04-15', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
    ] as RoadmapItem[],
    vault: {
      Foundational: [
        { name: 'Occupation Certificate (OC)', status: 'Red', lastUpdated: null },
        { name: 'Registration Certificate', status: 'Green', lastUpdated: '2024-11-20' },
        { name: 'Approved Plans', status: 'Green', lastUpdated: '2024-08-10' },
      ],
      Ownership: [
        { name: 'Conveyance Deed', status: 'Green', lastUpdated: '2025-06-20' },
        { name: 'Land 7/12 Extract', status: 'Red', lastUpdated: null },
        { name: 'Index-II', status: 'Red', lastUpdated: null },
      ],
      'Statutory Registers': [
        { name: 'I & J Forms', status: 'Yellow', lastUpdated: '2025-08-15' },
      ],
      Financial: [
        { name: 'Bank Statements', status: 'Green', lastUpdated: '2026-04-01' },
        { name: 'Audit Reports', status: 'Red', lastUpdated: null },
      ],
    },
  },
  'RoyalOak A3': {
    members: [
      {
        flatNo: 'A3-301', primaryName: 'V. Sharma', assetOwnerName: 'V. Sharma', flatArea: 1300, ledgerBalance: 9400, residentType: 'Owner', policeVerified: true, agreementEndDate: null, agentName: null, mobile: '9876512345', email: 'vsharma@example.com', intercomExt: '301', emergencyContact: '9001234567', shareCertificateNo: 'SH-3101', nominees: ['R. Sharma'], isNomineeRegistered: true, nomineeName: 'R. Sharma'
      },
      {
        flatNo: 'A3-302', primaryName: 'K. Desai', assetOwnerName: 'S. Mehta', flatArea: 1180, ledgerBalance: -9100, residentType: 'Tenant', policeVerified: false, agreementEndDate: '2026-04-30', agentName: 'City Homes', mobile: '9123498765', email: 'kdesai@example.com', intercomExt: '302', emergencyContact: '9112345678', shareCertificateNo: 'SH-3110', nominees: ['P. Mehta'], isNomineeRegistered: true, nomineeName: 'P. Mehta', agreementRegNo: 'PCMC-LL-8890', policeVerificationDate: '2025-09-01', isPvExpired: true, registeredVehicles: [{ plateNo: 'MH16EF5567', stickerId: 'ST-401' }]
      },
      {
        flatNo: 'A3-303', primaryName: 'Vacant', assetOwnerName: 'A. Kapoor', flatArea: 1040, ledgerBalance: 3600, residentType: 'Vacant', policeVerified: false, agreementEndDate: null, agentName: null, mobile: '', email: '', intercomExt: '', emergencyContact: '', shareCertificateNo: 'SH-3120', nominees: [], isNomineeRegistered: false
      },
      {
        flatNo: 'A3-304', primaryName: 'M. Shah', assetOwnerName: 'M. Shah', flatArea: 1490, ledgerBalance: 11200, residentType: 'Owner', policeVerified: true, agreementEndDate: null, agentName: null, mobile: '9001122334', email: 'mshah@example.com', intercomExt: '304', emergencyContact: '9112233445', shareCertificateNo: 'SH-3134', nominees: ['S. Shah'], isNomineeRegistered: true, nomineeName: 'S. Shah'
      },
      {
        flatNo: 'A3-305', primaryName: 'K. Desai', assetOwnerName: 'R. Chopra', flatArea: 1090, ledgerBalance: 2200, residentType: 'Tenant', policeVerified: true, agreementEndDate: '2025-11-30', agentName: 'Urban Realty', mobile: '9988776655', email: 'kdesai2@example.com', intercomExt: '305', emergencyContact: '9009988776', shareCertificateNo: 'SH-3140', nominees: ['N. Chopra'], isNomineeRegistered: true, nomineeName: 'N. Chopra', agreementRegNo: 'PCMC-LL-8898', policeVerificationDate: '2026-03-15', isPvExpired: false, registeredVehicles: [{ plateNo: 'MH17GH7788', stickerId: 'ST-402' }]
      },
    ],
    totalDues: 60000,
    occupancy: 98,
    requests: 3,
    compliance: 'Filed',
    defaulters: [
      { name: 'Flat 103 - V. Sharma', debt: 5000 },
      { name: 'Flat 205 - K. Desai', debt: 3000 },
    ],
    complianceChecklist: [
      { id: 'agm', status: 'completed', lastCompleted: '2025-09-28' },
      { id: 'gbm', status: 'completed', lastCompleted: '2026-01-15' },
      { id: 'statutory_audit', status: 'completed', lastCompleted: '2025-09-25' },
      { id: 'financial_audit', status: 'completed', lastCompleted: '2025-09-25' },
      { id: 'tax_filings', status: 'completed', lastCompleted: '2026-03-25' },
      { id: 'building_maintenance', status: 'completed', lastCompleted: '2026-04-10' },
      { id: 'insurance_renewal', status: 'completed', lastCompleted: '2026-04-05' },
      { id: 'bank_reconciliation', status: 'completed', lastCompleted: '2026-04-05' },
    ],
    roadmap: [
      { id: 'stat-a3-1', category: 'Statutory', name: 'Financial Audit Preparation', dueDate: '2026-05-15', assignedTo: 'Secretary', priority: 'High', status: 'Completed', icon: 'Shield' },
      { id: 'stat-a3-2', category: 'Statutory', name: 'Auditor Appointment Letter', dueDate: '2026-06-01', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Shield' },
      { id: 'stat-a3-3', category: 'Statutory', name: 'Drafting Annual Report', dueDate: '2026-07-20', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a3-4', category: 'Statutory', name: 'AGM 14-Day Notice Dispatch', dueDate: '2026-08-14', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-a3-5', category: 'Statutory', name: 'Filing Online Returns (O-Form)', dueDate: '2026-09-30', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'fiscal-a3-1', category: 'Fiscal', name: 'Monthly TDS Deposit', dueDate: '2026-05-07', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a3-2', category: 'Fiscal', name: 'Staff Salaries & PF', dueDate: '2026-05-01', assignedTo: 'Secretary', priority: 'High', status: 'Completed', icon: 'FileText' },
      { id: 'fiscal-a3-3', category: 'Fiscal', name: 'GST R1 & 3B Filing', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a3-4', category: 'Fiscal', name: 'Property Tax Payment (1st Installment)', dueDate: '2026-05-31', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-a3-5', category: 'Fiscal', name: 'Sinking Fund Interest Entry', dueDate: '2026-04-30', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'FileText' },
    ] as RoadmapItem[],
    vault: {
      Foundational: [
        { name: 'Occupation Certificate (OC)', status: 'Green', lastUpdated: '2025-03-15' },
        { name: 'Registration Certificate', status: 'Green', lastUpdated: '2024-11-20' },
        { name: 'Approved Plans', status: 'Green', lastUpdated: '2024-08-10' },
      ],
      Ownership: [
        { name: 'Conveyance Deed', status: 'Green', lastUpdated: '2025-09-10' },
        { name: 'Land 7/12 Extract', status: 'Green', lastUpdated: '2025-07-05' },
        { name: 'Index-II', status: 'Green', lastUpdated: '2025-08-20' },
      ],
      'Statutory Registers': [
        { name: 'I & J Forms', status: 'Green', lastUpdated: '2026-02-10' },
      ],
      Financial: [
        { name: 'Bank Statements', status: 'Green', lastUpdated: '2026-04-01' },
        { name: 'Audit Reports', status: 'Green', lastUpdated: '2025-12-31' },
      ],
    },
  },
  'RoyalOak B1B2': {
    members: [
      {
        flatNo: 'B1-401', primaryName: 'B. Joshi', residentType: 'Owner', policeVerified: true, agreementEndDate: null, agentName: null, mobile: '9876523456', email: 'bjoshi@example.com', intercomExt: '401', emergencyContact: '9001234567'
      },
      {
        flatNo: 'B1-402', primaryName: 'C. Agarwal', residentType: 'Tenant', policeVerified: false, agreementEndDate: '2026-05-31', agentName: 'Apex Realty', mobile: '9123412345', email: 'cagarwal@example.com', intercomExt: '402', emergencyContact: '9112345678'
      },
      {
        flatNo: 'B1-403', primaryName: 'Vacant', residentType: 'Vacant', policeVerified: false, agreementEndDate: null, agentName: null, mobile: '', email: '', intercomExt: '', emergencyContact: ''
      },
      {
        flatNo: 'B1-404', primaryName: 'D. Verma', residentType: 'Tenant', policeVerified: true, agreementEndDate: '2026-06-30', agentName: 'City Homes', mobile: '9001122334', email: 'dverma@example.com', intercomExt: '404', emergencyContact: '9112233445'
      },
      {
        flatNo: 'B1-405', primaryName: 'E. Iyer', residentType: 'Owner', policeVerified: true, agreementEndDate: null, agentName: null, mobile: '9988776655', email: 'eiyer@example.com', intercomExt: '405', emergencyContact: '9009988776'
      },
    ],
    totalDues: 350000,
    occupancy: 70,
    requests: 30,
    compliance: 'Overdue',
    defaulters: [
      { name: 'Flat 201 - B. Joshi', debt: 45000 },
      { name: 'Flat 302 - C. Agarwal', debt: 38000 },
      { name: 'Flat 403 - D. Verma', debt: 52000 },
      { name: 'Flat 504 - E. Iyer', debt: 29000 },
      { name: 'Flat 605 - F. Nair', debt: 41000 },
    ],
    complianceChecklist: [
      { id: 'agm', status: 'overdue', lastCompleted: '2024-08-15' },
      { id: 'gbm', status: 'pending', lastCompleted: null },
      { id: 'statutory_audit', status: 'overdue', lastCompleted: '2024-06-10' },
      { id: 'financial_audit', status: 'overdue', lastCompleted: '2024-06-10' },
      { id: 'tax_filings', status: 'pending', lastCompleted: null },
      { id: 'building_maintenance', status: 'overdue', lastCompleted: '2026-02-15' },
      { id: 'insurance_renewal', status: 'pending', lastCompleted: '2025-03-01' },
      { id: 'bank_reconciliation', status: 'overdue', lastCompleted: '2026-02-05' },
    ],
    roadmap: [
      { id: 'stat-b1-1', category: 'Statutory', name: 'Financial Audit Preparation', dueDate: '2026-04-10', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'stat-b1-2', category: 'Statutory', name: 'Auditor Appointment Letter', dueDate: '2026-05-01', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-b1-3', category: 'Statutory', name: 'Drafting Annual Report', dueDate: '2026-06-20', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'stat-b1-4', category: 'Statutory', name: 'AGM 14-Day Notice Dispatch', dueDate: '2026-07-14', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-b1-5', category: 'Statutory', name: 'Filing Online Returns (O-Form)', dueDate: '2026-08-30', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'maint-b1-1', category: 'Maintenance', name: 'Lift AMC - Monthly Service', dueDate: '2026-04-01', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-b1-2', category: 'Maintenance', name: 'Water Tank Cleaning (Pre-Monsoon)', dueDate: '2026-04-25', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-b1-3', category: 'Maintenance', name: 'Fire Safety Equipment Audit', dueDate: '2026-05-10', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-b1-4', category: 'Maintenance', name: 'Generator/DG Set Load Test', dueDate: '2026-05-15', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-b1-5', category: 'Maintenance', name: 'Monsoon Waterproofing Check', dueDate: '2026-04-20', assignedTo: 'Manager', priority: 'Low', status: 'Pending', icon: 'Wrench' },
      { id: 'fiscal-b1-1', category: 'Fiscal', name: 'Monthly TDS Deposit', dueDate: '2026-04-07', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-b1-2', category: 'Fiscal', name: 'Staff Salaries & PF', dueDate: '2026-04-01', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-b1-3', category: 'Fiscal', name: 'GST R1 & 3B Filing', dueDate: '2026-04-20', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-b1-4', category: 'Fiscal', name: 'Property Tax Payment (1st Installment)', dueDate: '2026-04-30', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-b1-5', category: 'Fiscal', name: 'Sinking Fund Interest Entry', dueDate: '2026-03-30', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
    ] as RoadmapItem[],
    vault: {
      Foundational: [
        { name: 'Occupation Certificate (OC)', status: 'Red', lastUpdated: null },
        { name: 'Registration Certificate', status: 'Red', lastUpdated: null },
        { name: 'Approved Plans', status: 'Red', lastUpdated: null },
      ],
      Ownership: [
        { name: 'Conveyance Deed', status: 'Red', lastUpdated: null },
        { name: 'Land 7/12 Extract', status: 'Red', lastUpdated: null },
        { name: 'Index-II', status: 'Red', lastUpdated: null },
      ],
      'Statutory Registers': [
        { name: 'I & J Forms', status: 'Yellow', lastUpdated: '2025-08-15' },
      ],
      Financial: [
        { name: 'Bank Statements', status: 'Red', lastUpdated: null },
        { name: 'Audit Reports', status: 'Red', lastUpdated: null },
      ],
    },
  },
  'RoyalOak C1C2': {
    complianceChecklist: [
      { id: 'agm', status: 'pending', lastCompleted: '2025-09-20' },
      { id: 'gbm', status: 'completed', lastCompleted: '2026-04-08' },
      { id: 'statutory_audit', status: 'pending', lastCompleted: '2025-08-30' },
      { id: 'financial_audit', status: 'pending', lastCompleted: '2025-08-30' },
      { id: 'tax_filings', status: 'pending', lastCompleted: '2026-02-01' },
      { id: 'building_maintenance', status: 'completed', lastCompleted: '2026-04-12' },
      { id: 'insurance_renewal', status: 'pending', lastCompleted: '2025-05-20' },
      { id: 'bank_reconciliation', status: 'completed', lastCompleted: '2026-04-05' },
    ],
    totalDues: 250000,
    occupancy: 88,
    requests: 18,
    compliance: 'Pending',
    defaulters: [
      { name: 'Flat 301 - G. Reddy', debt: 32000 },
      { name: 'Flat 402 - H. Bose', debt: 27000 },
      { name: 'Flat 503 - I. Chatterjee', debt: 19000 },
      { name: 'Flat 604 - J. Mukherjee', debt: 15000 },
    ],
    roadmap: [
      { id: 'stat-c1-1', category: 'Statutory', name: 'Financial Audit Preparation', dueDate: '2026-05-15', assignedTo: 'Secretary', priority: 'High', status: 'Completed', icon: 'Shield' },
      { id: 'stat-c1-2', category: 'Statutory', name: 'Auditor Appointment Letter', dueDate: '2026-06-01', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Shield' },
      { id: 'stat-c1-3', category: 'Statutory', name: 'Drafting Annual Report', dueDate: '2026-07-20', assignedTo: 'Secretary', priority: 'High', status: 'In Progress', icon: 'Shield' },
      { id: 'stat-c1-4', category: 'Statutory', name: 'AGM 14-Day Notice Dispatch', dueDate: '2026-08-14', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'Shield' },
      { id: 'stat-c1-5', category: 'Statutory', name: 'Filing Online Returns (O-Form)', dueDate: '2026-09-30', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Shield' },
      { id: 'maint-c1-1', category: 'Maintenance', name: 'Lift AMC - Monthly Service', dueDate: '2026-05-01', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Wrench' },
      { id: 'maint-c1-2', category: 'Maintenance', name: 'Water Tank Cleaning (Pre-Monsoon)', dueDate: '2026-05-25', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-c1-3', category: 'Maintenance', name: 'Fire Safety Equipment Audit', dueDate: '2026-06-10', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'Wrench' },
      { id: 'maint-c1-4', category: 'Maintenance', name: 'Generator/DG Set Load Test', dueDate: '2026-06-15', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'Wrench' },
      { id: 'maint-c1-5', category: 'Maintenance', name: 'Monsoon Waterproofing Check', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Low', status: 'Pending', icon: 'Wrench' },
      { id: 'fiscal-c1-1', category: 'Fiscal', name: 'Monthly TDS Deposit', dueDate: '2026-05-07', assignedTo: 'Manager', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-c1-2', category: 'Fiscal', name: 'Staff Salaries & PF', dueDate: '2026-05-01', assignedTo: 'Secretary', priority: 'High', status: 'Completed', icon: 'FileText' },
      { id: 'fiscal-c1-3', category: 'Fiscal', name: 'GST R1 & 3B Filing', dueDate: '2026-05-20', assignedTo: 'Manager', priority: 'Medium', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-c1-4', category: 'Fiscal', name: 'Property Tax Payment (1st Installment)', dueDate: '2026-05-31', assignedTo: 'Secretary', priority: 'High', status: 'Pending', icon: 'FileText' },
      { id: 'fiscal-c1-5', category: 'Fiscal', name: 'Sinking Fund Interest Entry', dueDate: '2026-04-30', assignedTo: 'Manager', priority: 'Medium', status: 'Completed', icon: 'FileText' },
    ] as RoadmapItem[],
  },
};