import React from 'react';
import { useApp } from '../state/AppContext';

const ProfileModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { userProfile } = useApp();
  const [workTime, setWorkTime] = React.useState('');

  React.useEffect(() => {
    if (userProfile) {
      const now = new Date();
      const shiftStart = new Date(now);
      const [startH, startM] = userProfile.shiftStart.split(':').map(Number);
      shiftStart.setHours(startH, startM, 0, 0);
      
      const shiftEnd = new Date(now);
      const [endH, endM] = userProfile.shiftEnd.split(':').map(Number);
      shiftEnd.setHours(endH, endM, 0, 0);
      
      if (shiftEnd < shiftStart) {
        shiftEnd.setDate(shiftEnd.getDate() + 1);
      }
      
      const totalShiftMs = shiftEnd.getTime() - shiftStart.getTime();
      const workedMs = now.getTime() - shiftStart.getTime();
      const workedHours = Math.max(0, Math.min(totalShiftMs, workedMs)) / (1000 * 60 * 60);
      const remainingHours = Math.max(0, (totalShiftMs - workedMs)) / (1000 * 60 * 60);
      
      setWorkTime(`${workedHours.toFixed(1)} hrs worked • ${remainingHours.toFixed(1)} hrs remaining`);
    }
  }, [userProfile]);

  if (!userProfile) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 3000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{
        background: '#0f1726',
        border: '1px solid #1e293b',
        borderRadius: '16px',
        padding: '32px',
        width: '90%',
        maxWidth: '440px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: '#ffffff', fontWeight: 700 }}>
            Operator Profile
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#94a3b8' }}>
            ✕
          </button>
        </div>

        {/* Avatar + Name */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '80px',
            height: '80px',
            margin: '0 auto 12px',
            borderRadius: '50%',
            background: userProfile.avatarColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '32px',
            fontWeight: 'bold',
            color: 'white',
          }}>
            {userProfile.name.charAt(0)}
          </div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#ffffff' }}>
            {userProfile.name}
          </div>
          <div style={{ fontSize: '13px', color: '#00CCFF', fontWeight: 600, marginTop: '4px' }}>
            {userProfile.role}
          </div>
        </div>

        {/* Work Time */}
        <div style={{
          padding: '12px',
          background: 'rgba(0, 204, 255, 0.05)',
          borderRadius: '8px',
          marginBottom: '20px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '12px', color: '#00CCFF', fontWeight: 600 }}>
            ⏱ {workTime}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
            Shift: {userProfile.shiftStart} - {userProfile.shiftEnd}
          </div>
        </div>

        {/* Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[
            { label: 'Employee ID', value: userProfile.employeeId, icon: '🪪' },
            { label: 'Department', value: userProfile.department, icon: '🏢' },
            { label: 'Email', value: userProfile.email, icon: '📧' },
            { label: 'Phone', value: userProfile.phone, icon: '📱' },
            { label: 'Username', value: userProfile.username, icon: '👤' },
          ].map((item, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px',
              background: '#0a0f1a',
              borderRadius: '8px',
              border: '1px solid #1e293b',
            }}>
              <span style={{ fontSize: '18px' }}>{item.icon}</span>
              <div>
                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  {item.label}
                </div>
                <div style={{ fontSize: '14px', color: '#ffffff', fontWeight: 600 }}>
                  {item.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;