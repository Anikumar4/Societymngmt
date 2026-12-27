import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Gavel, History, ListChecks } from 'lucide-react';
import {
  fetchGovernanceState,
  GovernanceMeeting,
  GovernanceMeetingStatus,
  GovernanceMeetingType,
  GovernanceResolution,
  GovernanceResolutionStatus,
  GovernanceState,
  saveGovernanceState,
} from '../services/api';

interface SocietyGovernanceProps {
  onBack?: () => void;
  selectedSociety?: string;
  logGlobalAction?: (module: string, operator: string, actionType: string, unitNo: string, description: string) => void;
}

const statusClassMap: Record<GovernanceResolutionStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  Passed: 'bg-emerald-100 text-emerald-700',
  Rejected: 'bg-red-100 text-red-700',
  Deferred: 'bg-amber-100 text-amber-700',
  Amended: 'bg-indigo-100 text-indigo-700',
  Rescinded: 'bg-rose-100 text-rose-700',
};

interface MeetingActionItem {
  id: string;
  resolutionNo: string;
  task: string;
  owner: string;
  dueDate: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  priority: 'High' | 'Medium' | 'Low';
}

interface ResolutionTaskRow extends MeetingActionItem {
  proposedBy: string;
  secondedBy: string;
  meetingId: string;
}

const ACTION_ITEMS_BY_MEETING: Record<string, MeetingActionItem[]> = {
  'm-2026-agm-01': [
    { id: 'ai-agm-1', resolutionNo: 'AGM/2026/01', task: 'Issue appointment letters for revised staff welfare terms', owner: 'HR Sub-Committee', dueDate: '2026-04-05', status: 'Completed', priority: 'High' },
    { id: 'ai-agm-2', resolutionNo: 'AGM/2026/01', task: 'Share policy handbook and acknowledgement form with all members', owner: 'Secretary', dueDate: '2026-04-08', status: 'In Progress', priority: 'Medium' },
    { id: 'ai-agm-3', resolutionNo: 'AGM/2026/02', task: 'Update annual budget with revised welfare benefit projections', owner: 'Treasurer', dueDate: '2026-04-12', status: 'Pending', priority: 'High' },
    { id: 'ai-agm-4', resolutionNo: 'AGM/2026/02', task: 'Archive signed AGM minutes, attendance, and vote sheet in statutory register', owner: 'Admin Office', dueDate: '2026-04-03', status: 'Completed', priority: 'Low' },
  ],
  'm-2026-mc-02': [
    { id: 'ai-mc-1', resolutionNo: 'MC/2026/03', task: 'Collect repainting quotations from three certified vendors', owner: 'Manager', dueDate: '2026-02-20', status: 'Completed', priority: 'High' },
    { id: 'ai-mc-2', resolutionNo: 'MC/2026/03', task: 'Finalize shade card and wing-wise execution schedule', owner: 'Maintenance Committee', dueDate: '2026-03-01', status: 'In Progress', priority: 'Medium' },
    { id: 'ai-mc-3', resolutionNo: 'MC/2026/04', task: 'Issue advisory on parking restrictions during scaffold setup', owner: 'Communication Desk', dueDate: '2026-03-05', status: 'Pending', priority: 'Medium' },
    { id: 'ai-mc-4', resolutionNo: 'MC/2026/04', task: 'Validate vendor compliance documents before releasing advance payment', owner: 'Accounts', dueDate: '2026-03-10', status: 'Pending', priority: 'High' },
  ],
  'm-2025-sgbm-03': [
    { id: 'ai-sgbm-1', resolutionNo: 'SGBM/2025/02', task: 'Obtain revised commercial quotations from top two solar vendors', owner: 'Energy Task Force', dueDate: '2025-08-28', status: 'Completed', priority: 'High' },
    { id: 'ai-sgbm-2', resolutionNo: 'SGBM/2025/02', task: 'Prepare ROI and payback simulation for next committee review', owner: 'Treasurer', dueDate: '2025-09-02', status: 'In Progress', priority: 'High' },
    { id: 'ai-sgbm-3', resolutionNo: 'SGBM/2025/03', task: 'Schedule follow-up SGBM for final capex closure vote', owner: 'Secretary', dueDate: '2025-09-10', status: 'Pending', priority: 'Medium' },
    { id: 'ai-sgbm-4', resolutionNo: 'SGBM/2025/03', task: 'Publish resident FAQ for rooftop access and shutdown windows', owner: 'Resident Relations', dueDate: '2025-09-12', status: 'Pending', priority: 'Low' },
  ],
};

const ensureUniqueResolutionNumbers = (current: GovernanceState): GovernanceState => {
  const seen = new Map<string, number>();
  let changed = false;

  const resolutions = current.resolutions.map((resolution) => {
    const base = resolution.resolutionNo;
    const count = seen.get(base) || 0;

    if (count === 0) {
      seen.set(base, 1);
      return resolution;
    }

    const nextCount = count + 1;
    seen.set(base, nextCount);
    changed = true;

    return {
      ...resolution,
      resolutionNo: `${base}-${nextCount}`,
    };
  });

  return changed ? { ...current, resolutions } : current;
};

const SocietyGovernance: React.FC<SocietyGovernanceProps> = ({ onBack, selectedSociety, logGlobalAction }) => {
  const [state, setState] = useState<GovernanceState | null>(null);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>('');

  const [newMeetingType, setNewMeetingType] = useState<GovernanceMeetingType>('MC');
  const [newMeetingTitle, setNewMeetingTitle] = useState('');
  const [newMeetingDate, setNewMeetingDate] = useState('');
  const [newMeetingVenue, setNewMeetingVenue] = useState('');
  const [ledgerMeetingTypeFilter, setLedgerMeetingTypeFilter] = useState<'All' | GovernanceMeetingType>('All');
  const [ledgerMeetingTitleFilter, setLedgerMeetingTitleFilter] = useState('');
  const [ledgerMeetingDateFilter, setLedgerMeetingDateFilter] = useState('');
  const [ledgerMeetingVenueFilter, setLedgerMeetingVenueFilter] = useState('');

  useEffect(() => {
    fetchGovernanceState(selectedSociety).then((loaded) => {
      const normalized = ensureUniqueResolutionNumbers(loaded);
      setState(normalized);
      if (normalized !== loaded) {
        saveGovernanceState(normalized, selectedSociety);
      }
    });
  }, [selectedSociety]);

  const updateState = (updater: (current: GovernanceState) => GovernanceState) => {
    setState((current) => {
      if (!current) {
        return current;
      }
      const next = updater(current);
      saveGovernanceState(next, selectedSociety);
      return next;
    });
  };

  const filteredMeetings = useMemo(() => {
    if (!state) {
      return [] as GovernanceMeeting[];
    }
    return [...state.meetings].sort((left, right) => right.date.localeCompare(left.date));
  }, [state]);

  useEffect(() => {
    if (filteredMeetings.length === 0) {
      setSelectedMeetingId('');
      return;
    }

    const exists = filteredMeetings.some((meeting) => meeting.meetingId === selectedMeetingId);
    if (!exists) {
      setSelectedMeetingId(filteredMeetings[0].meetingId);
    }
  }, [filteredMeetings, selectedMeetingId]);

  const meetingLookup = useMemo(() => {
    return filteredMeetings.reduce<Record<string, GovernanceMeeting>>((accumulator, meeting) => {
      accumulator[meeting.meetingId] = meeting;
      return accumulator;
    }, {});
  }, [filteredMeetings]);

  const selectedMeeting = useMemo(() => {
    if (!state || !selectedMeetingId) {
      return null;
    }
    return state.meetings.find((meeting) => meeting.meetingId === selectedMeetingId) || null;
  }, [state, selectedMeetingId]);

  const selectedMeetingResolutions = useMemo(() => {
    if (!state || !selectedMeetingId) {
      return [] as GovernanceResolution[];
    }
    return state.resolutions.filter((resolution) => resolution.meetingId === selectedMeetingId);
  }, [state, selectedMeetingId]);

  const buildMeetingActionItems = (meeting: GovernanceMeeting, meetingResolutions: GovernanceResolution[]): MeetingActionItem[] => {
    const configured = ACTION_ITEMS_BY_MEETING[meeting.meetingId];
    if (configured && configured.length > 0) {
      return configured;
    }

    return [
      {
        id: `ai-${meeting.meetingId}-1`,
        resolutionNo: meetingResolutions[0]?.resolutionNo || 'General',
        task: 'Prepare follow-up tracker for approved agenda outcomes',
        owner: 'Society Manager',
        dueDate: meeting.date,
        status: 'Pending',
        priority: 'Medium',
      },
      {
        id: `ai-${meeting.meetingId}-2`,
        resolutionNo: meetingResolutions[1]?.resolutionNo || meetingResolutions[0]?.resolutionNo || 'General',
        task: 'Circulate minutes summary and next-step owners to members',
        owner: 'Secretary',
        dueDate: meeting.date,
        status: 'Pending',
        priority: 'High',
      },
    ];
  };

  const selectedMeetingActionItems = useMemo(() => {
    if (!selectedMeeting) {
      return [] as MeetingActionItem[];
    }

    return buildMeetingActionItems(selectedMeeting, selectedMeetingResolutions);
  }, [selectedMeeting, selectedMeetingResolutions]);

  const selectedMeetingResolutionTasks = useMemo(() => {
    const resolutionLookup = selectedMeetingResolutions.reduce<Record<string, GovernanceResolution>>((accumulator, resolution) => {
      accumulator[resolution.resolutionNo] = resolution;
      return accumulator;
    }, {});

    return selectedMeetingActionItems.map((item, index) => {
      const linkedResolution = resolutionLookup[item.resolutionNo];
      return {
        ...item,
        resolutionNo: `${item.resolutionNo}-${String(index + 1).padStart(2, '0')}`,
        proposedBy: linkedResolution?.proposer || 'Not Recorded',
        secondedBy: linkedResolution?.seconder || 'Not Recorded',
        meetingId: selectedMeeting?.meetingId || '',
      } as ResolutionTaskRow;
    });
  }, [selectedMeetingActionItems, selectedMeetingResolutions, selectedMeeting]);

  const allResolutionTasks = useMemo(() => {
    if (!state) {
      return [] as ResolutionTaskRow[];
    }

    const includedMeetings = filteredMeetings.filter((meeting) => {
      const byType = ledgerMeetingTypeFilter === 'All' || meeting.meetingType === ledgerMeetingTypeFilter;
      const byTitle = !ledgerMeetingTitleFilter.trim() || meeting.title.toLowerCase().includes(ledgerMeetingTitleFilter.trim().toLowerCase());
      const byDate = !ledgerMeetingDateFilter || meeting.date === ledgerMeetingDateFilter;
      const byVenue = !ledgerMeetingVenueFilter.trim() || meeting.venue.toLowerCase().includes(ledgerMeetingVenueFilter.trim().toLowerCase());
      return byType && byTitle && byDate && byVenue;
    });

    const rows = includedMeetings.flatMap((meeting) => {
      const meetingResolutions = state.resolutions.filter((resolution) => resolution.meetingId === meeting.meetingId);
      const resolutionLookup = meetingResolutions.reduce<Record<string, GovernanceResolution>>((accumulator, resolution) => {
        accumulator[resolution.resolutionNo] = resolution;
        return accumulator;
      }, {});

      return buildMeetingActionItems(meeting, meetingResolutions).map((item, index) => {
        const linkedResolution = resolutionLookup[item.resolutionNo];
        return {
          ...item,
          resolutionNo: `${item.resolutionNo}-${String(index + 1).padStart(2, '0')}`,
          proposedBy: linkedResolution?.proposer || 'Not Recorded',
          secondedBy: linkedResolution?.seconder || 'Not Recorded',
          meetingId: meeting.meetingId,
        } as ResolutionTaskRow;
      });
    });

    return rows.sort((left, right) => right.dueDate.localeCompare(left.dueDate));
  }, [state, meetingLookup, ledgerMeetingTypeFilter, ledgerMeetingTitleFilter, ledgerMeetingDateFilter, ledgerMeetingVenueFilter]);

  const updateResolutionStatus = (resolution: GovernanceResolution, nextStatus: GovernanceResolutionStatus) => {
    if (resolution.status === nextStatus) {
      return;
    }

    const timestamp = new Date().toISOString();

    updateState((current) => ({
      ...current,
      resolutions: current.resolutions.map((row) => row.resolutionId === resolution.resolutionId
        ? {
          ...row,
          status: nextStatus,
          decisionDate: nextStatus === 'Passed' ? timestamp.slice(0, 10) : row.decisionDate,
        }
        : row),
      resolutionHistory: [{
        eventId: `evt-${Date.now()}`,
        resolutionId: resolution.resolutionId,
        actionType: 'RESOLUTION_STATUS_CHANGED',
        fromStatus: resolution.status,
        toStatus: nextStatus,
        actor: 'M. Joshi (Manager)',
        timestamp,
        note: `Status changed from ${resolution.status} to ${nextStatus}`,
      }, ...current.resolutionHistory],
    }));

    logGlobalAction?.(
      'Governance',
      'M. Joshi (Manager)',
      'GOVERNANCE_RESOLUTION_STATUS_CHANGED',
      resolution.resolutionNo,
      `Resolution ${resolution.resolutionNo} updated to ${nextStatus}`,
    );
  };

  const updateMeetingStatus = (meeting: GovernanceMeeting, nextStatus: GovernanceMeetingStatus) => {
    updateState((current) => ({
      ...current,
      meetings: current.meetings.map((row) => row.meetingId === meeting.meetingId
        ? {
          ...row,
          status: nextStatus,
          minutesStatus: nextStatus === 'Minutes Finalized' ? 'Finalized' : row.minutesStatus,
        }
        : row),
    }));

    if (nextStatus === 'Minutes Finalized') {
      logGlobalAction?.(
        'Governance',
        'M. Joshi (Manager)',
        'GOVERNANCE_MINUTES_FINALIZED',
        meeting.meetingId,
        `Minutes finalized for ${meeting.meetingType} on ${meeting.date}`,
      );
    }
  };

  const updateMeetingField = (meetingId: string, patch: Partial<GovernanceMeeting>) => {
    updateState((current) => ({
      ...current,
      meetings: current.meetings.map((meeting) => meeting.meetingId === meetingId ? { ...meeting, ...patch } : meeting),
    }));
  };

  const createMeeting = () => {
    if (!newMeetingTitle.trim() || !newMeetingDate || !newMeetingVenue.trim()) {
      return;
    }

    const nextMeeting: GovernanceMeeting = {
      meetingId: `m-${Date.now()}`,
      meetingType: newMeetingType,
      title: newMeetingTitle.trim(),
      date: newMeetingDate,
      venue: newMeetingVenue.trim(),
      noticeIssuedOn: newMeetingDate,
      quorumRequired: newMeetingType === 'MC' ? 7 : 40,
      quorumPresent: 0,
      chairedBy: 'TBD',
      minutesStatus: 'Draft',
      status: 'Scheduled',
    };

    updateState((current) => ({
      ...current,
      meetings: [nextMeeting, ...current.meetings],
    }));

    logGlobalAction?.(
      'Governance',
      'M. Joshi (Manager)',
      'GOVERNANCE_MEETING_CREATED',
      nextMeeting.meetingId,
      `Created ${nextMeeting.meetingType} meeting on ${nextMeeting.date}`,
    );

    setNewMeetingTitle('');
    setNewMeetingDate('');
    setNewMeetingVenue('');
  };

  if (!state) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading governance register...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {onBack && (
        <button className="self-start rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700 shadow hover:bg-slate-200" onClick={onBack}>
          <span className="inline-flex items-center gap-2"><ArrowLeft className="h-4 w-4" /> Back to Dashboard</span>
        </button>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">
          <History className="h-4 w-4" /> Meeting Registry (AGM / MC / SGBM)
        </div>
        <div className="mb-3 grid gap-2 md:grid-cols-5">
          <select value={newMeetingType} onChange={(event) => setNewMeetingType(event.target.value as GovernanceMeetingType)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700">
            <option value="AGM">AGM</option>
            <option value="MC">MC</option>
            <option value="SGBM">SGBM</option>
          </select>
          <input value={newMeetingTitle} onChange={(event) => setNewMeetingTitle(event.target.value)} placeholder="Meeting title" className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 md:col-span-2" />
          <input type="date" value={newMeetingDate} onChange={(event) => setNewMeetingDate(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700" />
          <input value={newMeetingVenue} onChange={(event) => setNewMeetingVenue(event.target.value)} placeholder="Venue" className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700" />
          <button type="button" onClick={createMeeting} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 md:col-span-5">Create Meeting</button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="px-2 py-2 text-left">Date</th>
                <th className="px-2 py-2 text-left">Type</th>
                <th className="px-2 py-2 text-left">Title</th>
                <th className="px-2 py-2 text-left">Venue</th>
                <th className="px-2 py-2 text-left">Chaired By</th>
                <th className="px-2 py-2 text-left">Quorum</th>
                <th className="px-2 py-2 text-left">Minutes</th>
                <th className="px-2 py-2 text-left">Status</th>
                <th className="px-2 py-2 text-left">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredMeetings.map((meeting) => (
                <tr key={meeting.meetingId} className="border-t border-slate-200 hover:bg-slate-50">
                  <td className="px-2 py-2">{meeting.date}</td>
                  <td className="px-2 py-2">{meeting.meetingType}</td>
                  <td className="px-2 py-2 text-slate-800">{meeting.title}</td>
                  <td className="px-2 py-2">
                    <input value={meeting.venue} onChange={(event) => updateMeetingField(meeting.meetingId, { venue: event.target.value })} className="w-full rounded border border-slate-300 px-2 py-1 text-xs text-slate-700" />
                  </td>
                  <td className="px-2 py-2">
                    <input value={meeting.chairedBy} onChange={(event) => updateMeetingField(meeting.meetingId, { chairedBy: event.target.value })} className="w-full rounded border border-slate-300 px-2 py-1 text-xs text-slate-700" />
                  </td>
                  <td className="px-2 py-2">{meeting.quorumPresent}/{meeting.quorumRequired}</td>
                  <td className="px-2 py-2">{meeting.minutesStatus}</td>
                  <td className="px-2 py-2">
                    <select value={meeting.status} onChange={(event) => updateMeetingStatus(meeting, event.target.value as GovernanceMeetingStatus)} className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700">
                      <option>Scheduled</option>
                      <option>Conducted</option>
                      <option>Minutes Finalized</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <a
                      href="#meeting-detail-explorer"
                      className="text-xs font-semibold text-indigo-700 underline hover:text-indigo-900"
                      onClick={() => setSelectedMeetingId(meeting.meetingId)}
                    >
                      View details
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="meeting-detail-explorer" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">
            <ListChecks className="h-4 w-4" /> Meeting Detail Explorer
          </div>
          <select
            value={selectedMeetingId}
            onChange={(event) => setSelectedMeetingId(event.target.value)}
            className="min-w-[260px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700"
          >
            {filteredMeetings.length === 0 && <option value="">No meetings available</option>}
            {filteredMeetings.map((meeting) => (
              <option key={meeting.meetingId} value={meeting.meetingId}>
                {meeting.date} · {meeting.meetingType} · {meeting.title}
              </option>
            ))}
          </select>
        </div>

        {!selectedMeeting && (
          <p className="text-xs text-slate-500">Select a meeting to view all outcomes and implementation action items.</p>
        )}

        {selectedMeeting && (
          <>
            <div className="mb-3 grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 md:grid-cols-4">
              <p><span className="font-semibold">Date:</span> {selectedMeeting.date}</p>
              <p><span className="font-semibold">Type:</span> {selectedMeeting.meetingType}</p>
              <p><span className="font-semibold">Venue:</span> {selectedMeeting.venue}</p>
              <p><span className="font-semibold">Chaired By:</span> {selectedMeeting.chairedBy}</p>
              <p><span className="font-semibold">Quorum:</span> {selectedMeeting.quorumPresent}/{selectedMeeting.quorumRequired}</p>
              <p><span className="font-semibold">Minutes:</span> {selectedMeeting.minutesStatus}</p>
              <p><span className="font-semibold">Meeting Status:</span> {selectedMeeting.status}</p>
              <p><span className="font-semibold">Resolutions:</span> {selectedMeetingResolutions.length}</p>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Resolutions</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="px-2 py-2 text-left">Resolution Ref</th>
                      <th className="px-2 py-2 text-left">Task</th>
                      <th className="px-2 py-2 text-left">Proposed By</th>
                      <th className="px-2 py-2 text-left">Seconded By</th>
                      <th className="px-2 py-2 text-left">Due Date</th>
                      <th className="px-2 py-2 text-left">Priority</th>
                      <th className="px-2 py-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedMeetingResolutionTasks.map((item) => (
                      <tr key={item.id} className="border-t border-slate-200 hover:bg-slate-50">
                        <td className="px-2 py-2 font-semibold text-indigo-700">{item.resolutionNo}</td>
                        <td className="px-2 py-2 text-slate-800">{item.task}</td>
                        <td className="px-2 py-2">{item.proposedBy}</td>
                        <td className="px-2 py-2">{item.secondedBy}</td>
                        <td className="px-2 py-2">{item.dueDate}</td>
                        <td className="px-2 py-2">{item.priority}</td>
                        <td className="px-2 py-2">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${item.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : item.status === 'In Progress' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">
          <Gavel className="h-4 w-4" /> Resolution Ledger
        </div>
        <div className="mb-3 grid gap-2 md:grid-cols-4">
          <select
            value={ledgerMeetingTypeFilter}
            onChange={(event) => setLedgerMeetingTypeFilter(event.target.value as 'All' | GovernanceMeetingType)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
          >
            <option value="All">All Meeting Types</option>
            <option value="AGM">AGM</option>
            <option value="MC">MC</option>
            <option value="SGBM">SGBM</option>
          </select>
          <input
            value={ledgerMeetingTitleFilter}
            onChange={(event) => setLedgerMeetingTitleFilter(event.target.value)}
            placeholder="Meeting title"
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
          />
          <input
            type="date"
            value={ledgerMeetingDateFilter}
            onChange={(event) => setLedgerMeetingDateFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
          />
          <input
            value={ledgerMeetingVenueFilter}
            onChange={(event) => setLedgerMeetingVenueFilter(event.target.value)}
            placeholder="Venue"
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
          />
        </div>
        <p className="mb-3 text-xs text-slate-500">Showing all resolution tasks across all meetings: {allResolutionTasks.length}</p>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="px-2 py-2 text-left">Resolution Ref</th>
                <th className="px-2 py-2 text-left">Task</th>
                <th className="px-2 py-2 text-left">Proposed By</th>
                <th className="px-2 py-2 text-left">Seconded By</th>
                <th className="px-2 py-2 text-left">Due Date</th>
                <th className="px-2 py-2 text-left">Priority</th>
                <th className="px-2 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {allResolutionTasks.length === 0 && (
                <tr>
                  <td className="px-2 py-3 text-slate-500" colSpan={7}>No resolution tasks are available yet.</td>
                </tr>
              )}
              {allResolutionTasks.map((task) => (
                <tr key={task.id} className="border-t border-slate-200 hover:bg-slate-50">
                  <td className="px-2 py-2 font-semibold text-indigo-700">{task.resolutionNo}</td>
                  <td className="px-2 py-2 text-slate-800">{task.task}</td>
                  <td className="px-2 py-2">{task.proposedBy}</td>
                  <td className="px-2 py-2">{task.secondedBy}</td>
                  <td className="px-2 py-2">{task.dueDate}</td>
                  <td className="px-2 py-2">{task.priority}</td>
                  <td className="px-2 py-2">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${task.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : task.status === 'In Progress' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
                      {task.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default SocietyGovernance;
