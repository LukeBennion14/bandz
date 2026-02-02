import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPracticeReport, getPatientDailyBreakdown, getPatientById } from '../data/api';
import './Reports.css';

export default function Reports() {
  const [days, setDays] = useState(7);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [practiceRows, setPracticeRows] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [dailyBreakdown, setDailyBreakdown] = useState([]);

  useEffect(() => {
    getPracticeReport(days).then(setPracticeRows);
  }, [days]);

  useEffect(() => {
    if (!selectedPatientId) {
      setSelectedPatient(null);
      setDailyBreakdown([]);
      return;
    }
    getPatientById(selectedPatientId).then(setSelectedPatient);
    getPatientDailyBreakdown(selectedPatientId, 14).then(setDailyBreakdown);
  }, [selectedPatientId]);

  return (
    <div className="reports-page">
      <h1 className="page-title">Analytics / Reports</h1>
      <p className="page-subtitle">Practice and patient metrics. No fancy charts—just useful numbers.</p>

      <section className="report-section">
        <h2 className="section-title">Practice report</h2>
        <div className="filter-row">
          <label>
            <span className="filter-label">Period</span>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="filter-select">
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Compliance %</th>
                <th>On-time %</th>
                <th>Missing</th>
              </tr>
            </thead>
            <tbody>
              {practiceRows.map((p) => (
                <tr
                  key={p.id}
                  className={selectedPatientId === p.id ? 'selected' : ''}
                  onClick={() => setSelectedPatientId(selectedPatientId === p.id ? null : p.id)}
                >
                  <td>
                    <Link to={`/patients/${p.id}`} className="patient-link" onClick={(e) => e.stopPropagation()}>
                      {p.name}
                    </Link>
                  </td>
                  <td>{p.compliancePct}%</td>
                  <td>{p.onTimePct}%</td>
                  <td>{p.missingCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedPatient && (
        <section className="report-section patient-detail">
          <h2 className="section-title">Patient: {selectedPatient.name}</h2>
          <div className="summary-cards">
            <div className="summary-card">
              <span className="card-label">Last 7 days</span>
              <span className="card-value">Compliance: {selectedPatient.last7.compliancePct}%</span>
              <span className="card-value">On-time: {selectedPatient.last7.onTimePct}%</span>
            </div>
            <div className="summary-card">
              <span className="card-label">Last 30 days</span>
              <span className="card-value">Compliance: {selectedPatient.last30.compliancePct}%</span>
              <span className="card-value">On-time: {selectedPatient.last30.onTimePct}%</span>
            </div>
          </div>
          <h3 className="subsection-title">Daily breakdown (last 14 days)</h3>
          <div className="table-wrap">
            <table className="reports-table daily-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Morning</th>
                  <th>Midday</th>
                  <th>Evening</th>
                </tr>
              </thead>
              <tbody>
                {dailyBreakdown.map(({ date, slots }) => (
                  <tr key={date}>
                    <td>{date}</td>
                    {[1, 2, 3].map((slot) => {
                      const s = slots.find((sl) => sl.slot === slot);
                      const sub = s?.submission;
                      const onTime = sub?.is_on_time;
                      const band = sub?.band_present;
                      let cell = '—';
                      if (sub) {
                        cell = `${onTime ? '✓' : 'late'} / ${band === true ? 'band ✓' : band === false ? 'no' : '?'}`;
                      } else {
                        cell = 'missing';
                      }
                      return <td key={slot} className="daily-cell">{cell}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
