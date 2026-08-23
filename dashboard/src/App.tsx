import React from 'react';
import { AppProvider, useApp } from './state/AppContext';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import MissionOverview from './components/MissionOverview';
import UAVVideo from './components/UAVVideo';
import MapView from './components/MapView';
import PersonAnalysis from './components/PersonAnalysis';
import FloodAnalysis from './components/FloodAnalysis';
import ObjectAnalysis from './components/ObjectAnalysis';
import RiskAnalysis from './components/RiskAnalysis';
import AlertCenter from './components/AlertCenter';
import EventTimeline from './components/EventTimeline';
import UAVStatus from './components/UAVStatus';
import ASVStatus from './components/ASVStatus';
import CommunicationStatus from './components/CommunicationStatus';
import TelemetryViewer from './components/TelemetryViewer';
import MissionAnalytics from './components/MissionAnalytics';
import MissionHistory from './components/MissionHistory';
import EmergencyControls from './components/EmergencyControls';
import './styles/global.css';
import './styles/themes.css';

const DashboardContent: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <div className="app-container" style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header onMenuClick={() => setSidebarOpen(true)} />
      <MissionOverview />
      
      <div className="grid grid-2" style={{ marginTop: '16px' }}>
        <UAVVideo />
        <MapView />
      </div>
      
      <div className="grid" style={{ marginTop: '16px', gridTemplateColumns: '1fr 320px' }}>
        <div>
          <PersonAnalysis />
          <FloodAnalysis />
          <ObjectAnalysis />
          <RiskAnalysis />
          <MissionAnalytics />
        </div>
        <div>
          <AlertCenter />
          <UAVStatus />
          <ASVStatus />
          <CommunicationStatus />
          <EventTimeline />
          <TelemetryViewer />
          <EmergencyControls />
          <MissionHistory />
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <DashboardContent />
    </AppProvider>
  );
};

export default App;