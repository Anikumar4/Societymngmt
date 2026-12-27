import React, { useState, useMemo } from 'react';
import { Send, FileText, CheckCircle, Gavel, ClipboardList, ArrowLeft } from 'lucide-react';
import { fetchGovernanceState, GovernanceState, saveGovernanceState } from '../services/api';

type TemplateStatus = 'red' | 'blue' | 'green';

interface Template {
  id: string;
  name: string;
  status: TemplateStatus;
  priority: string;
  template: string;
  fields: Record<string, string>;
}

interface TemplateGroup {
  group: string;
  templates: Template[];
}

const TEMPLATE_LIBRARY: TemplateGroup[] = [
  {
    group: 'Legal & Compliance',
    templates: [
      {
        id: 'agm',
        name: 'AGM Notice',
        status: 'red',
        priority: 'High',
        template: 'Notice: Annual General Meeting (AGM)\n\nDate: {{Date}}\nTime: {{Time}}\nAgenda: {{Agenda}}\n\nAll members are requested to attend.\n\nRegards,\nSociety Secretary',
        fields: { Date: '', Time: '', Agenda: '' },
      },
      {
        id: 'statutory-warning',
        name: 'Statutory Warning',
        status: 'red',
        priority: 'High',
        template: 'Dear {{MemberName}},\n\nThis is a statutory warning regarding {{Subject}}. Please comply by {{DueDate}}.\n\nRegards,\nSociety Manager',
        fields: { MemberName: '', Subject: '', DueDate: '' },
      },
    ],
  },
  {
    group: 'Billing & Finance',
    templates: [
      {
        id: 'defaulter',
        name: 'Defaulter Notice',
        status: 'blue',
        priority: 'Monthly',
        template: 'Dear {{MemberName}},\n\nOur records indicate an outstanding amount of Rs. {{Amount}} for Flat {{FlatNo}}. Kindly clear your dues at the earliest.\n\nRegards,\nSociety Manager',
        fields: { MemberName: '', Amount: '', FlatNo: '' },
      },
      {
        id: 'maintenance-bill',
        name: 'Maintenance Bill',
        status: 'blue',
        priority: 'Monthly',
        template: 'Dear {{MemberName}},\n\nYour monthly maintenance bill for Flat {{FlatNo}} is Rs. {{Amount}}. Due by {{DueDate}}.\n\nRegards,\nSociety Treasurer',
        fields: { MemberName: '', FlatNo: '', Amount: '', DueDate: '' },
      },
    ],
  },
  {
    group: 'Daily Operations',
    templates: [
      {
        id: 'general-notice',
        name: 'General Notice',
        status: 'green',
        priority: 'On-Request',
        template: 'Dear Residents,\n\n{{Message}}\n\nRegards,\nSociety Office',
        fields: { Message: '' },
      },
      {
        id: 'event-invite',
        name: 'Event Invite',
        status: 'green',
        priority: 'On-Request',
        template: 'You are invited to {{EventName}} on {{EventDate}} at {{Venue}}.\n\nRegards,\nSociety Committee',
        fields: { EventName: '', EventDate: '', Venue: '' },
      },
    ],
  },
  {
    group: 'Member NOCs',
    templates: [
      {
        id: 'renovation-noc',
        name: 'Renovation NOC',
        status: 'green',
        priority: 'On-Request',
        template: 'To,\n{{MemberName}}\nFlat No: {{FlatNo}}\n\nThis is to certify that you are permitted to carry out renovation work as per society rules.\n\nRegards,\nSociety Secretary',
        fields: { MemberName: '', FlatNo: '' },
      },
      {
        id: 'tenant-noc',
        name: 'Tenant NOC',
        status: 'green',
        priority: 'On-Request',
        template: 'To,\n{{MemberName}}\nFlat No: {{FlatNo}}\n\nThis is to certify that you are permitted to reside as a tenant as per society records.\n\nRegards,\nSociety Secretary',
        fields: { MemberName: '', FlatNo: '' },
      },
    ],
  },
];


const STATUS_DOT: Record<TemplateStatus, string> = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  green: 'bg-green-500',
};

const CommunicationHub = ({
  onClose,
  selectedSociety,
  logGlobalAction,
}: {
  onClose: () => void;
  selectedSociety?: string;
  logGlobalAction?: (module: string, operator: string, actionType: string, unitNo: string, description: string) => void;
}) => {
  const [search, setSearch] = useState<string>('');
  const [expanded, setExpanded] = useState<string[]>(TEMPLATE_LIBRARY.map(g => g.group));
  const [selectedTemplate, setSelectedTemplate] = useState<Template>(TEMPLATE_LIBRARY[0].templates[0]);
  const [fields, setFields] = useState<Record<string, string>>({ ...TEMPLATE_LIBRARY[0].templates[0].fields });
  const [drafts, setDrafts] = useState<number>(2); // Example
  const [lastSent, setLastSent] = useState('2026-04-10');
  const [selectedUnit, setSelectedUnit] = useState('');
  const [selectedResolutionId, setSelectedResolutionId] = useState('');
  const [dispatchChannel, setDispatchChannel] = useState<'WhatsApp' | 'Email' | 'Circular' | 'Notice Board'>('WhatsApp');
  const [recipientScope, setRecipientScope] = useState('All Residents');
  const [governanceState, setGovernanceState] = useState<GovernanceState | null>(null);

  // Simulated member directory for Auto-Fill
  const memberDirectory = [
    { flatNo: 'A-101', primaryName: 'R. Gupta' },
    { flatNo: 'A-102', primaryName: 'S. Mehta' },
    { flatNo: 'A-104', primaryName: 'M. Singh' },
    { flatNo: 'A-105', primaryName: 'S. Patel' },
  ];

  const handleTemplateClick = (tpl: any) => {
    setSelectedTemplate(tpl);
    setFields({ ...tpl.fields });
  };

  const handleFieldChange = (key: string, value: string) => {
    setFields(f => ({ ...f, [key]: value }));
  };

  // Smart search filter
  const filteredLibrary = useMemo(() => {
    if (!search) return TEMPLATE_LIBRARY;
    return TEMPLATE_LIBRARY.map(group => ({
      ...group,
      templates: group.templates.filter(tpl => tpl.name.toLowerCase().includes(search.toLowerCase()))
    })).filter(g => g.templates.length > 0);
  }, [search]);

  // Auto-Fill logic
  const handleAutoFill = () => {
    if (!selectedUnit) return;
    const member = memberDirectory.find(m => m.flatNo === selectedUnit);
    if (!member) return;
    const now = new Date();
    const currentDate = now.toISOString().slice(0, 10);
    setFields(f => ({
      ...f,
      MemberName: member.primaryName,
      FlatNo: member.flatNo,
      CurrentDate: currentDate,
    }));
    setRecipientScope(member.flatNo);
  };

  React.useEffect(() => {
    fetchGovernanceState(selectedSociety).then(setGovernanceState);
  }, [selectedSociety]);

  const linkedResolution = useMemo(
    () => governanceState?.resolutions.find((resolution) => resolution.resolutionId === selectedResolutionId) || null,
    [governanceState, selectedResolutionId],
  );

  const handleMarkAsSent = () => {
    if (!governanceState) {
      return;
    }

    const now = new Date().toISOString();
    const messageSnapshot = preview;
    const finalRecipientScope = recipientScope.trim() || selectedUnit || 'All Residents';
    const nextState: GovernanceState = {
      ...governanceState,
      communicationLinks: [{
        commId: `comm-${Date.now()}`,
        meetingId: linkedResolution?.meetingId,
        resolutionId: linkedResolution?.resolutionId,
        channel: dispatchChannel,
        templateName: selectedTemplate.name,
        sentAt: now,
        recipientScope: finalRecipientScope,
        messageSnapshot,
      }, ...governanceState.communicationLinks],
    };

    setGovernanceState(nextState);
    saveGovernanceState(nextState, selectedSociety);
    setLastSent(now.slice(0, 10));
    setDrafts((current) => Math.max(0, current - 1));

    logGlobalAction?.(
      'Communication',
      'M. Joshi (Manager)',
      'GOVERNANCE_NOTICE_PUBLISHED',
      linkedResolution?.resolutionNo || finalRecipientScope || 'General',
      `Published ${selectedTemplate.name} via ${dispatchChannel} to ${finalRecipientScope}${linkedResolution ? ` linked to ${linkedResolution.resolutionNo}` : ''}`,
    );
  };

  // Accordion expand/collapse
  const toggleAccordion = (group: string) => {
    setExpanded(exp => exp.includes(group) ? exp.filter(g => g !== group) : [...exp, group]);
  };

  // Template preview with double-bracket variable replacement
  const preview = useMemo(() => {
    let text = selectedTemplate.template;
    (Object.entries(fields) as [string, string][]).forEach(([k, v]) => {
      text = text.replaceAll(`{{${k}}}`, v || `[${k}]`);
    });
    return text;
  }, [selectedTemplate, fields]);

  const [resolutionSearch, setResolutionSearch] = useState('');
  const governanceMeetings = governanceState?.meetings || [];
  const governanceResolutions = governanceState?.resolutions || [];
  const filteredGovernanceResolutions = useMemo(() => {
    if (!resolutionSearch.trim()) return governanceResolutions;
    const query = resolutionSearch.toLowerCase();
    return governanceResolutions.filter((resolution) => (
      resolution.resolutionNo.toLowerCase().includes(query)
      || resolution.subject.toLowerCase().includes(query)
      || resolution.body.toLowerCase().includes(query)
      || resolution.status.toLowerCase().includes(query)
    ));
  }, [resolutionSearch, governanceResolutions]);

  const communicationHistory = useMemo(() => {
    if (!governanceState) return [];
    return [...governanceState.communicationLinks].sort(
      (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime(),
    );
  }, [governanceState]);

  const meetingTypeLabels: Record<string, string> = {
    AGM: 'AGM',
    MC: 'Managing Committee',
    SGBM: 'Special GBM',
  };

  const meetingsById = useMemo(() => {
    return governanceMeetings.reduce<Record<string, string>>((accumulator, meeting) => {
      accumulator[meeting.meetingId] = meetingTypeLabels[meeting.meetingType] || meeting.meetingType;
      return accumulator;
    }, {});
  }, [governanceMeetings]);

  return (
    <div className="flex flex-col gap-6">
      {onClose && (
        <button
          className="flex items-center gap-2 self-start mb-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg shadow"
          onClick={onClose}
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>
      )}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar: Template Library */}
        <aside className="w-full md:w-64 bg-white rounded-2xl shadow p-4 border border-slate-200 flex flex-col gap-3 min-w-[220px]">
          <input
            className="mb-2 border border-slate-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-violet-200"
            placeholder="Search templates..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {filteredLibrary.map(group => (
            <div key={group.group}>
              <button
                className="w-full text-left font-semibold text-slate-700 text-xs py-2 px-1 flex items-center justify-between"
                onClick={() => toggleAccordion(group.group)}
              >
                <span>{group.group}</span>
                <span>{expanded.includes(group.group) ? '−' : '+'}</span>
              </button>
              {expanded.includes(group.group) && (
                <div className="pl-2 flex flex-col gap-1">
                  {group.templates.map((tpl: Template) => (
                    <button
                      key={tpl.id}
                      className={`flex items-center gap-2 text-left px-2 py-1 rounded hover:bg-violet-50 ${selectedTemplate.id === tpl.id ? 'bg-violet-100' : ''}`}
                      onClick={() => handleTemplateClick(tpl)}
                    >
                      <span className={`inline-block w-2 h-2 rounded-full ${STATUS_DOT[tpl.status]} mr-1`}></span>
                      <span className="text-xs text-slate-700">{tpl.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </aside>
        {/* Main: Template Editing & Preview, shown only if a template is selected */}
        <div className="flex-1 min-w-0">
        {/* --- Meeting Minutes & Resolutions Section --- */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Gavel className="h-5 w-5 text-purple-700" />
            <span className="font-semibold text-purple-800 text-sm">Meeting Minutes & Resolutions</span>
          </div>
          {/* Meeting Log */}
          <div className="bg-white rounded-2xl shadow border-l-4 border-purple-800 p-4 mb-4">
            <div className="font-semibold text-slate-700 text-sm mb-2 flex items-center gap-2"><ClipboardList className="h-4 w-4 text-purple-700" /> Meeting Log</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="px-2 py-2 text-left">Date</th>
                    <th className="px-2 py-2 text-left">Type</th>
                    <th className="px-2 py-2 text-left">Quorum</th>
                    <th className="px-2 py-2 text-left">Minutes</th>
                    <th className="px-2 py-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {governanceMeetings.length === 0 && (
                    <tr>
                      <td className="px-2 py-3 text-slate-500" colSpan={5}>No meetings registered yet.</td>
                    </tr>
                  )}
                  {governanceMeetings.map((meeting) => (
                    <tr key={meeting.meetingId} className="border-t border-slate-200 hover:bg-slate-50">
                      <td className="px-2 py-2">{meeting.date}</td>
                      <td className="px-2 py-2">{meetingTypeLabels[meeting.meetingType] || meeting.meetingType}</td>
                      <td className="px-2 py-2">{meeting.quorumPresent}/{meeting.quorumRequired}</td>
                      <td className="px-2 py-2">{meeting.minutesStatus}</td>
                      <td className="px-2 py-2">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${meeting.status === 'Minutes Finalized' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {meeting.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {/* Resolution Tracker */}
          <div className="bg-white rounded-2xl shadow border-l-4 border-purple-800 p-4 mb-4">
            <div className="font-semibold text-slate-700 text-sm mb-2 flex items-center gap-2"><Gavel className="h-4 w-4 text-purple-700" /> Decision Bank (Passed Resolutions)</div>
            <input
              className="mb-2 border border-slate-300 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-violet-200"
              placeholder="Search resolutions..."
              value={resolutionSearch}
              onChange={e => setResolutionSearch(e.target.value)}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="px-2 py-2 text-left">Resolution No.</th>
                    <th className="px-2 py-2 text-left">Approved On</th>
                    <th className="px-2 py-2 text-left">Meeting</th>
                    <th className="px-2 py-2 text-left">Subject</th>
                    <th className="px-2 py-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGovernanceResolutions.length === 0 && (
                    <tr>
                      <td className="px-2 py-3 text-slate-500" colSpan={5}>No resolutions match this search.</td>
                    </tr>
                  )}
                  {filteredGovernanceResolutions.map((resolution) => (
                    <tr key={resolution.resolutionId} className="border-t border-slate-200 hover:bg-slate-50">
                      <td className="px-2 py-2 font-semibold text-slate-700">{resolution.resolutionNo}</td>
                      <td className="px-2 py-2">{resolution.decisionDate}</td>
                      <td className="px-2 py-2">{meetingsById[resolution.meetingId] || 'Meeting not found'}</td>
                      <td className="px-2 py-2">{resolution.subject}</td>
                      <td className="px-2 py-2">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${resolution.status === 'Passed' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                          {resolution.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 border border-slate-200 mb-4">
          <div className="mb-2 font-semibold text-slate-700 text-sm">Edit Fields</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.keys(fields).map(key => (
              <div key={key} className="flex flex-col gap-1">
                <label className="text-xs text-slate-500">{key}</label>
                <input
                  className="border border-slate-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-violet-200"
                  value={fields[key]}
                  onChange={e => handleFieldChange(key, e.target.value)}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <select
              className="border border-slate-300 rounded px-2 py-1 text-xs"
              value={selectedUnit}
              onChange={e => setSelectedUnit(e.target.value)}
            >
              <option value="">Select Unit for Auto-Fill</option>
              {memberDirectory.map(m => (
                <option key={m.flatNo} value={m.flatNo}>{m.flatNo} - {m.primaryName}</option>
              ))}
            </select>
            <button
              className="bg-violet-100 hover:bg-violet-200 text-violet-700 px-2 py-1 rounded text-xs font-medium"
              onClick={handleAutoFill}
            >Auto-Fill</button>
          </div>
        </div>
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Resolution Linkage</p>
          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            <label className="text-[11px] text-slate-500">
              Dispatch Channel
              <select
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
                value={dispatchChannel}
                onChange={(e) => setDispatchChannel(e.target.value as 'WhatsApp' | 'Email' | 'Circular' | 'Notice Board')}
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
                <option value="Circular">Circular</option>
                <option value="Notice Board">Notice Board</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-500">
              Recipient Scope
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
                value={recipientScope}
                onChange={(e) => setRecipientScope(e.target.value)}
                placeholder="All Residents / Wing A / A-101"
              />
            </label>
          </div>
          <select
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700"
            value={selectedResolutionId}
            onChange={(e) => setSelectedResolutionId(e.target.value)}
          >
            <option value="">No linked resolution</option>
            {(governanceState?.resolutions || []).map((resolution) => (
              <option key={resolution.resolutionId} value={resolution.resolutionId}>
                {resolution.resolutionNo} - {resolution.subject}
              </option>
            ))}
          </select>
          {linkedResolution && (
            <p className="mt-2 text-xs text-slate-600">
              Linked to {linkedResolution.resolutionNo} ({linkedResolution.status}) approved on {linkedResolution.decisionDate}
            </p>
          )}
        </div>

        <div className="flex gap-3 mt-2">
          <button className="bg-violet-100 hover:bg-violet-200 text-violet-700 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1"><FileText className="h-4 w-4" /> Generate PDF</button>
          <button className="bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1"><Send className="h-4 w-4" /> Copy for WhatsApp</button>
          <button className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1" onClick={handleMarkAsSent}><CheckCircle className="h-4 w-4" /> Mark as Sent</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Pending drafts: {drafts} · Last marked sent: {lastSent}</p>
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Published Communication History</p>
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {communicationHistory.length === 0 && (
              <p className="text-xs text-slate-500">No communication dispatch has been recorded yet.</p>
            )}
            {communicationHistory.slice(0, 12).map((entry) => (
              <div key={entry.commId} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                <p className="text-xs font-semibold text-slate-700">{entry.templateName}</p>
                <p className="text-[11px] text-slate-500">{entry.channel} to {entry.recipientScope}</p>
                <p className="text-[11px] text-slate-500">{new Date(entry.sentAt).toLocaleString('en-IN')}</p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Linked resolution: {entry.resolutionId ? (governanceResolutions.find((resolution) => resolution.resolutionId === entry.resolutionId)?.resolutionNo || entry.resolutionId) : 'None'}
                </p>
              </div>
            ))}
          </div>
        </div>
        {/* Removed old bottom back button */}
        <div className="bg-white rounded-2xl shadow p-6 border border-violet-200 min-h-[320px] mt-6">
          <div className="font-semibold text-slate-700 text-sm mb-2">Preview</div>
          <pre className="whitespace-pre-wrap text-xs text-slate-700 font-mono bg-violet-50 rounded-xl p-4 border border-violet-100">{preview}</pre>
        </div>
        </div>
      </div>
    </div>
  );
};

export default CommunicationHub;
