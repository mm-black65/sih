import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, DrillScenarioType } from '../types';
import { initialAppState } from '../data/mockData';
import { MockTelemetryService } from '../services/mockTelemetry';

type Theme = 'light' | 'cosmic';

interface AppContextType {
  state: AppState;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  activeScenario: DrillScenarioType;
  setScenario: (scenario: DrillScenarioType) => void;
  acknowledgeAlert: (id: string) => void;
  selectPerson: (id: string | null) => void;
  selectZone: (zone: string | null) => void;
  setVideoMode: (mode: 'RGB' | 'ANALYZED' | 'THERMAL') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialAppState);
  const [theme, setTheme] = useState<Theme>('light');
  const [activeScenario, setActiveScenario] = useState<DrillScenarioType>('NOMINAL');
  const [service] = useState(() => new MockTelemetryService(initialAppState));

  useEffect(() => {
    service.start();
    const unsubscribe = service.subscribe(setState);
    return () => {
      service.stop();
      unsubscribe();
    };
  }, [service]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setScenario = (scenario: DrillScenarioType) => {
    setActiveScenario(scenario);
    service.setScenario(scenario);
  };

  const acknowledgeAlert = (id: string) => service.acknowledgeAlert(id);
  const selectPerson = (id: string | null) => service.selectPerson(id);
  const selectZone = (zone: string | null) => service.selectZone(zone);
  const setVideoMode = (mode: 'RGB' | 'ANALYZED' | 'THERMAL') => service.setVideoMode(mode);

  return (
    <AppContext.Provider value={{ 
      state, theme, setTheme, activeScenario, setScenario,
      acknowledgeAlert, selectPerson, selectZone, setVideoMode 
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};