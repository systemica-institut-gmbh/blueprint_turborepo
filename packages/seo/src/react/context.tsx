import React, { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { SEOConfig, Environment } from '../types';

interface SEOContextValue {
  config: SEOConfig;
  environment: Environment;
  updateConfig: (newConfig: Partial<SEOConfig>) => void;
}

export const SEOContext = createContext<SEOContextValue | undefined>(undefined);

interface SEOProviderProps {
  children: ReactNode;
  config: SEOConfig;
  environment?: Environment;
}

export function SEOProvider({ children, config, environment }: SEOProviderProps) {
  const [currentConfig, setCurrentConfig] = React.useState<SEOConfig>(config);

  const updateConfig = React.useCallback((newConfig: Partial<SEOConfig>) => {
    setCurrentConfig(current => ({
      ...current,
      ...newConfig,
      openGraph: {
        ...current.openGraph,
        ...newConfig.openGraph,
      },
      twitter: {
        ...current.twitter,
        ...newConfig.twitter,
      },
    }));
  }, []);

  const contextValue = React.useMemo(() => ({
    config: currentConfig,
    environment: environment || {
      isDevelopment: process.env.NODE_ENV === 'development',
      isStaging: false,
      isProduction: process.env.NODE_ENV === 'production',
      baseUrl: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
    },
    updateConfig,
  }), [currentConfig, environment, updateConfig]);

  return (
    <SEOContext.Provider value={contextValue}>
      {children}
    </SEOContext.Provider>
  );
}

export function useSEOContext() {
  const context = useContext(SEOContext);
  if (context === undefined) {
    throw new Error('useSEOContext must be used within a SEOProvider');
  }
  return context;
}