import { useState, useEffect } from 'react';
import { getSchedule, randomizeSchedule, updateScheduleSlot } from '../data/api';
import './Schedule.css';

const SLOT_NAMES = { 1: 'Morning', 2: 'Midday', 3: 'Evening' };

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const toMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + toMonday);
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function buildEmptyDays(weekStart) {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    return { date, dayName: dayNames[new Date(date + 'T12:00:00').getDay()], slots: { 1: '—', 2: '—', 3: '—' } };
  });
}

export default function Schedule() {
  const [schedule, setSchedule] = useState(null);
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()));
  const [audience, setAudience] = useState('all');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    getSchedule(weekStart)
      .then((data) => {
        setSchedule(data);
        setError('');
      })
      .catch((err) => {
        setError(err.message || 'Failed to load schedule');
        setSchedule({ weekStart, days: buildEmptyDays(weekStart) });
      });
  }, [weekStart]);

  const handleRandomize = () => {
    setError('');
    randomizeSchedule(weekStart)
      .then(() => getSchedule(weekStart))
      .then(setSchedule)
      .catch((err) => setError(err.message));
  };

  const handleSlotEdit = (date, slot, currentTime) => {
    let defaultTime = '09:00';
    if (currentTime && /^\d+:\d+\s*[AP]M$/i.test(currentTime)) {
      const m = currentTime.match(/^(\d+):(\d+)\s*([AP]M)$/i);
      if (m) {
        let hour = parseInt(m[1], 10);
        if (m[3].toUpperCase() === 'PM' && hour < 12) hour += 12;
        if (m[3].toUpperCase() === 'AM' && hour === 12) hour = 0;
        defaultTime = String(hour).padStart(2, '0') + ':' + m[2];
      }
    }
    const newTime = window.prompt('Enter time (HH:MM, 24h):', defaultTime);
    if (newTime) {
      const timeStr = newTime.includes(':') ? newTime : newTime + ':00';
      updateScheduleSlot(date, slot, timeStr)
        .then(() => getSchedule(weekStart))
        .then(setSchedule)
        .catch((err) => setError(err.message));
    }
    setEditing(null);
  };

  const handlePrevWeek = () => setWeekStart(addDays(weekStart, -7));
  const handleNextWeek = () => setWeekStart(addDays(weekStart, 7));

  if (!schedule) return <div className="schedule-page"><p className="loading">Loading...</p></div>;

  const days = schedule.days?.length ? schedule.days : buildEmptyDays(weekStart);
  const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

  return (
    <div className="schedule-page">
      <div className="schedule-header">
        <h1 className="page-title">Schedule</h1>
        <div className="schedule-controls">
          <label className="audience-label">
            Sort Audience:
            <select value={audience} onChange={(e) => setAudience(e.target.value)} className="audience-select">
              <option value="all">all</option>
            </select>
          </label>
        </div>
      </div>

      <div className="week-nav">
        <button type="button" className="week-btn" onClick={handlePrevWeek}>← Prev</button>
        <span className="week-label">
          {days[0]?.date && new Date(days[0].date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' })}{' '}
          {days[0]?.date?.slice(8)} – {days[6]?.date?.slice(8)}
        </span>
        <button type="button" className="week-btn" onClick={handleNextWeek}>Next →</button>
      </div>

      {error && <p className="schedule-error">{error}</p>}

      <div className="schedule-grid">
        <div className="schedule-row header-row">
          <div className="schedule-cell day-cell"></div>
          {days.map((day) => (
            <div key={day.date} className="schedule-cell day-header">
              <div className="day-name">{dayNames[new Date(day.date + 'T12:00:00').getDay()] || day.dayName}</div>
              <div className="day-date">{day.date.slice(8)}</div>
            </div>
          ))}
        </div>
        {[1, 2, 3].map((slot) => (
          <div key={slot} className="schedule-row">
            <div className="schedule-cell slot-label">{SLOT_NAMES[slot]}</div>
            {days.map((day) => (
              <div key={day.date} className="schedule-cell slot-cell">
                <button
                  type="button"
                  className={`slot-btn ${editing?.date === day.date && editing?.slot === slot ? 'editing' : ''}`}
                  onClick={() => handleSlotEdit(day.date, slot, day.slots[slot])}
                >
                  {day.slots[slot] || '—'}
                </button>
                <button
                  type="button"
                  className="slot-menu"
                  onClick={() => handleSlotEdit(day.date, slot, day.slots[slot])}
                  aria-label="Options"
                >
                  ⋯
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="schedule-actions">
        <button type="button" className="btn-edit" onClick={() => setEditing(editing ? null : {})}>
          Edit
        </button>
        <button type="button" className="btn-randomize" onClick={handleRandomize}>
          Randomize Schedule
        </button>
      </div>
    </div>
  );
}
