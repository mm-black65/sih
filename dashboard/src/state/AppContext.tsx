import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, DrillScenarioType } from '../types';
import { initialAppState } from '../data/mockData';
import { MockTelemetryService } from '../services/mockTelemetry';

type Theme = 'light' | 'cosmic';

export type NavigationSection = 
  | 'dashboard' | 'mission' | 'analytics' | 'alerts' 
  | 'telemetry' | 'ai-analysis' | 'settings' | 'logs' | 'devices';

// User profile type
export interface UserProfile {
  username: string;
  name: string;
  role: string;
  employeeId: string;
  department: string;
  email: string;
  phone: string;
  shiftStart: string;
  shiftEnd: string;
  avatarColor: string;
}

// Valid credentials
const VALID_USERS: Record<string, { password: string; profile: UserProfile }> = {
  'mahi': {
    password: '123456',
    profile: {
      username: 'mahi',
      name: 'Mahi Sharma',
      role: 'Mission Commander',
      employeeId: 'EMP-001',
      department: 'Emergency Operations',
      email: 'mahi.sharma@resq.org',
      phone: '+91 98765 43210',
      shiftStart: '06:00',
      shiftEnd: '18:00',
      avatarColor: '#667eea',
    },
  },
  'x': {
    password: 'x',
    profile: {
      username: 'x',
      name: 'Operator X',
      role: 'UAV Pilot',
      employeeId: 'EMP-002',
      department: 'Drone Operations',
      email: 'operator.x@resq.org',
      phone: '+91 98765 43211',
      shiftStart: '18:00',
      shiftEnd: '06:00',
      avatarColor: '#10B981',
    },
  },
  'ResQ-Drishti-01': {
    password: 'uav_1_01',
    profile: {
      username: 'ResQ-Drishti-01',
      name: 'Drishti Command',
      role: 'Ground Station Operator',
      employeeId: 'EMP-003',
      department: 'Search & Rescue',
      email: 'drishti@resq.org',
      phone: '+91 98765 43212',
      shiftStart: '00:00',
      shiftEnd: '12:00',
      avatarColor: '#F59E0B',
    },
  },
};

interface AppContextType {
  state: AppState;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  activeScenario: DrillScenarioType;
  setScenario: (scenario: DrillScenarioType) => void;
  currentSection: NavigationSection;
  setCurrentSection: (section: NavigationSection) => void;
  isAuthenticated: boolean;
  userName: string;
  userProfile: UserProfile | null;
  login: (username: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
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
  const [currentSection, setCurrentSection] = useState<NavigationSection>('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userName, setUserName] = useState('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [service] = useState(() => new MockTelemetryService(initialAppState));

  useEffect(() => {
    if (isAuthenticated) {
      service.start();
      const unsubscribe = service.subscribe(setState);
      return () => {
        service.stop();
        unsubscribe();
      };
    }
  }, [service, isAuthenticated]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setScenario = (scenario: DrillScenarioType) => {
    setActiveScenario(scenario);
    service.setScenario(scenario);
  };

  const login = (username: string, password: string): { success: boolean; error?: string } => {
    const userData = VALID_USERS[username];
    
    if (!userData) {
      return { success: false, error: 'Invalid username' };
    }
    
    if (userData.password !== password) {
      return { success: false, error: 'Invalid password' };
    }
    
    setIsAuthenticated(true);
    setUserName(username);
    setUserProfile(userData.profile);
    return { success: true };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUserName('');
    setUserProfile(null);
    setCurrentSection('dashboard');
    service.stop();
  };

  const acknowledgeAlert = (id: string) => service.acknowledgeAlert(id);
  const selectPerson = (id: string | null) => service.selectPerson(id);
  const selectZone = (zone: string | null) => service.selectZone(zone);
  const setVideoMode = (mode: 'RGB' | 'ANALYZED' | 'THERMAL') => service.setVideoMode(mode);

  return (
    <AppContext.Provider value={{ 
      state, theme, setTheme, activeScenario, setScenario, 
      currentSection, setCurrentSection,
      isAuthenticated, userName, userProfile, login, logout,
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