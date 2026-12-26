import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface RightPanelConfig {
  id?: string;
  title: string;
  content: React.ReactNode;
}

interface RightPanelContextValue {
  panel: RightPanelConfig | null;
  openPanel: (config: RightPanelConfig) => void;
  closePanel: () => void;
  togglePanel: (config: RightPanelConfig) => void;
}

const RightPanelContext = createContext<RightPanelContextValue | null>(null);

export const RightPanelProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [panel, setPanel] = useState<RightPanelConfig | null>(null);

  const openPanel = useCallback((config: RightPanelConfig) => {
    setPanel(config);
  }, []);

  const closePanel = useCallback(() => {
    setPanel(null);
  }, []);

  const togglePanel = useCallback((config: RightPanelConfig) => {
    setPanel((prev) => {
      if (prev && config.id && prev.id === config.id) {
        return null;
      }
      return config;
    });
  }, []);

  const value = useMemo(
    () => ({ panel, openPanel, closePanel, togglePanel }),
    [panel, openPanel, closePanel, togglePanel]
  );

  return (
    <RightPanelContext.Provider value={value}>
      {children}
    </RightPanelContext.Provider>
  );
};

export function useRightPanel(): RightPanelContextValue {
  const ctx = useContext(RightPanelContext);
  if (!ctx) {
    throw new Error('useRightPanel must be used within RightPanelProvider');
  }
  return ctx;
}
