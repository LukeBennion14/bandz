import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPatientById } from '../data/api';
import { practice } from '../data/mockData';
import './PatientProfile.css';

export default function PatientProfile() {
  const { patientId } = useParams();
  const [patient, setPatient] = useState(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('active');

  useEffect(() => {
    getPatientById(patientId).then((p) => {
      setPatient(p);
      if (p) {
        setNotes(p.notes ?? '');
        setStatus(p.status ?? 'active');
      }
    });
  }, [patientId]);

  if (patient === null) return <div><p className="loading">Loading...</p></div>;
  if (!patient) {
    return (
      <div>
        <p>Patient not found.</p>
        <Link to="/">Back to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="patient-profile">
      <div className="profile-header">
        <div className="profile-avatar" aria-hidden />
        <div className="profile-info">
          <h1 className="profile-name">{patient.name}</h1>
          <p className="profile-practice">{practice.name}</p>
          <div className="profile-meta">
            {patient.start_date && <span>Start date: {patient.start_date}</span>}
            {patient.dob && <span>DOB: {patient.dob}</span>}
          </div>
          <div className="profile-status-row">
            <span className="status-label">Status:</span>
            <button
              type="button"
              className={`status-toggle ${status}`}
              onClick={() => setStatus(status === 'active' ? 'paused' : 'active')}
              aria-pressed={status === 'active'}
            >
              {status === 'active' ? 'Active' : 'Paused'}
            </button>
          </div>
        </div>
        <Link to={`/patients/${patient.id}/review`} className="btn-review-main">
          Review photos
        </Link>
      </div>

      <div className="profile-notes">
        <label>
          <span className="notes-label">Orthodontist notes</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Quick notes about this patient..."
            rows={3}
            className="notes-input"
          />
        </label>
      </div>

      <section className="profile-summary">
        <h2 className="section-title">Performance summary</h2>
        <div className="summary-cards">
          <div className="summary-card">
            <span className="card-label">Last 7 days</span>
            <span className="card-value">Compliance: {patient.last7.compliancePct}%</span>
            <span className="card-value">On-time: {patient.last7.onTimePct}%</span>
          </div>
          <div className="summary-card">
            <span className="card-label">Last 30 days</span>
            <span className="card-value">Compliance: {patient.last30.compliancePct}%</span>
            <span className="card-value">On-time: {patient.last30.onTimePct}%</span>
          </div>
          <div className="summary-card">
            <span className="card-label">Missing submissions</span>
            <span className="card-value">{patient.last30.missingCount}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
