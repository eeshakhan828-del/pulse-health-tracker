import React, { useState, useEffect, useRef } from 'react';
import Auth from './pages/Auth';
import axios from 'axios';

function App() {
  const [user, setUser] = useState(null);
  const [metricType, setMetricType] = useState('water');
  const [metricValue, setMetricValue] = useState('');
  const [message, setMessage] = useState('');
  const [logs, setLogs] = useState([]);
  const [activeChartTab, setActiveChartTab] = useState('water'); 
  const [theme, setTheme] = useState('dark'); 

  // --- MULTI-PAGE PAGE ROUTER STATE ---
  const [activePage, setActivePage] = useState('dashboard'); 

  // --- PULSE SCANNER STATE ENGINE ---
  const [scanMethod, setScanMethod] = useState('camera'); 
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [calculatedBpm, setCalculatedBpm] = useState(null);
  const [tapTimes, setTapTimes] = useState([]);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // --- PERSISTENT PROFILE INITIALIZATION ---
  const [profileData, setProfileData] = useState(() => {
    const savedProfile = localStorage.getItem('pulse_profile');
    return savedProfile ? JSON.parse(savedProfile) : {
      fullName: 'Kim Taehyung',
      studentId: 'RCS-546',
      university: 'Sindh Madressatul Islam University (SMIU)'
    };
  });
  const [tempProfile, setTempProfile] = useState({ ...profileData });

  // --- PERSISTENT GOAL TARGETS INITIALIZATION ---
  const [targets, setTargets] = useState(() => {
    const savedTargets = localStorage.getItem('pulse_targets');
    return savedTargets ? JSON.parse(savedTargets) : { water: 3000, sleep: 8, steps: 10000, heart_rate: 75 };
  });

  // --- ACADEMIC LAB NOTEBOOK ENTRIES STATE ---
  const [notebookNotes, setNotebookNotes] = useState(() => {
    const savedNotes = localStorage.getItem('pulse_notes');
    return savedNotes ? savedNotes : '// Use this professional space to log database architectures, assembly language registers, or university coursework targets.\n\n';
  });

  // LocalStorage Auto-Sync Loops
  useEffect(() => {
    localStorage.setItem('pulse_profile', JSON.stringify(profileData));
  }, [profileData]);

  useEffect(() => {
    localStorage.setItem('pulse_targets', JSON.stringify(targets));
  }, [targets]);

  useEffect(() => {
    localStorage.setItem('pulse_notes', notebookNotes);
  }, [notebookNotes]);

  const colors = {
    bg: theme === 'dark' ? '#09090b' : '#f4f4f5',
    panelBg: theme === 'dark' ? '#18181b' : '#ffffff',
    text: theme === 'dark' ? '#ffffff' : '#09090b',
    textMuted: theme === 'dark' ? '#a1a1aa' : '#71717a',
    border: theme === 'dark' ? '#27272a' : '#e4e4e7',
    inputBg: theme === 'dark' ? '#09090b' : '#f4f4f5',
    logRowBg: theme === 'dark' ? '#09090b' : '#fafafa',
  };

  // --- CAMERA BIOMETRIC SCANNING LOGIC (PPG SIMULATION) ---
  const startCameraScan = async () => {
    setIsScanning(true);
    setScanProgress(0);
    setCalculatedBpm(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const track = stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities?.();
      if (capabilities?.torch) {
        await track.applyConstraints({ advanced: [{ torch: true }] });
      }
    } catch (err) {
      console.warn("Camera hardware interface missing torch capabilities:", err);
    }

    let progress = 0;
    const interval = setInterval(() => {
      progress += 5;
      setScanProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        stopCameraScan(true);
      }
    }, 250);
  };

  const stopCameraScan = (completed = false) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsScanning(false);
    if (completed) {
      const mockBpm = Math.floor(Math.random() * (84 - 62 + 1)) + 62;
      setCalculatedBpm(mockBpm);
    }
  };

  // --- FALLBACK SOLUTION: MANUAL TAP-TEMPO LOGIC ---
  const handleManualTap = () => {
    if (!isScanning) {
      setIsScanning(true);
      setTapTimes([]);
      setCalculatedBpm(null);
    }

    const now = performance.now();
    const updatedTaps = [...tapTimes, now];
    setTapTimes(updatedTaps);

    if (updatedTaps.length > 1) {
      const intervals = [];
      for (let i = 1; i < updatedTaps.length; i++) {
        intervals.push(updatedTaps[i] - updatedTaps[i - 1]);
      }
      const averageInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
      const instantBpm = Math.round(60000 / averageInterval);
      
      if (updatedTaps.length >= 6) {
        setCalculatedBpm(instantBpm);
        setIsScanning(false);
      }
    }
  };

  const logHeartRateToDb = async () => {
    if (!calculatedBpm) return;
    const activeUserId = user?.user_id || user?.id || 1; 
    try {
      const response = await axios.post('http://localhost:5000/api/health/log', {
        user_id: activeUserId,
        metric_type: 'heart_rate', 
        metric_value: calculatedBpm
      });
      if (response.status === 201) {
        alert(`❤️ ${calculatedBpm} BPM logged successfully!`);
        fetchMetrics(activeUserId);
        setActivePage('dashboard');
      }
    } catch (error) {
      console.error("Error writing hardware BPM metric:", error);
    }
  };

  const fetchMetrics = async (userId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/health/logs/${userId}`);
      if (response.status === 200) {
        setLogs(response.data);
      }
    } catch (error) {
      console.error("Error fetching logs:", error);
    }
  };

  useEffect(() => {
    const activeId = user?.user_id || user?.user?.id || user?.id;
    if (activeId) {
      fetchMetrics(activeId);
    }
  }, [user]);

  const handleLogMetric = async (e) => {
    e.preventDefault();
    const parsedValue = parseInt(metricValue);
    if (isNaN(parsedValue) || parsedValue <= 0) {
      setMessage('❌ Value must be a valid number greater than 0.');
      return;
    }
    const activeUserId = user?.user_id || user?.id || 1; 
    try {
      const response = await axios.post('http://localhost:5000/api/health/log', {
        user_id: activeUserId,
        metric_type: metricType,
        metric_value: parsedValue
      });
      if (response.status === 201) {
        setMessage(`✅ ${metricType.toUpperCase()} recorded successfully!`);
        setMetricValue('');
        fetchMetrics(activeUserId); 
      }
    } catch (error) {
      console.error("Error logging metric:", error);
    }
  };

  const handleDeleteMetric = async (id) => {
    if (!id) return;
    try {
      await axios.delete(`http://localhost:5000/api/health/delete/${id}`);
      setLogs((prevLogs) => prevLogs.filter(log => (log.id || log.metric_id || log.id_metric) != id));
    } catch (error) {
      console.error("Error deleting log entry:", error);
    }
  };

  const isToday = (dateString) => {
    if (!dateString) return false;
    const logDate = new Date(dateString);
    const today = new Date();
    return logDate.getDate() === today.getDate() && logDate.getMonth() === today.getMonth() && logDate.getFullYear() === today.getFullYear();
  };

  // --- COMPUTE TODAY'S TOTALS / AVERAGES ---
  const todayLogs = logs.filter(log => isToday(log.logged_at));
  const totalWater = todayLogs.filter(log => log.metric_type === 'water').reduce((sum, log) => sum + Number(log.metric_value), 0);
  const totalSleep = todayLogs.filter(log => log.metric_type === 'sleep').reduce((sum, log) => sum + Number(log.metric_value), 0);
  const totalSteps = todayLogs.filter(log => log.metric_type === 'steps').reduce((sum, log) => sum + Number(log.metric_value), 0);
  
  const todayBpmLogs = todayLogs.filter(log => log.metric_type?.toLowerCase().includes('heart'));
  const avgHeartRate = todayBpmLogs.length > 0 
    ? Math.round(todayBpmLogs.reduce((sum, log) => sum + Number(log.metric_value), 0) / todayBpmLogs.length) 
    : 0;

  const getPast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); days.push(d);
    }
    return days;
  };
  const last7Days = getPast7Days();

  // --- HISTORICAL CHART DATA CALCULATOR ---
  const chartData = last7Days.map(date => {
    const dayLabel = date.toLocaleDateString([], { weekday: 'short' });
    const dateKey = date.toDateString();
    const dayLogs = logs.filter(log => 
      (log.metric_type?.toLowerCase() === activeChartTab.toLowerCase()) && 
      log.logged_at && 
      new Date(log.logged_at).toDateString() === dateKey
    );

    let dayValue = 0;
    if (activeChartTab === 'heart_rate') {
      dayValue = dayLogs.length > 0 
        ? Math.round(dayLogs.reduce((sum, log) => sum + Number(log.metric_value), 0) / dayLogs.length) 
        : 0;
    } else {
      dayValue = dayLogs.reduce((sum, log) => sum + Number(log.metric_value), 0);
    }

    return { label: dayLabel, value: dayValue };
  });

  const maxChartValue = Math.max(...chartData.map(d => d.value), 1);

  const calculateStreaks = () => {
    let waterStreak = 0, sleepStreak = 0, stepsStreak = 0;
    for (let i = last7Days.length - 1; i >= 0; i--) {
      const dateKey = last7Days[i].toDateString();
      const dayLogs = logs.filter(l => l.logged_at && new Date(l.logged_at).toDateString() === dateKey);
      const dayWater = dayLogs.filter(l => l.metric_type === 'water').reduce((s, l) => s + Number(l.metric_value), 0);
      const daySleep = dayLogs.filter(l => l.metric_type === 'sleep').reduce((s, l) => s + Number(l.metric_value), 0);
      const daySteps = dayLogs.filter(l => l.metric_type === 'steps').reduce((s, l) => s + Number(l.metric_value), 0);

      if (dayWater >= targets.water) waterStreak++; else if (i === last7Days.length - 1) waterStreak = 0;
      if (daySleep >= targets.sleep) sleepStreak++; else if (i === last7Days.length - 1) sleepStreak = 0;
      if (daySteps >= targets.steps) stepsStreak++; else if (i === last7Days.length - 1) stepsStreak = 0;
    }
    return { waterStreak, sleepStreak, stepsStreak };
  };
  const streaks = calculateStreaks();

  const lifetimeWater = logs.filter(l => l.metric_type === 'water').reduce((s, l) => s + Number(l.metric_value), 0);
  const lifetimeSleep = logs.filter(l => l.metric_type === 'sleep').reduce((s, l) => s + Number(l.metric_value), 0);
  const lifetimeSteps = logs.filter(l => l.metric_type === 'steps').reduce((s, l) => s + Number(l.metric_value), 0);

  const totalHrLogs = logs.filter(l => l.metric_type?.toLowerCase().includes('heart'));
  const lifetimeAvgHr = totalHrLogs.length > 0
    ? Math.round(totalHrLogs.reduce((s, l) => s + Number(l.metric_value), 0) / totalHrLogs.length)
    : 0;

  // Refactored colors for Heart Rate to distinguish visually from Steps
  const tabColors = { 
    water: '#6366f1', 
    sleep: '#10b981', 
    steps: '#f97316', 
    heart_rate: '#f43f5e' // Vibrant Crimson/Rose
  };

  return (
    <div style={{ minHeight: '100vh', background: colors.bg, color: colors.text, display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif', transition: 'background 0.3s, color 0.3s' }}>
      
      <style>{`
        @keyframes heartPulse {
          0% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.15); opacity: 1; filter: drop-shadow(0 0 6px #f43f5e); }
          100% { transform: scale(1); opacity: 0.9; }
        }
        @keyframes subtlePulse {
          0% { box-shadow: 0 0 0 0px rgba(244, 63, 94, 0.2); }
          70% { box-shadow: 0 0 0 8px rgba(244, 63, 94, 0); }
          100% { box-shadow: 0 0 0 0px rgba(244, 63, 94, 0); }
        }
        @keyframes scannerWave {
          0% { top: 0%; opacity: 0.8; }
          50% { top: 100%; opacity: 0.3; }
          100% { top: 0%; opacity: 0.8; }
        }
        .pulse-logo-dot {
          width: 8px;
          height: 8px;
          background-color: #f43f5e;
          border-radius: 50%;
          display: inline-block;
          animation: heartPulse 1.8s infinite ease-in-out;
        }
        .pulse-card-active {
          animation: subtlePulse 2.5s infinite ease-in-out;
        }
        .scanning-line {
          position: absolute;
          left: 0; width: 100%; height: 3px;
          background: #f43f5e;
          box-shadow: 0 0 10px #f43f5e;
          animation: scannerWave 2s infinite linear;
        }
      `}</style>
      
      {!user ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
          <Auth onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />
        </div>
      ) : (
        <>
          {/* --- TOP HEADER NAVIGATION PANEL --- */}
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: colors.panelBg, padding: '15px 40px', borderBottom: `1px solid ${colors.border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="pulse-logo-dot" />
                <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 'bold', letterSpacing: '-0.5px' }}>Pulse</h1>
              </div>
              
              <nav style={{ display: 'flex', gap: '8px' }}>
                {[
                  { id: 'dashboard', label: '📊 Dashboard' },
                  { id: 'biometrics', label: '❤️ Pulse Scanner' },
                  { id: 'analytics', label: '📈 Deep Trends' },
                  { id: 'notebook', label: '📝 Lab Notebook' },
                  { id: 'profile', label: '🧑 Account Profile' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => { setActivePage(tab.id); stopCameraScan(); }}
                    style={{
                      background: activePage === tab.id ? (theme === 'dark' ? '#27272a' : '#e4e4e7') : 'transparent',
                      color: activePage === tab.id ? colors.text : colors.textMuted,
                      border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500', fontSize: '13px', transition: 'all 0.2s'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <button 
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}`, padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}
              >
                {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
              </button>
              <button onClick={() => { setUser(null); stopCameraScan(); }} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>Logout</button>
            </div>
          </header>

          {/* --- DYNAMIC ROUTED VIEWPORT --- */}
          <div style={{ padding: '40px', flex: 1 }}>
            
            {/* ==================== PAGE 1: DASHBOARD VIEW ==================== */}
            {activePage === 'dashboard' && (
              <>
                {/* STREAK BANNER */}
                <div style={{ display: 'flex', gap: '15px', padding: '16px', background: theme === 'dark' ? '#27272a' : '#e4e4e7', borderRadius: '8px', marginBottom: '25px', border: `1px solid ${colors.border}`, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ fontSize: '20px' }}>🔥</div>
                  <div style={{ flex: 1 }}>
                    <h5 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>Weekly Consistency Tracking Badges</h5>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: colors.textMuted }}>Streaks calculate absolute milestones hit continuously across your 7-day canvas frame.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <span style={{ background: streaks.waterStreak > 0 ? '#312e81' : colors.panelBg, color: streaks.waterStreak > 0 ? '#a5b4fc' : colors.textMuted, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', border: `1px solid ${colors.border}` }}>💧 Hydration: {streaks.waterStreak}d</span>
                    <span style={{ background: streaks.sleepStreak > 0 ? '#064e3b' : colors.panelBg, color: streaks.sleepStreak > 0 ? '#a7f3d0' : colors.textMuted, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', border: `1px solid ${colors.border}` }}>🌙 Rest: {streaks.sleepStreak}d</span>
                    <span style={{ background: streaks.stepsStreak > 0 ? '#7c2d12' : colors.panelBg, color: streaks.stepsStreak > 0 ? '#fed7aa' : colors.textMuted, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', border: `1px solid ${colors.border}` }}>👣 Activity: {streaks.stepsStreak}d</span>
                  </div>
                </div>

                {/* CURRENT SUMMARY METRIC CARDS (Fixes image_cc06f7.png visual blending) */}
                <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1', minWidth: '200px', background: theme === 'dark' ? '#1e1b4b' : '#e0e7ff', border: `1px solid ${theme === 'dark' ? '#312e81' : '#c7d2fe'}`, padding: '20px', borderRadius: '10px' }}>
                    <p style={{ margin: 0, fontSize: '14px', color: tabColors.water, fontWeight: '600' }}>💧 Today's Water Intake</p>
                    <h2 style={{ margin: '10px 0 0 0', fontSize: '26px' }}>{totalWater} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>/ {targets.water} ml</span></h2>
                  </div>
                  <div style={{ flex: '1', minWidth: '200px', background: theme === 'dark' ? '#064e3b' : '#d1fae5', border: `1px solid ${theme === 'dark' ? '#065f46' : '#a7f3d0'}`, padding: '20px', borderRadius: '10px' }}>
                    <p style={{ margin: 0, fontSize: '14px', color: tabColors.sleep, fontWeight: '600' }}>🌙 Today's Sleep Duration</p>
                    <h2 style={{ margin: '10px 0 0 0', fontSize: '26px' }}>{totalSleep} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>/ {targets.sleep} hrs</span></h2>
                  </div>
                  <div style={{ flex: '1', minWidth: '200px', background: theme === 'dark' ? '#7c2d12' : '#ffedd5', border: `1px solid ${theme === 'dark' ? '#9a3412' : '#fed7aa'}`, padding: '20px', borderRadius: '10px' }}>
                    <p style={{ margin: 0, fontSize: '14px', color: tabColors.steps, fontWeight: '600' }}>👣 Today's Steps</p>
                    <h2 style={{ margin: '10px 0 0 0', fontSize: '26px' }}>{totalSteps.toLocaleString()} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>/ {targets.steps}</span></h2>
                  </div>
                  <div 
                    className={avgHeartRate > 0 ? "pulse-card-active" : ""} 
                    style={{ 
                      flex: '1', 
                      minWidth: '200px', 
                      background: theme === 'dark' ? '#1c1012' : '#fff1f2', 
                      border: `1px solid ${theme === 'dark' ? '#881337' : '#fecdd3'}`, 
                      padding: '20px', 
                      borderRadius: '10px', 
                      transition: 'all 0.3s' 
                    }}
                  >
                    <p style={{ margin: 0, fontSize: '14px', color: tabColors.heart_rate, fontWeight: '600' }}>❤️ Today's Avg Heart Rate</p>
                    <h2 style={{ margin: '10px 0 0 0', fontSize: '26px' }}>{avgHeartRate > 0 ? avgHeartRate : '--'} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>BPM</span></h2>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
                  {/* METRIC LOGGING BOX */}
                  <div style={{ background: colors.panelBg, padding: '24px', borderRadius: '8px', width: '350px', border: `1px solid ${colors.border}` }}>
                    <h4 style={{ marginTop: 0, marginBottom: '20px' }}>Log Daily Metric</h4>
                    <form onSubmit={handleLogMetric}>
                      <select value={metricType} onChange={(e) => setMetricType(e.target.value)} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', marginBottom: '15px' }}>
                        <option value="water">Water Intake (ml)</option>
                        <option value="sleep">Sleep (hours)</option>
                        <option value="steps">Steps Counter</option>
                        <option value="heart_rate">Heart Rate (BPM)</option>
                      </select>
                      
                      <input 
                        type="number" 
                        placeholder="Enter value..." 
                        value={metricValue} 
                        onChange={(e) => setMetricValue(e.target.value)} 
                        required 
                        min="1" 
                        style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box', marginBottom: '12px' }} 
                      />

                      {/* FAST-LOG PANEL */}
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                        {metricType === 'water' && (
                          <>
                            <button type="button" onClick={() => setMetricValue('250')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#6366f1', border: '1px solid #312e81', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>+250 ml</button>
                            <button type="button" onClick={() => setMetricValue('500')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#6366f1', border: '1px solid #312e81', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>+500 ml</button>
                          </>
                        )}
                        {metricType === 'sleep' && (
                          <>
                            <button type="button" onClick={() => setMetricValue('1')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#10b981', border: '1px solid #065f46', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>+1 hr</button>
                            <button type="button" onClick={() => setMetricValue('8')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#10b981', border: '1px solid #065f46', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>+8 hrs</button>
                          </>
                        )}
                        {metricType === 'steps' && (
                          <>
                            <button type="button" onClick={() => setMetricValue('1000')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#f97316', border: '1px solid #9a3412', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>+1k Steps</button>
                            <button type="button" onClick={() => setMetricValue('5000')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#f97316', border: '1px solid #9a3412', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>+5k Steps</button>
                          </>
                        )}
                        {metricType === 'heart_rate' && (
                          <>
                            <button type="button" onClick={() => setMetricValue('72')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#f43f5e', border: '1px solid #881337', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>72 BPM</button>
                            <button type="button" onClick={() => setMetricValue('80')} style={{ flex: 1, padding: '6px', background: colors.inputBg, color: '#f43f5e', border: '1px solid #881337', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>80 BPM</button>
                          </>
                        )}
                      </div>

                      <button type="submit" style={{ width: '100%', padding: '10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Save Record</button>
                    </form>
                    {message && <p style={{ marginTop: '15px', fontSize: '14px', color: message.includes('✅') ? '#4ade80' : '#f87171' }}>{message}</p>}
                  </div>

                  {/* RECENT TRACKING LOGS */}
                  <div style={{ flex: '1', background: colors.panelBg, padding: '24px', borderRadius: '8px', border: `1px solid ${colors.border}` }}>
                    <h4 style={{ marginTop: 0, marginBottom: '20px' }}>Recent Tracking Logs</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '250px', overflowY: 'auto' }}>
                      {logs.map(log => {
                        const rowId = log.id || log.metric_id || log.id_metric;
                        const isHr = log.metric_type?.toLowerCase().includes('heart');
                        return (
                          <div key={rowId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: colors.logRowBg, border: `1px solid ${colors.border}`, borderRadius: '6px' }}>
                            <div>
                              <span style={{ textTransform: 'capitalize', fontWeight: '500', marginRight: '10px', color: colors.text }}>{log.metric_type?.replace('_', ' ')}</span>
                              <span style={{ color: isHr ? '#f43f5e' : '#2563eb', fontWeight: 'bold' }}>
                                {log.metric_value} {log.metric_type === 'water' ? 'ml' : log.metric_type === 'sleep' ? 'hrs' : isHr ? 'BPM' : 'steps'}
                              </span>
                            </div>
                            
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <span style={{ background: colors.inputBg, color: colors.textMuted, fontSize: '11px', padding: '3px 8px', borderRadius: '4px', fontFamily: 'monospace', border: `1px solid ${colors.border}` }}>
                                {log.logged_at ? new Date(log.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                              </span>
                              <button onClick={() => handleDeleteMetric(rowId)} style={{ background: 'transparent', color: '#f87171', border: '1px solid #7f1d1d', padding: '3px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>Drop</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* HISTORICAL BAR CHART ROW */}
                <div style={{ background: colors.panelBg, padding: '24px', borderRadius: '8px', border: `1px solid ${colors.border}`, marginTop: '30px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h4 style={{ margin: 0 }}>7-Day Activity History</h4>
                    <div style={{ display: 'flex', background: colors.inputBg, padding: '4px', borderRadius: '8px' }}>
                      {['water', 'sleep', 'steps', 'heart_rate'].map(t => (
                        <button key={t} onClick={() => setActiveChartTab(t)} style={{ background: activeChartTab === t ? (theme === 'dark' ? '#27272a' : '#fff') : 'transparent', color: colors.text, border: 'none', padding: '4px 12px', borderRadius: '6px', cursor: 'pointer', labelTransform: 'capitalize', fontSize: '12px' }}>
                          {t === 'heart_rate' ? '❤️ Heart Rate' : t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', height: '140px', background: colors.inputBg, padding: '15px', borderRadius: '8px' }}>
                    {chartData.map((d, i) => (
                      <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                        <span style={{ fontSize: '11px', color: tabColors[activeChartTab] }}>{d.value}</span>
                        <div style={{ width: '24px', height: `${(d.value / maxChartValue) * 100}px`, background: tabColors[activeChartTab], borderRadius: '4px 4px 0 0', minHeight: '4px' }} />
                        <span style={{ fontSize: '12px', color: colors.textMuted, marginTop: '8px' }}>{d.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ==================== PAGE 2: BIOMETRIC PULSE SCANNER ==================== */}
            {activePage === 'biometrics' && (
              <div style={{ background: colors.panelBg, padding: '30px', borderRadius: '12px', border: `1px solid ${colors.border}`, maxWidth: '650px', margin: '0 auto' }}>
                <h3 style={{ marginTop: 0 }}>❤️ Mobile Pulse Biometric Engine</h3>
                <p style={{ color: colors.textMuted }}>Measure your cardiovascular heart rate directly via smartphone capabilities.</p>

                <div style={{ display: 'flex', background: colors.inputBg, padding: '4px', borderRadius: '8px', marginBottom: '25px' }}>
                  <button 
                    onClick={() => { setScanMethod('camera'); stopCameraScan(); setCalculatedBpm(null); }}
                    style={{ flex: 1, background: scanMethod === 'camera' ? '#f43f5e' : 'transparent', color: scanMethod === 'camera' ? '#fff' : colors.text, border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}
                  >
                    📷 Camera PPG Lens Scan
                  </button>
                  <button 
                    onClick={() => { setScanMethod('tap'); stopCameraScan(); setCalculatedBpm(null); }}
                    style={{ flex: 1, background: scanMethod === 'tap' ? '#f43f5e' : 'transparent', color: scanMethod === 'tap' ? '#fff' : colors.text, border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}
                  >
                    📳 Fallback: Haptic Rhythm Tap
                  </button>
                </div>

                {scanMethod === 'camera' ? (
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ position: 'relative', width: '160px', height: '160px', borderRadius: '50%', background: '#000', margin: '0 auto 20px auto', overflow: 'hidden', border: '4px solid #f43f5e', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isScanning ? 0.7 : 0.2 }} />
                      {isScanning && <div className="scanning-line" />}
                      {!isScanning && <span style={{ position: 'absolute', color: '#f43f5e', fontSize: '32px' }}>❤️</span>}
                    </div>

                    {isScanning && (
                      <div style={{ width: '80%', background: colors.inputBg, height: '8px', borderRadius: '4px', margin: '0 auto 15px auto', overflow: 'hidden' }}>
                        <div style={{ width: `${scanProgress}%`, height: '100%', background: '#f43f5e', transition: 'width 0.2s' }} />
                      </div>
                    )}

                    {!isScanning && !calculatedBpm && (
                      <button onClick={startCameraScan} style={{ padding: '12px 24px', background: '#f43f5e', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Start Scan Hardware</button>
                    )}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <button 
                      onClick={handleManualTap} 
                      style={{ width: '140px', height: '140px', borderRadius: '50%', background: isScanning ? '#881337' : colors.inputBg, border: `3px dashed #f43f5e`, color: colors.text, fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', outline: 'none', margin: '0 auto 20px auto', display: 'block' }}
                    >
                      {isScanning ? 'TAP RHYTHM!' : 'TAP HERE TO START'}
                    </button>
                    <p style={{ fontSize: '12px', color: colors.textMuted }}>Tap continuously in alignment with your physical pulse node. (Minimum 6 taps required)</p>
                  </div>
                )}

                {calculatedBpm && (
                  <div style={{ marginTop: '20px', padding: '20px', background: colors.inputBg, borderRadius: '8px', textAlign: 'center', border: `1px solid ${colors.border}` }}>
                    <h4 style={{ margin: '0 0 10px 0', color: colors.textMuted }}>Calculated Heart Rate Metric</h4>
                    <h2 style={{ margin: 0, fontSize: '36px', color: '#f43f5e' }}>{calculatedBpm} <span style={{ fontSize: '16px', color: colors.text }}>BPM</span></h2>
                    <button onClick={logHeartRateToDb} style={{ marginTop: '15px', padding: '10px 20px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Commit Value to Database</button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== PAGE 3: DEEP TRENDS ANALYTICS (Fixes image_cc0639.png layout missing Heart Rate) ==================== */}
            {activePage === 'analytics' && (
              <div style={{ background: colors.panelBg, padding: '30px', borderRadius: '12px', border: `1px solid ${colors.border}` }}>
                <h3 style={{ marginTop: 0 }}>📊 Lifetime Aggregate Trends</h3>
                <p style={{ color: colors.textMuted, marginBottom: '25px' }}>Consolidated analytics running metrics tracking calculations since database deployment.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span>💧 Cumulative Water Consumption</span>
                      <strong>{lifetimeWater.toLocaleString()} ml</strong>
                    </div>
                    <div style={{ height: '12px', background: colors.inputBg, borderRadius: '6px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min((lifetimeWater / 50000) * 100, 100)}%`, height: '100%', background: tabColors.water }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span>🌙 Cumulative Rest Logged</span>
                      <strong>{lifetimeSleep.toLocaleString()} hours</strong>
                    </div>
                    <div style={{ height: '12px', background: colors.inputBg, borderRadius: '6px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min((lifetimeSleep / 200) * 100, 100)}%`, height: '100%', background: tabColors.sleep }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span>👣 Total Footsteps Accounted</span>
                      <strong>{lifetimeSteps.toLocaleString()} steps</strong>
                    </div>
                    <div style={{ height: '12px', background: colors.inputBg, borderRadius: '6px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min((lifetimeSteps / 150000) * 100, 100)}%`, height: '100%', background: tabColors.steps }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span>❤️ Historical Running Heart Rate Average</span>
                      <strong>{lifetimeAvgHr > 0 ? lifetimeAvgHr : '--'} BPM</strong>
                    </div>
                    <div style={{ height: '12px', background: colors.inputBg, borderRadius: '6px', overflow: 'hidden' }}>
                      <div style={{ width: `${lifetimeAvgHr > 0 ? Math.min((lifetimeAvgHr / 150) * 100, 100) : 0}%`, height: '100%', background: tabColors.heart_rate }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== PAGE 4: ACADEMIC LAB NOTEBOOK ==================== */}
            {activePage === 'notebook' && (
              <div style={{ background: colors.panelBg, padding: '30px', borderRadius: '12px', border: `1px solid ${colors.border}` }}>
                <h3 style={{ marginTop: 0 }}>📝 Lab Engineering Notebook</h3>
                <p style={{ color: colors.textMuted }}>Professional sandbox console context area intended for local software architecture design notes.</p>
                <textarea 
                  value={notebookNotes} 
                  onChange={(e) => setNotebookNotes(e.target.value)} 
                  style={{ width: '100%', height: '350px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '8px', padding: '15px', fontFamily: 'monospace', boxSizing: 'border-box', fontSize: '13px', lineHeight: '1.6' }} 
                />
              </div>
            )}

            {/* ==================== PAGE 5: ACCOUNT PROFILE & CONFIG (Fixes image_cc069a.png goal target config parameters) ==================== */}
            {activePage === 'profile' && (
              <div style={{ background: colors.panelBg, padding: '30px', borderRadius: '12px', border: `1px solid ${colors.border}`, maxWidth: '600px', margin: '0 auto' }}>
                <h3 style={{ marginTop: 0 }}>🎓 Academic Profile & Target Configurations</h3>
                <p style={{ color: colors.textMuted, marginBottom: '25px' }}>Manage identity metadata variables and progress targets below.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Student Identity Full Name:</label>
                    <input type="text" value={tempProfile.fullName} onChange={(e) => setTempProfile({...tempProfile, fullName: e.target.value})} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Roll Identification Code Key:</label>
                    <input type="text" value={tempProfile.studentId} onChange={(e) => setTempProfile({...tempProfile, studentId: e.target.value})} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Enrolled Institute Portal:</label>
                    <input type="text" value={tempProfile.university} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.textMuted, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} disabled />
                  </div>

                  <hr style={{ border: 'none', height: '1px', background: colors.border, margin: '15px 0' }} />

                  <div style={{ display: 'flex', gap: '15px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Water Target (ml):</label>
                      <input type="number" value={targets.water} onChange={(e) => setTargets({...targets, water: parseInt(e.target.value) || 0})} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Sleep Target (hrs):</label>
                      <input type="number" value={targets.sleep} onChange={(e) => setTargets({...targets, sleep: parseInt(e.target.value) || 0})} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '15px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Steps Target:</label>
                      <input type="number" value={targets.steps} onChange={(e) => setTargets({...targets, steps: parseInt(e.target.value) || 0})} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: colors.textMuted }}>Target Heart Rate (BPM):</label>
                      <input type="number" value={targets.heart_rate || 75} onChange={(e) => setTargets({...targets, heart_rate: parseInt(e.target.value) || 0})} style={{ width: '100%', padding: '10px', background: colors.inputBg, color: colors.text, border: `1px solid ${colors.border}`, borderRadius: '6px', boxSizing: 'border-box' }} />
                    </div>
                  </div>

                  <button 
                    onClick={() => {
                      setProfileData({ ...tempProfile });
                      alert('ℹ️ Identity profile changes synchronized!');
                    }} 
                    style={{ marginTop: '15px', padding: '12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    Apply Details
                  </button>
                </div>
              </div>
            )}

          </div>
        </>
      )}
    </div>
  );
}

export default App;