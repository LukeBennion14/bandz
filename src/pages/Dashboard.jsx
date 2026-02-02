import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats, getDashboardPatientList } from '../data/api';
import './Dashboard.css';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [patientList, setPatientList] = useState([]);

  useEffect(() => {
    Promise.all([getDashboardStats(), getDashboardPatientList()])
      .then(([s, p]) => {
        setStats(s);
        setPatientList(Array.isArray(p) ? p : []);
      })
      .catch((err) => {
        setStats({ error: err.message || 'Failed to load dashboard' });
      });
  }, []);

  if (!stats) return <div className="dashboard"><p className="loading">Loading...</p></div>;
  if (stats.error) return <div className="dashboard"><p className="loading error">{stats.error}</p></div>;

  return (
    <div className="dashboard">
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Quick snapshot of practice and who needs attention.</p>

      <div className="dashboard-tiles">
        <div className="tile">
          <span className="tile-label">Patients monitored</span>
          <span className="tile-value">{stats.patientsMonitored}</span>
        </div>
        <div className="tile">
          <span className="tile-label">Compliance %</span>
          <span className="tile-value">{stats.compliancePct}%</span>
          <span className="tile-hint">band confirmed ÷ total reviewed</span>
        </div>
        <div className="tile">
          <span className="tile-label">On-time %</span>
          <span className="tile-value">{stats.onTimePct}%</span>
          <span className="tile-hint">within 5 min ÷ total received</span>
        </div>
        <div className="tile">
          <span className="tile-label">Unreviewed photos</span>
          <span className="tile-value">{stats.unreviewedCount}</span>
        </div>
        <div className="tile tile-flag">
          <span className="tile-label">Patients flagged</span>
          <span className="tile-value">{stats.patientsFlagged}</span>
          <span className="tile-hint">low compliance or missing photos</span>
        </div>
      </div>

      <section className="dashboard-table-section">
        <h2 className="section-title">Patients</h2>
        {patientList.length === 0 ? (
          <p className="empty-state">No patients yet. Share your practice code with patients so they can join.</p>
        ) : (
        <div className="table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Today</th>
                <th>Unreviewed</th>
                <th>On-time today</th>
                <th>Last 7-day compliance</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {patientList.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/patients/${p.id}`} className="patient-link">
                      {p.name}
                    </Link>
                  </td>
                  <td>
                    <span className="today-badge">{p.todayReceived}/{p.todayExpected}</span>
                  </td>
                  <td>{p.unreviewedCount}</td>
                  <td>{p.todayOnTime}/{p.todayReceived || '-'}</td>
                  <td>{p.last7CompliancePct}%</td>
                  <td>
                    <Link
                      to={`/patients/${p.id}/review`}
                      className="btn-review"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </div>
  );
}
