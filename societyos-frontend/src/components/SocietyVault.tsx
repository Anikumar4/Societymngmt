import { useMemo } from 'react';
import { Upload, Building, Award, Bookmark, FileText, Map, FileCheck, Banknote, ArrowLeft } from 'lucide-react';
import { SOCIETY_DATA } from '../data/societyData';

interface Tenant {
  id: number;
  name: keyof typeof SOCIETY_DATA;
}

const parseDate = (dateString: string) => {
  const date = new Date(dateString);
  date.setHours(0, 0, 0, 0);
  return date;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const year = date.getFullYear().toString().slice(-2);
  return `${day}-${month}-${year}`;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Green':
      return 'bg-emerald-500';
    case 'Red':
      return 'bg-red-500';
    case 'Yellow':
      return 'bg-amber-500';
    default:
      return 'bg-slate-400';
  }
};

const getSectionStyle = (sectionName: string) => {
  switch (sectionName) {
    case 'Foundational':
      return 'bg-blue-50/20 border-t-4 border-t-blue-500';
    case 'Ownership':
      return 'bg-red-50/20 border-t-4 border-t-red-500';
    case 'Statutory Registers':
      return 'bg-amber-50/20 border-t-4 border-t-amber-500';
    case 'Financial':
      return 'bg-emerald-50/20 border-t-4 border-t-emerald-500';
    default:
      return 'bg-slate-50/20 border-t-4 border-t-slate-500';
  }
};

const getDocumentIcon = (documentName: string) => {
  switch (documentName) {
    case 'Occupation Certificate (OC)':
    case 'Registration Certificate':
    case 'Approved Plans':
      return Building;
    case 'Conveyance Deed':
    case 'Land 7/12 Extract':
    case 'Index-II':
      return FileText;
    case 'I & J Forms':
      return FileCheck;
    case 'Bank Statements':
    case 'Audit Reports':
      return Banknote;
    default:
      return Bookmark;
  }
};

export default function SocietyVault({ selectedSociety, onClose }: { selectedSociety?: Tenant | null; onClose?: () => void }) {
  const vaultData = selectedSociety ? (SOCIETY_DATA[selectedSociety.name] as any).vault : null;

  const processedVault = useMemo(() => {
    if (!vaultData) return null;

    const today = new Date();
    const sixMonthsAgo = new Date(today);
    sixMonthsAgo.setMonth(today.getMonth() - 6);

    const sections = Object.entries(vaultData as Record<string, { name: string; status: string; lastUpdated: string | null }[]>).map(([sectionName, items]) => ({
      name: sectionName,
      items: items.map((item) => {
        let status = item.status;
        if (item.name === 'I & J Forms' && item.lastUpdated) {
          const lastUpdated = parseDate(item.lastUpdated);
          if (lastUpdated < sixMonthsAgo) {
            status = 'Yellow';
          }
        }
        return { ...item, status };
      }),
    }));

    const allItems = sections.flatMap((section) => section.items);
    const totalItems = allItems.length;
    const greenItems = allItems.filter((item) => item.status === 'Green').length;
    const redItems = allItems.filter((item) => item.status === 'Red').length;
    const completionPercentage = totalItems > 0 ? Math.round((greenItems / totalItems) * 100) : 0;

    return {
      sections,
      healthCheck: {
        completionPercentage,
        criticalMissing: redItems,
      },
    };
  }, [vaultData]);

  if (!processedVault) {
    return (
      <div className="min-h-screen bg-slate-50 py-8 px-6">
        <div className="mx-auto max-w-[1440px]">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 self-start mb-4 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg shadow"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </button>
          )}
          <p className="text-center text-slate-500">No society selected.</p>
        </div>
      </div>
    );
  }

  const { sections, healthCheck } = processedVault;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="mx-auto max-w-[1440px]">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 self-start mb-4 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg shadow"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>
        )}
        <header className="mb-8 rounded-3xl border border-slate-200 bg-white px-8 py-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Society vault</p>
              <h1 className="mt-3 text-3xl font-semibold text-slate-900">Document repository</h1>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                Vault Status: {healthCheck.completionPercentage}% Complete. {healthCheck.criticalMissing} Critical Documents Missing.
              </div>
            </div>
          </div>
        </header>

        <div className="grid gap-8 xl:grid-cols-2">
          {sections.map((section) => (
            <section key={section.name} className={`rounded-3xl border border-slate-200 bg-white p-6 shadow-sm ${getSectionStyle(section.name)}`}>
              <h2 className="mb-4 text-lg font-semibold text-slate-900">{section.name}</h2>
              <div className="space-y-3">
                {section.items.map((item, index) => {
                  const Icon = getDocumentIcon(item.name);
                  return (
                    <div key={index} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center gap-3">
                        <span className={`h-4 w-4 rounded ${getStatusColor(item.status)}`} />
                        <Icon className="h-4 w-4 text-slate-400" strokeWidth={1.2} />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                          {item.lastUpdated && (
                            <p className="text-xs text-slate-500">Last Updated: {formatDate(item.lastUpdated)}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.status === 'Red' && <span className="text-xs text-red-600 font-medium">Upload Now</span>}
                        <button className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600">
                          <Upload className="h-4 w-4" strokeWidth={1.2} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}