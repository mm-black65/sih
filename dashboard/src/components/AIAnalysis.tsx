import React from 'react';
import { useApp } from '../state/AppContext';

const AIAnalysis: React.FC = () => {
  const { state } = useApp();
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [insights, setInsights] = React.useState<string[]>([]);

  const generateInsights = () => {
    setIsAnalyzing(true);
    setInsights([]);
    
    setTimeout(() => {
      const newInsights = [
        `High flood concentration detected in Zone B2 (${state.flood.coverage.toFixed(1)}% coverage)`,
        `${state.people.filter(p => p.priority === 'HIGH').length} persons require immediate attention`,
        `Recommended evacuation route: A1 → B1 → C1 (lowest flood density)`,
        `ASV-001 optimal position for rescue operation: Zone B2 boundary`,
        `UAV battery at ${state.uav.battery || 'N/A'}% - estimated 45 min flight time remaining`,
        `Debris accumulation trending upward - recommend clearing Zone C3`,
      ];
      
      newInsights.forEach((insight, i) => {
        setTimeout(() => {
          setInsights(prev => [...prev, insight]);
          if (i === newInsights.length - 1) {
            setIsAnalyzing(false);
          }
        }, i * 600);
      });
    }, 1000);
  };

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">🤖 AI ANALYSIS</span>
        <button 
          className="btn btn-primary"
          onClick={generateInsights}
          disabled={isAnalyzing}
          style={{
            background: isAnalyzing ? '#9CA3AF' : '#667eea',
            color: 'white',
            borderColor: 'transparent',
            fontSize: '12px',
            padding: '6px 14px',
          }}
        >
          {isAnalyzing ? '⏳ ANALYZING...' : '🔄 RUN ANALYSIS'}
        </button>
      </div>

      {isAnalyzing && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px', 
          padding: '12px',
          color: 'var(--text-secondary)',
          fontSize: '13px',
        }}>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⚙️</span>
          AI is analyzing current situation...
        </div>
      )}

      {insights.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {insights.map((insight, i) => (
            <div key={i} style={{
              padding: '10px 12px',
              background: 'var(--hover-bg)',
              borderRadius: '6px',
              fontSize: '12px',
              color: 'var(--text-primary)',
              borderLeft: '3px solid #667eea',
              animation: 'slideIn 0.3s',
            }}>
              {insight}
            </div>
          ))}
        </div>
      )}

      {!isAnalyzing && insights.length === 0 && (
        <div style={{ 
          padding: '20px', 
          textAlign: 'center', 
          color: 'var(--text-secondary)',
          fontSize: '13px',
        }}>
          Click "Run Analysis" to generate AI-powered insights
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes slideIn {
          from { transform: translateX(-10px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default AIAnalysis;