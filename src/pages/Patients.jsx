import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardPatientList } from '../data/api';
import './Patients.css';

export default function Patients() {
  const [patientList, setPatientList] = useState([]);

  useEffect(() => {
    getDashboardPatientList().then((p) => setPatientList(p || []));
  }, []);

  return (
    <div className="patients-page">
      <h1 className="page-title">Patients</h1>
      <p className="page-subtitle">List of patients. Click a name for profile, or Review to mark photos.</p>
      <div className="table-wrap">
        <table className="patients-table">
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
                  <Link to={`/patients/${p.id}/review`} className="btn-review">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
