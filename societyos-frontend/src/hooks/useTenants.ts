// src/hooks/useTenants.ts
import React, { useState, useEffect, createContext, useContext } from 'react';
import { fetchTenants, type Tenant } from '../services/api';
import { SOCIETY_DATA } from '../data/societyData';

export type TenantName = keyof typeof SOCIETY_DATA;
export type { Tenant };

export interface TenantContextValue {
  tenants: Tenant[];
  selectedTenant: Tenant | null;
  isLoading: boolean;
  selectTenant: (tenant: Tenant) => void;
  setSelectedSociety: (name: string) => void;
}

export const TenantContext = createContext<TenantContextValue | undefined>(undefined);

export const useTenants = (): TenantContextValue => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchTenants()
      .then((data) => {
        if (!active) return;
        setTenants(data);
        setSelectedTenant((current) => current ?? data[0] ?? null);
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setTenants([]);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectTenant = (tenant: Tenant) => {
    setSelectedTenant(tenant);
  };

  const setSelectedSociety = (name: string) => {
    const tenant = tenants.find((t) => t.name === name) || ({ id: 0, name: name as Tenant['name'], debt: 0 } as Tenant);
    setSelectedTenant(tenant);
  };

  return { tenants, selectedTenant, isLoading, selectTenant, setSelectedSociety };
};

export const useTenantContext = (): TenantContextValue & { setSelectedSociety: (name: string) => void } => {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenantContext must be used within a TenantContext provider');
  }
  return context as TenantContextValue & { setSelectedSociety: (name: string) => void };
};

interface TenantProviderProps {
  children: React.ReactNode;
}

export const TenantProvider = ({ children }: TenantProviderProps) => {
  const tenantState = useTenants();
  return React.createElement(TenantContext.Provider, { value: tenantState }, children);
};