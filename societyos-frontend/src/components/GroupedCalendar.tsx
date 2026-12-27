import { useMemo, useState } from 'react';

const calendarGroups = [
  {
    id: 'statutory',
    title: 'Statutory',
    description: 'Maharashtra compliance window: April to September',
    events: [
      {
        id: 'audit-due',
        name: 'Statutory Audit Due',
        details: 'Audit report due for submission by September 30',
        dueDate: '2026-09-30',
        frequency: 'Annual',
      },
      {
        id: 'agm-due',
        name: 'AGM Due',
        details: 'Annual General Meeting scheduled by September 30',
        dueDate: '2026-09-30',
        frequency: 'Annual',
      },
    ],
  },
  {
    id: 'operational',
    title: 'Operational',
    description: 'Recurring operations and facility checks',
    events: [
      {
        id: 'water-tank-cleaning',
        name: 'Water Tank Cleaning',
        details: 'Quarterly cleaning of the main water tank',
        dueDate: '2026-07-10',
        frequency: 'Quarterly',
      },
      {
        id: 'lift-amc-inspection',
        name: 'Lift AMC Inspection',
        details: 'Periodic lift inspection under service contract',
        dueDate: '2026-05-10',
        frequency: 'Bi-Annual',
      },
    ],
  },
  {
    id: 'financial',
    title: 'Financial',
    description: 'Billing and grace period reminders',
    events: [
      {
        id: 'bill-generation',
        name: 'Monthly Bill Generation',
        details: 'Generate society maintenance bills on the 1st',
        dueDate: '2026-05-01',
        frequency: 'Monthly',
      },
      {
        id: 'grace-period-end',
        name: 'Grace Period End',
        details: 'Grace period ends for current month on the 15th',
        dueDate: '2026-05-15',
        frequency: 'Monthly',
      },
    ],
  },
];

const parseDate = (dateString: string) => new Date(dateString);

const sortUpcoming = (events: any[]) => {
  return [...events].sort((a, b) => parseDate(a.dueDate).getTime() - parseDate(b.dueDate).getTime());
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};

export default function GroupedCalendar() {
  const [activeGroup, setActiveGroup] = useState('statutory');
  const [showFull, setShowFull] = useState(false);

  const today = useMemo(() => new Date('2026-04-18'), []);

  const allEvents = useMemo(() => calendarGroups.flatMap((group) => group.events.map((event) => ({ ...event, group: group.title })) ), []);

  const upcoming = useMemo(() => {
    return sortUpcoming(allEvents.filter((event) => parseDate(event.dueDate).getTime() >= today.getTime())).slice(0, 2);
  }, [allEvents, today]);

  const activeEvents = useMemo(() => {
    const activeGroupData = calendarGroups.find((group) => group.id === activeGroup);
    return activeGroupData ? sortUpcoming(activeGroupData.events) : [];
  }, [activeGroup]);

  return (
    <div className="bg-white shadow-xl rounded-3xl border border-slate-200 overflow-hidden">
      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4">
          <div>
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-[0.2em]">Compliance Calendar</p>
            <h2 className="text-2xl font-bold text-slate-900 mt-2">Upcoming events</h2>
          </div>
          <button
            onClick={() => setShowFull((current) => !current)}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            {showFull ? 'Hide Full Calendar' : 'View Full Calendar'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {upcoming.map((event) => (
            <div key={event.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-500">{event.group}</p>
                  <p className="text-lg font-semibold text-slate-900">{event.name}</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                  {formatDate(event.dueDate)}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600">{event.details}</p>
            </div>
          ))}
        </div>

        {showFull && (
          <div className="mt-6">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4 mb-4">
              {calendarGroups.map((group) => (
                <button
                  key={group.id}
                  onClick={() => setActiveGroup(group.id)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    activeGroup === group.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {group.title}
                </button>
              ))}
            </div>

            <div className="grid gap-4">
              {activeEvents.map((event) => (
                <div key={event.id} className="rounded-3xl border border-slate-200 p-5 bg-slate-50">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-slate-500">{calendarGroups.find((group) => group.id === activeGroup)?.title}</p>
                      <p className="text-xl font-semibold text-slate-900 mt-1">{event.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-500">Due</p>
                      <p className="text-lg font-bold text-slate-900">{formatDate(event.dueDate)}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-slate-600">{event.details}</p>
                  <div className="mt-4 inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 border border-slate-200">
                    {event.frequency}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
