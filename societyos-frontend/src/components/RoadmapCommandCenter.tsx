import { useMemo, useState, useEffect } from 'react';
import {
  ShieldCheck,
  Wrench,
  FileText,
  LayoutGrid,
  List,
  Search,
  ChevronDown,
  CheckCircle2,
  Circle,
  ArrowUpDown,
} from 'lucide-react';
import { SOCIETY_DATA } from '../data/societyData';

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

interface Tenant {
  id: number;
  name: keyof typeof SOCIETY_DATA;
}

const categoryMeta = {
  Statutory: {
    label: 'Statutory',
    icon: ShieldCheck,
    tint: 'bg-rose-50/60',
    topBorder: 'border-t-[3px] border-t-rose-500/40',
    iconColor: 'text-rose-500',
    cardBorder: 'border-l-4 border-l-rose-500',
    progress: 'bg-rose-500',
    color: 'border-rose-500',
  },
  Maintenance: {
    label: 'Maintenance',
    icon: Wrench,
    tint: 'bg-blue-50/60',
    topBorder: 'border-t-[3px] border-t-blue-500/40',
    iconColor: 'text-blue-500',
    cardBorder: 'border-l-4 border-l-blue-500',
    progress: 'bg-blue-500',
    color: 'border-blue-500',
  },
  Fiscal: {
    label: 'Fiscal',
    icon: FileText,
    tint: 'bg-emerald-50/60',
    topBorder: 'border-t-[3px] border-t-emerald-500/40',
    iconColor: 'text-emerald-500',
    cardBorder: 'border-l-4 border-l-emerald-500',
    progress: 'bg-emerald-500',
    color: 'border-emerald-500',
  },
};

const statusStyles = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  'In Progress': 'bg-sky-100 text-sky-800 border-sky-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const priorityStyles = {
  High: 'bg-red-100 text-red-800',
  Medium: 'bg-amber-100 text-amber-800',
  Low: 'bg-green-100 text-emerald-800',
};

const roleBadgeStyles = {
  Secretary: 'bg-violet-100 text-violet-700',
  Manager: 'bg-teal-100 text-teal-800',
  Chairman: 'bg-amber-100 text-amber-800',
} as const;

const parseDate = (dateString: string) => {
  const date = new Date(dateString);
  date.setHours(0, 0, 0, 0);
  return date;
};

const isSameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

const getDueLabel = (dateString: string) => {
  const dueDate = parseDate(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(dueDate, today)) return 'TODAY';
  if (isSameDay(dueDate, yesterday)) return 'URGENT';
  return formatDate(dateString);
};

const getIcon = (iconType: RoadmapItem['icon']) => {
  switch (iconType) {
    case 'Shield':
      return ShieldCheck;
    case 'Wrench':
      return Wrench;
    case 'FileText':
      return FileText;
    default:
      return FileText;
  }
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const year = date.getFullYear().toString().slice(-2);
  return `${day}-${month}-${year}`;
};

export default function RoadmapCommandCenter({ selectedSociety, onClose }: { selectedSociety?: Tenant | null; onClose?: () => void }) {
  const [viewMode, setViewMode] = useState<'tabs' | 'table'>('table');
  const [activeCategory, setActiveCategory] = useState<'Statutory' | 'Maintenance' | 'Fiscal'>('Statutory');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    status: 'All',
    priority: 'All',
    assignee: 'All',
  });

  const roadmapItems = selectedSociety ? SOCIETY_DATA[selectedSociety.name].roadmap : [];
  const [items, setItems] = useState<RoadmapItem[]>(roadmapItems);

  useEffect(() => {
    setItems(roadmapItems);
  }, [roadmapItems]);

  const activeItem = selectedItemId ? items.find((item) => item.id === selectedItemId) : null;

  const handleAssigneeChange = (itemId: string, newAssignee: string) => {
    setItems((current) => current.map((item) => (item.id === itemId ? { ...item, assignedTo: newAssignee } : item)));
  };

  const filteredItems = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return items.filter((item) => {
      const textMatch =
        filters.search.trim() === '' ||
        item.name.toLowerCase().includes(filters.search.trim().toLowerCase());

      const categoryMatch = filters.category === 'All' || item.category === filters.category;
      const priorityMatch = filters.priority === 'All' || item.priority === filters.priority;
      const assigneeMatch = filters.assignee === 'All' || item.assignedTo === filters.assignee;

      const itemDate = parseDate(item.dueDate);
      const isOverdue = item.status !== 'Completed' && itemDate < today;
      const statusMatch =
        filters.status === 'All' ||
        (filters.status === 'Overdue' ? isOverdue : item.status === filters.status);

      return textMatch && categoryMatch && priorityMatch && assigneeMatch && statusMatch;
    });
  }, [items, filters]);

  const groupedItems = useMemo(() => {
    return {
      Statutory: filteredItems.filter((item) => item.category === 'Statutory'),
      Maintenance: filteredItems.filter((item) => item.category === 'Maintenance'),
      Fiscal: filteredItems.filter((item) => item.category === 'Fiscal'),
    };
  }, [filteredItems]);

  const isFilterActive =
    filters.search.trim() !== '' ||
    filters.category !== 'All' ||
    filters.status !== 'All' ||
    filters.priority !== 'All' ||
    filters.assignee !== 'All';

  const clearFilters = () =>
    setFilters({ search: '', category: 'All', status: 'All', priority: 'All', assignee: 'All' });

  const handleStatusChange = (itemId: string, newStatus: RoadmapItem['status']) => {
    setItems((current) => current.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item)));
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-8 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white px-8 py-8 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Compliance command center</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-900">Roadmap for statutory and maintenance compliance</h1>
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            {onClose && (
              <button
                onClick={onClose}
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                <ArrowUpDown className="h-4 w-4" />
                Back to dashboard
              </button>
            )}
            <button
              onClick={() => setViewMode('tabs')}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                viewMode === 'tabs' ? 'bg-slate-900 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              Categorized Tabs
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                viewMode === 'table' ? 'bg-slate-900 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <List className="h-4 w-4" />
              Master List Table
            </button>
          </div>
        </header>

        <div className="mb-6 rounded-3xl border border-slate-200 bg-white px-5 py-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <label className="block">
                <span className="sr-only">Search tasks</span>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={filters.search}
                    onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                    placeholder="Search task name"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-10 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </label>

              <label className="block">
                <span className="sr-only">Category filter</span>
                <select
                  value={filters.category}
                  onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                >
                  <option>All</option>
                  <option>Statutory</option>
                  <option>Maintenance</option>
                  <option>Fiscal</option>
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Status filter</span>
                <select
                  value={filters.status}
                  onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                >
                  <option>All</option>
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                  <option>Overdue</option>
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Priority filter</span>
                <select
                  value={filters.priority}
                  onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                >
                  <option>All</option>
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Assignee filter</span>
                <select
                  value={filters.assignee}
                  onChange={(event) => setFilters((current) => ({ ...current, assignee: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                >
                  <option>All</option>
                  <option>Secretary</option>
                  <option>Manager</option>
                  <option>Chairman</option>
                </select>
              </label>
            </div>

            {isFilterActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {viewMode === 'tabs' && (
          <div className="grid gap-8 xl:grid-cols-3">
            {(['Statutory', 'Maintenance', 'Fiscal'] as const).map((category) => (
              <section
                key={category}
                className={`rounded-3xl border border-slate-200 ${categoryMeta[category].tint} ${categoryMeta[category].topBorder} p-6 shadow-sm transition ${
                  filters.category !== 'All' && filters.category !== category ? 'opacity-40 grayscale pointer-events-none' : 'opacity-100'
                }`}
              >
                <div className="mb-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-current border border-slate-200 ${categoryMeta[category].iconColor}`}>
                        {(() => {
                          const Icon = categoryMeta[category].icon;
                          return <Icon className="h-5 w-5" strokeWidth={1.5} />;
                        })()}
                      </span>
                      <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">{category}</p>
                        <h2 className="text-sm font-semibold text-slate-900">{category === 'Statutory' ? 'Maharashtra 2026' : category}</h2>
                      </div>
                    </div>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                      {category === 'Statutory'
                        ? 'The statutory roadmap for Maharashtra 2026 is shown here with filings, notices, and audit deadlines.'
                        : category === 'Maintenance'
                        ? 'Maintenance tasks and recurring services for building operations across the year.'
                        : 'Fiscal deadlines for TDS, GST returns, and property tax payments.'}
                    </p>
                  </div>
                  <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                    {groupedItems[category].length} items
                  </div>
                </div>

                <div className="mt-4 h-2 rounded-full bg-slate-200">
                  <div
                    className={`h-2 rounded-full ${categoryMeta[category].progress}`}
                    style={{ width: `${groupedItems[category].length ? Math.round((groupedItems[category].filter((item) => item.status === 'Completed').length / groupedItems[category].length) * 100) : 0}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {groupedItems[category].length ? `${Math.round((groupedItems[category].filter((item) => item.status === 'Completed').length / groupedItems[category].length) * 100)}% completed` : 'No tasks yet'}
                </p>

                <div className="space-y-2">
                  {groupedItems[category].map((item) => {
                    const Icon = getIcon(item.icon);
                    const isCompleted = item.status === 'Completed';
                    const isUrgent = item.status === 'Pending' && item.priority === 'High';
                    const dueLabel = getDueLabel(item.dueDate);
                    const assignedToStyle = roleBadgeStyles[item.assignedTo as keyof typeof roleBadgeStyles] ?? 'bg-slate-100 text-slate-700';
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItemId(item.id)}
                        role="button"
                        className={`group rounded-3xl border border-slate-200 ${categoryMeta[category].cardBorder} ${isUrgent ? `border-2 ${categoryMeta[category].color}` : ''} bg-white p-3 transition hover:border-slate-300 ${isCompleted ? 'opacity-60' : 'opacity-100'} cursor-pointer`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-300">
                              <Icon className="h-4 w-4" strokeWidth={1.5} />
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                {item.name}
                                {isCompleted && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                                <span className={`uppercase ${dueLabel === 'TODAY' || dueLabel === 'URGENT' ? 'font-bold text-red-600' : ''}`}>
                                  {dueLabel}
                                </span>
                                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase ${assignedToStyle}`}>
                                  {item.assignedTo}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${statusStyles[item.status]}`}>{item.status}</span>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${priorityStyles[item.priority]}`}>{item.priority}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {selectedItemId && activeItem && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center">
            <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Quick action</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">{activeItem.name}</h2>
                </div>
                <button
                  onClick={() => setSelectedItemId(null)}
                  className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Close
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Due</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{getDueLabel(activeItem.dueDate)}</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Status
                    <select
                      value={activeItem.status}
                      onChange={(event) => handleStatusChange(activeItem.id, event.target.value as RoadmapItem['status'])}
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Assigned To
                    <select
                      value={activeItem.assignedTo}
                      onChange={(event) => handleAssigneeChange(activeItem.id, event.target.value)}
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    >
                      <option value="Secretary">Secretary</option>
                      <option value="Manager">Manager</option>
                      <option value="Chairman">Chairman</option>
                    </select>
                  </label>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-700">Priority</p>
                  <p className="mt-2 text-sm text-slate-900">{activeItem.priority}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'table' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {(['Statutory', 'Maintenance', 'Fiscal'] as const).map((category) => {
              const Icon = categoryMeta[category].icon;
              const itemsInCategory = groupedItems[category];
              return (
                <div
                  key={category}
                  className={`rounded-3xl p-6 border border-slate-200 bg-slate-50 transition ${
                    filters.category !== 'All' && filters.category !== category ? 'opacity-40 grayscale pointer-events-none' : ''
                  }`}
                >
                  <div className={`flex items-center gap-3 pb-4 border-b-2 ${categoryMeta[category].color}`}>
                    <Icon className="h-5 w-5 text-slate-600" />
                    <h3 className="text-lg font-semibold text-slate-900">{category}</h3>
                  </div>
                  <div className="mt-4 space-y-3">
                    {itemsInCategory.length > 0 ? (
                      itemsInCategory.map((item) => {
                        const ItemIcon = getIcon(item.icon);
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        const isOverdue = item.status !== 'Completed' && parseDate(item.dueDate) < today;
                        return (
                          <div key={item.id} className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
                            <div className="flex items-start gap-3">
                              <ItemIcon className="h-5 w-5 text-slate-400 mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-900">{item.name}</p>
                                <p className={`text-xs mt-1 ${getDueLabel(item.dueDate) === 'TODAY' || getDueLabel(item.dueDate) === 'URGENT' ? 'font-bold text-red-600 uppercase' : 'text-slate-500'}`}>
                                {getDueLabel(item.dueDate)}
                              </p>
                              </div>
                              <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                                isOverdue ? 'bg-red-100 text-red-800' : statusStyles[item.status]
                              }`}>
                                {isOverdue ? 'Overdue' : item.status}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200 text-center">
                        <CheckCircle2 className="h-8 w-8 text-green-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-600">All caught up</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
