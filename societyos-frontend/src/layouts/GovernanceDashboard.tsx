import { useState, useContext, useEffect } from 'react';
import { BarChart3, DollarSign, Users, Wrench, Calendar, AlertCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useTenants, useTenantContext } from '../hooks/useTenants';
import ComplianceSection from '../components/sections/ComplianceSection';
import FinanceSection from '../components/sections/FinanceSection';
import MembersSection from '../components/sections/MembersSection';
import MaintenanceSection from '../components/sections/MaintenanceSection';
import MeetingsSection from '../components/sections/MeetingsSection';
import DisputesSection from '../components/sections/DisputesSection';

type SectionId = 'compliance' | 'finance' | 'members' | 'maintenance' | 'meetings' | 'disputes';

interface Section {
  id: SectionId;
  name: string;
  icon: React.ReactNode;
  component: React.ReactNode;
}

export default function GovernanceDashboard() {
  const [activeSection, setActiveSection] = useState<SectionId>('compliance');
  const { tenants, selectedTenant, selectTenant } = useTenants();
  const tenantContext = useTenantContext();

  // Update context when tenant selection changes
  useEffect(() => {
    if (selectedTenant) {
      tenantContext.setSelectedSociety(selectedTenant.name);
    }
  }, [selectedTenant, tenantContext]);

  const sections: Section[] = [
    {
      id: 'compliance',
      name: 'Compliance',
      icon: <BarChart3 className="w-5 h-5" />,
      component: <ComplianceSection />,
    },
    {
      id: 'finance',
      name: 'Finance',
      icon: <DollarSign className="w-5 h-5" />,
      component: <FinanceSection />,
    },
    {
      id: 'members',
      name: 'Members',
      icon: <Users className="w-5 h-5" />,
      component: <MembersSection />,
    },
    {
      id: 'maintenance',
      name: 'Maintenance',
      icon: <Wrench className="w-5 h-5" />,
      component: <MaintenanceSection />,
    },
    {
      id: 'meetings',
      name: 'Meetings',
      icon: <Calendar className="w-5 h-5" />,
      component: <MeetingsSection />,
    },
    {
      id: 'disputes',
      name: 'Disputes',
      icon: <AlertCircle className="w-5 h-5" />,
      component: <DisputesSection />,
    },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <Sidebar tenants={tenants} selectedTenant={selectedTenant} onSelectTenant={selectTenant} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tabs Navigation */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="px-6">
            <div className="flex gap-1 overflow-x-auto">
              {sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`px-4 py-3 font-medium text-sm whitespace-nowrap flex items-center gap-2 border-b-2 transition-colors ${
                    activeSection === section.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {section.icon}
                  {section.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section Content */}
        <div className="flex-1 overflow-auto">
          <div className="p-6">
            {sections.find((s) => s.id === activeSection)?.component}
          </div>
        </div>
      </div>
    </div>
  );
}
