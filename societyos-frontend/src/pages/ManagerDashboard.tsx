import React from 'react';
import { useTenants } from '../hooks/useTenants';
import ConsolidatedManagerDashboard from '../layouts/ConsolidatedManagerDashboard';

const ManagerDashboard: React.FC = () => {
    const { tenants, selectedTenant, selectTenant, isLoading } = useTenants();

    return (
        <ConsolidatedManagerDashboard
            tenants={tenants}
            selectedTenant={selectedTenant ?? undefined}
            onSelectTenant={selectTenant}
            tenant={selectedTenant ?? undefined}
            isLoading={isLoading}
        />
    );
};

export default ManagerDashboard;