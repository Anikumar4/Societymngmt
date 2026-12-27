// src/services/api.ts
import { SOCIETY_DATA } from '../data/societyData';

type TenantName = keyof typeof SOCIETY_DATA;

export interface Tenant {
  id: number;
  name: TenantName;
  debt: number;
}

export const fetchBankStatements = async () => {
  return [
    { id: 1, date: '2026-04-01', amount: 5000, description: 'Maintenance Flat 101' },
    { id: 2, date: '2026-04-02', amount: 5000, description: 'Maintenance Flat 202' }
  ];
};

export const fetchMaintenanceBills = async () => {
  return [
    { id: 101, unit: '101', amount: 5000, status: 'unpaid' },
    { id: 202, unit: '202', amount: 5000, status: 'unpaid' }
  ];
};

export const fetchAlerts = async () => {
  return [
    { id: 1, message: 'New audit report pending signature', type: 'urgent' },
    { id: 2, message: 'Water tank level low', type: 'warning' }
  ];
};

export const fetchTenants = async (): Promise<Tenant[]> => {
  return [
    { id: 1, name: 'RoyalOak A1', debt: 1200 },
    { id: 2, name: 'RoyalOak A2', debt: 895 },
    { id: 3, name: 'RoyalOak A3', debt: 430 },
    { id: 4, name: 'RoyalOak B1B2', debt: 1520 },
    { id: 5, name: 'RoyalOak C1C2', debt: 320 },
  ];
};

export const fetchComplianceChecklist = async (societyName: string) => {
  // Mock API response for compliance checklist
  // In production, this would call a real backend endpoint
  const complianceData: Record<string, any[]> = {
    'RoyalOak A1': [
      { id: 'agm', status: 'completed', lastCompleted: '2025-09-25' },
      { id: 'gbm', status: 'pending', lastCompleted: null },
      { id: 'statutory_audit', status: 'pending', lastCompleted: '2025-09-20' },
      { id: 'financial_audit', status: 'pending', lastCompleted: '2025-09-20' },
      { id: 'tax_filings', status: 'pending', lastCompleted: '2026-03-15' },
      { id: 'building_maintenance', status: 'completed', lastCompleted: '2026-04-15' },
      { id: 'insurance_renewal', status: 'pending', lastCompleted: '2025-06-10' },
      { id: 'bank_reconciliation', status: 'completed', lastCompleted: '2026-04-05' },
    ],
    'RoyalOak A2': [
      { id: 'agm', status: 'pending', lastCompleted: '2024-09-30' },
      { id: 'gbm', status: 'completed', lastCompleted: '2026-04-10' },
      { id: 'statutory_audit', status: 'pending', lastCompleted: null },
      { id: 'financial_audit', status: 'pending', lastCompleted: null },
      { id: 'tax_filings', status: 'pending', lastCompleted: '2025-03-20' },
      { id: 'building_maintenance', status: 'pending', lastCompleted: '2026-03-15' },
      { id: 'insurance_renewal', status: 'completed', lastCompleted: '2026-04-01' },
      { id: 'bank_reconciliation', status: 'pending', lastCompleted: '2026-03-05' },
    ],
    'RoyalOak A3': [
      { id: 'agm', status: 'completed', lastCompleted: '2025-09-28' },
      { id: 'gbm', status: 'completed', lastCompleted: '2026-01-15' },
      { id: 'statutory_audit', status: 'completed', lastCompleted: '2025-09-25' },
      { id: 'financial_audit', status: 'completed', lastCompleted: '2025-09-25' },
      { id: 'tax_filings', status: 'completed', lastCompleted: '2026-03-25' },
      { id: 'building_maintenance', status: 'completed', lastCompleted: '2026-04-10' },
      { id: 'insurance_renewal', status: 'completed', lastCompleted: '2026-04-05' },
      { id: 'bank_reconciliation', status: 'completed', lastCompleted: '2026-04-05' },
    ],
    'RoyalOak B1B2': [
      { id: 'agm', status: 'overdue', lastCompleted: '2024-08-15' },
      { id: 'gbm', status: 'pending', lastCompleted: null },
      { id: 'statutory_audit', status: 'overdue', lastCompleted: '2024-06-10' },
      { id: 'financial_audit', status: 'overdue', lastCompleted: '2024-06-10' },
      { id: 'tax_filings', status: 'pending', lastCompleted: null },
      { id: 'building_maintenance', status: 'overdue', lastCompleted: '2026-02-15' },
      { id: 'insurance_renewal', status: 'pending', lastCompleted: '2025-03-01' },
      { id: 'bank_reconciliation', status: 'overdue', lastCompleted: '2026-02-05' },
    ],
    'RoyalOak C1C2': [
      { id: 'agm', status: 'pending', lastCompleted: '2025-09-20' },
      { id: 'gbm', status: 'completed', lastCompleted: '2026-04-08' },
      { id: 'statutory_audit', status: 'pending', lastCompleted: '2025-08-30' },
      { id: 'financial_audit', status: 'pending', lastCompleted: '2025-08-30' },
      { id: 'tax_filings', status: 'pending', lastCompleted: '2026-02-01' },
      { id: 'building_maintenance', status: 'completed', lastCompleted: '2026-04-12' },
      { id: 'insurance_renewal', status: 'pending', lastCompleted: '2025-05-20' },
      { id: 'bank_reconciliation', status: 'completed', lastCompleted: '2026-04-05' },
    ],
  };

  return complianceData[societyName] || complianceData['RoyalOak A1'];
};

const FINANCE_CLEARED_TXN_KEY = 'finance.clearedTransactions.v1';
const FINANCE_VOUCHERS_KEY = 'finance.generatedVouchers.v1';
const GOVERNANCE_STATE_PREFIX = 'governance.state.v1';

export interface FinanceOperationsState<TClearedTransaction = unknown, TGeneratedVoucher = unknown> {
  clearedTransactions: TClearedTransaction[];
  generatedVouchers: TGeneratedVoucher[];
}

// API-ready adapter: currently persisted in localStorage, replace internals with real HTTP calls later.
export const fetchFinanceOperationsState = async <TClearedTransaction = unknown, TGeneratedVoucher = unknown>(): Promise<FinanceOperationsState<TClearedTransaction, TGeneratedVoucher>> => {
  try {
    const cleared = window.localStorage.getItem(FINANCE_CLEARED_TXN_KEY);
    const vouchers = window.localStorage.getItem(FINANCE_VOUCHERS_KEY);

    return {
      clearedTransactions: cleared ? JSON.parse(cleared) as TClearedTransaction[] : [],
      generatedVouchers: vouchers ? JSON.parse(vouchers) as TGeneratedVoucher[] : [],
    };
  } catch {
    return {
      clearedTransactions: [],
      generatedVouchers: [],
    };
  }
};

export const saveFinanceOperationsState = async <TClearedTransaction = unknown, TGeneratedVoucher = unknown>(
  state: FinanceOperationsState<TClearedTransaction, TGeneratedVoucher>,
): Promise<void> => {
  window.localStorage.setItem(FINANCE_CLEARED_TXN_KEY, JSON.stringify(state.clearedTransactions));
  window.localStorage.setItem(FINANCE_VOUCHERS_KEY, JSON.stringify(state.generatedVouchers));
};

export type GovernanceMeetingType = 'AGM' | 'MC' | 'SGBM';
export type GovernanceMeetingStatus = 'Scheduled' | 'Conducted' | 'Minutes Finalized';
export type GovernanceMinutesStatus = 'Draft' | 'Under Review' | 'Finalized';
export type GovernanceResolutionStatus = 'Draft' | 'Passed' | 'Rejected' | 'Deferred' | 'Amended' | 'Rescinded';

export interface GovernanceMeeting {
  meetingId: string;
  meetingType: GovernanceMeetingType;
  title: string;
  date: string;
  venue: string;
  noticeIssuedOn: string;
  quorumRequired: number;
  quorumPresent: number;
  chairedBy: string;
  minutesStatus: GovernanceMinutesStatus;
  status: GovernanceMeetingStatus;
}

export interface GovernanceResolution {
  resolutionId: string;
  meetingId: string;
  resolutionNo: string;
  subject: string;
  body: string;
  proposer: string;
  seconder: string;
  votesFor: number;
  votesAgainst: number;
  abstained: number;
  decisionDate: string;
  effectiveFrom: string;
  status: GovernanceResolutionStatus;
}

export interface GovernanceResolutionEvent {
  eventId: string;
  resolutionId: string;
  actionType: string;
  fromStatus: GovernanceResolutionStatus | 'NA';
  toStatus: GovernanceResolutionStatus;
  actor: string;
  timestamp: string;
  note: string;
}

export interface GovernanceCommunicationLink {
  commId: string;
  meetingId?: string;
  resolutionId?: string;
  channel: 'WhatsApp' | 'Email' | 'Circular' | 'Notice Board';
  templateName: string;
  sentAt: string;
  recipientScope: string;
  messageSnapshot: string;
}

export interface GovernanceState {
  meetings: GovernanceMeeting[];
  resolutions: GovernanceResolution[];
  resolutionHistory: GovernanceResolutionEvent[];
  communicationLinks: GovernanceCommunicationLink[];
}

const buildGovernanceSeedState = (): GovernanceState => {
  const meetings: GovernanceMeeting[] = [
    {
      meetingId: 'm-2026-agm-01',
      meetingType: 'AGM',
      title: 'Annual General Meeting FY 2025-26',
      date: '2026-03-15',
      venue: 'Society Community Hall',
      noticeIssuedOn: '2026-03-01',
      quorumRequired: 40,
      quorumPresent: 52,
      chairedBy: 'P. Sharma',
      minutesStatus: 'Finalized',
      status: 'Minutes Finalized',
    },
    {
      meetingId: 'm-2026-mc-02',
      meetingType: 'MC',
      title: 'Monthly Managing Committee Review',
      date: '2026-02-10',
      venue: 'Office Cabin',
      noticeIssuedOn: '2026-02-07',
      quorumRequired: 7,
      quorumPresent: 8,
      chairedBy: 'S. Joshi',
      minutesStatus: 'Finalized',
      status: 'Minutes Finalized',
    },
    {
      meetingId: 'm-2025-sgbm-03',
      meetingType: 'SGBM',
      title: 'Special GBM - Solar Capex',
      date: '2025-08-20',
      venue: 'Society Community Hall',
      noticeIssuedOn: '2025-08-12',
      quorumRequired: 40,
      quorumPresent: 38,
      chairedBy: 'R. Kulkarni',
      minutesStatus: 'Under Review',
      status: 'Conducted',
    },
  ];

  const resolutions: GovernanceResolution[] = [
    {
      resolutionId: 'r-2026-agm-01',
      meetingId: 'm-2026-agm-01',
      resolutionNo: 'AGM/2026/01',
      subject: 'Staff Welfare Policy Adoption',
      body: 'Adopted revised staff welfare policy effective April 2026.',
      proposer: 'P. Sharma',
      seconder: 'K. Iyer',
      votesFor: 48,
      votesAgainst: 2,
      abstained: 2,
      decisionDate: '2026-03-15',
      effectiveFrom: '2026-04-01',
      status: 'Passed',
    },
    {
      resolutionId: 'r-2026-mc-02',
      meetingId: 'm-2026-mc-02',
      resolutionNo: 'MC/2026/03',
      subject: 'Building Exterior Repaint',
      body: 'Approved repainting of common area exterior walls in Q2.',
      proposer: 'S. Joshi',
      seconder: 'M. Naik',
      votesFor: 7,
      votesAgainst: 1,
      abstained: 0,
      decisionDate: '2026-02-10',
      effectiveFrom: '2026-04-15',
      status: 'Passed',
    },
    {
      resolutionId: 'r-2025-sgbm-01',
      meetingId: 'm-2025-sgbm-03',
      resolutionNo: 'SGBM/2025/02',
      subject: 'Solar Panel Capex Approval',
      body: 'Proposal deferred pending revised vendor quote comparison.',
      proposer: 'R. Kulkarni',
      seconder: 'A. Patil',
      votesFor: 24,
      votesAgainst: 6,
      abstained: 8,
      decisionDate: '2025-08-20',
      effectiveFrom: '',
      status: 'Deferred',
    },
    {
      resolutionId: 'r-2026-agm-02',
      meetingId: 'm-2026-agm-01',
      resolutionNo: 'AGM/2026/02',
      subject: 'Waterproofing Corpus Allocation',
      body: 'Approved allocation from sinking fund for terrace and podium waterproofing.',
      proposer: 'K. Iyer',
      seconder: 'N. Rao',
      votesFor: 46,
      votesAgainst: 4,
      abstained: 2,
      decisionDate: '2026-03-15',
      effectiveFrom: '2026-04-20',
      status: 'Passed',
    },
    {
      resolutionId: 'r-2026-mc-03',
      meetingId: 'm-2026-mc-02',
      resolutionNo: 'MC/2026/04',
      subject: 'Lift AMC Renewal',
      body: 'Renewed annual maintenance contract for passenger lifts with existing vendor.',
      proposer: 'S. Joshi',
      seconder: 'M. Naik',
      votesFor: 8,
      votesAgainst: 0,
      abstained: 0,
      decisionDate: '2026-02-10',
      effectiveFrom: '2026-03-01',
      status: 'Passed',
    },
    {
      resolutionId: 'r-2025-sgbm-02',
      meetingId: 'm-2025-sgbm-03',
      resolutionNo: 'SGBM/2025/03',
      subject: 'Phase-wise Solar Implementation Plan',
      body: 'Accepted phase-wise implementation subject to final EPC comparison sheet.',
      proposer: 'A. Patil',
      seconder: 'R. Kulkarni',
      votesFor: 26,
      votesAgainst: 5,
      abstained: 7,
      decisionDate: '2025-08-20',
      effectiveFrom: '',
      status: 'Amended',
    },
  ];

  const resolutionHistory: GovernanceResolutionEvent[] = [
    {
      eventId: 'e-r-2026-agm-01-1',
      resolutionId: 'r-2026-agm-01',
      actionType: 'RESOLUTION_CREATED',
      fromStatus: 'NA',
      toStatus: 'Draft',
      actor: 'M. Joshi (Manager)',
      timestamp: '2026-03-12T10:30:00.000Z',
      note: 'Resolution recorded in draft before AGM circulation.',
    },
    {
      eventId: 'e-r-2026-agm-01-2',
      resolutionId: 'r-2026-agm-01',
      actionType: 'RESOLUTION_STATUS_CHANGED',
      fromStatus: 'Draft',
      toStatus: 'Passed',
      actor: 'P. Sharma (Secretary)',
      timestamp: '2026-03-15T13:05:00.000Z',
      note: 'Approved during AGM voting.',
    },
    {
      eventId: 'e-r-2026-mc-02-1',
      resolutionId: 'r-2026-mc-02',
      actionType: 'RESOLUTION_STATUS_CHANGED',
      fromStatus: 'Draft',
      toStatus: 'Passed',
      actor: 'S. Joshi (Chairman)',
      timestamp: '2026-02-10T20:10:00.000Z',
      note: 'Approved by majority in MC meeting.',
    },
    {
      eventId: 'e-r-2025-sgbm-01-1',
      resolutionId: 'r-2025-sgbm-01',
      actionType: 'RESOLUTION_STATUS_CHANGED',
      fromStatus: 'Draft',
      toStatus: 'Deferred',
      actor: 'R. Kulkarni (Chairman)',
      timestamp: '2025-08-20T19:45:00.000Z',
      note: 'Deferred for revised capex proposal.',
    },
    {
      eventId: 'e-r-2026-agm-02-1',
      resolutionId: 'r-2026-agm-02',
      actionType: 'RESOLUTION_STATUS_CHANGED',
      fromStatus: 'Draft',
      toStatus: 'Passed',
      actor: 'P. Sharma (Secretary)',
      timestamp: '2026-03-15T14:20:00.000Z',
      note: 'Corpus allocation approved in AGM voting.',
    },
    {
      eventId: 'e-r-2026-mc-03-1',
      resolutionId: 'r-2026-mc-03',
      actionType: 'RESOLUTION_STATUS_CHANGED',
      fromStatus: 'Draft',
      toStatus: 'Passed',
      actor: 'S. Joshi (Chairman)',
      timestamp: '2026-02-10T20:25:00.000Z',
      note: 'AMC renewal approved unanimously.',
    },
    {
      eventId: 'e-r-2025-sgbm-02-1',
      resolutionId: 'r-2025-sgbm-02',
      actionType: 'RESOLUTION_STATUS_CHANGED',
      fromStatus: 'Draft',
      toStatus: 'Amended',
      actor: 'R. Kulkarni (Chairman)',
      timestamp: '2025-08-20T20:05:00.000Z',
      note: 'Approved with phasing amendment and revised vendor shortlist.',
    },
  ];

  return {
    meetings,
    resolutions,
    resolutionHistory,
    communicationLinks: [],
  };
};

const getGovernanceStateKey = (societyName?: string) => `${GOVERNANCE_STATE_PREFIX}.${societyName || 'global'}`;

const mergeGovernanceSeedState = (current: GovernanceState): GovernanceState => {
  const seed = buildGovernanceSeedState();

  const meetingsById = new Map(current.meetings.map((meeting) => [meeting.meetingId, meeting]));
  const resolutionsById = new Map(current.resolutions.map((resolution) => [resolution.resolutionId, resolution]));
  const eventsById = new Map(current.resolutionHistory.map((event) => [event.eventId, event]));

  seed.meetings.forEach((meeting) => {
    if (!meetingsById.has(meeting.meetingId)) {
      meetingsById.set(meeting.meetingId, meeting);
    }
  });

  seed.resolutions.forEach((resolution) => {
    if (!resolutionsById.has(resolution.resolutionId)) {
      resolutionsById.set(resolution.resolutionId, resolution);
    }
  });

  seed.resolutionHistory.forEach((event) => {
    if (!eventsById.has(event.eventId)) {
      eventsById.set(event.eventId, event);
    }
  });

  return {
    meetings: Array.from(meetingsById.values()),
    resolutions: Array.from(resolutionsById.values()),
    resolutionHistory: Array.from(eventsById.values()),
    communicationLinks: current.communicationLinks || [],
  };
};

export const fetchGovernanceState = async (societyName?: string): Promise<GovernanceState> => {
  const storageKey = getGovernanceStateKey(societyName);

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return buildGovernanceSeedState();
    }

    const parsed = JSON.parse(raw) as GovernanceState;
    const normalized = {
      meetings: parsed.meetings || [],
      resolutions: parsed.resolutions || [],
      resolutionHistory: parsed.resolutionHistory || [],
      communicationLinks: parsed.communicationLinks || [],
    };
    return mergeGovernanceSeedState(normalized);
  } catch {
    return buildGovernanceSeedState();
  }
};

export const saveGovernanceState = async (state: GovernanceState, societyName?: string): Promise<void> => {
  const storageKey = getGovernanceStateKey(societyName);
  window.localStorage.setItem(storageKey, JSON.stringify(state));
};