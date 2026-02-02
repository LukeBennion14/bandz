import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  getPatientById,
  getReviewData,
  setBandPresent,
  markAllReviewedForPatientAndDate,
  getDashboardPatientList,
} from '../data/api';
import './Review.css';

function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function Review() {
  const { patientId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const dateParam = searchParams.get('date');
  const today = new Date().toISOString().slice(0, 10);
  const [reviewDate, setReviewDate] = useState(dateParam || today);
  const [patient, setPatient] = useState(null);
  const [slots, setSlots] = useState([]);
  const [patientList, setPatientList] = useState([]);

  useEffect(() => {
    getPatientById(patientId).then(setPatient);
    getDashboardPatientList().then((list) => setPatientList(list || []));
  }, [patientId]);

  useEffect(() => {
    getReviewData(patientId, reviewDate).then((data) => setSlots(data.slots || []));
  }, [patientId, reviewDate]);

  const handleBandPresent = (dailyPromptId, value) => {
    setBandPresent(dailyPromptId, value).then(() => {
      getReviewData(patientId, reviewDate).then((data) => setSlots(data.slots || []));
    });
  };

  const handleMarkAllReviewed = () => {
    markAllReviewedForPatientAndDate(patientId, reviewDate).then(() => {
      getReviewData(patientId, reviewDate).then((data) => setSlots(data.slots || []));
    });
  };

  const handleNextPatient = () => {
    if (nextPatient) navigate(`/patients/${nextPatient.id}/review?date=${reviewDate}`);
  };

  const handleDateChange = (e) => {
    const d = e.target.value;
    setReviewDate(d);
    setSearchParams({ date: d });
  };

  if (patient === null) return <div><p className="loading">Loading...</p></div>;
  if (!patient) {
    return (
      <div>
        <p>Patient not found.</p>
        <Link to="/">Dashboard</Link>
      </div>
    );
  }

  const nextPatient = patientList.findIndex((p) => p.id === patientId) >= 0 &&
    patientList.findIndex((p) => p.id === patientId) < patientList.length - 1
    ? patientList[patientList.findIndex((p) => p.id === patientId) + 1]
    : null;

  return (
    <div className="review-page">
      <div className="review-header">
        <div className="review-header-left">
          <Link to={`/patients/${patientId}`} className="back-link">← {patient.name}</Link>
          <label className="date-picker-label">
            <span className="date-label-text">Date</span>
            <input
              type="date"
              value={reviewDate}
              onChange={handleDateChange}
              className="date-input"
            />
          </label>
        </div>
        <div className="review-actions">
          <button type="button" className="btn-secondary" onClick={handleMarkAllReviewed}>
            Mark all reviewed
          </button>
          {nextPatient && (
            <button type="button" className="btn-primary" onClick={handleNextPatient}>
              Next patient →
            </button>
          )}
        </div>
      </div>

      <div className="review-slots">
        {slots.map(({ slot, slotName, prompt, submission }) => {
          const bandPresent = submission?.band_present;
          return (
            <div key={slot} className="slot-card">
              <h3 className="slot-title">{slotName}</h3>

              <div className="slot-photo">
                {submission?.image_url ? (
                  <img src={submission.image_url} alt={`${slotName} submission`} />
                ) : (
                  <div className="photo-placeholder">
                    {submission ? 'Photo received' : 'Missing'}
                  </div>
                )}
              </div>

              <div className="slot-meta">
                {submission ? (
                  <>
                    <span className="slot-time">Received: {formatTime(submission.submitted_at)}</span>
                    <span className={`badge ${submission.is_on_time ? 'badge-ontime' : 'badge-late'}`}>
                      {submission.is_on_time ? 'On-time' : 'Late'}
                    </span>
                  </>
                ) : (
                  <span className="slot-missing">No submission</span>
                )}
              </div>

              <div className="slot-review">
                <span className="review-label">Rubber band present?</span>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${bandPresent === true ? 'active' : ''}`}
                    onClick={() => prompt && handleBandPresent(prompt.id, true)}
                    aria-pressed={bandPresent === true}
                  >
                    ✅ Yes
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${bandPresent === false ? 'active' : ''}`}
                    onClick={() => prompt && handleBandPresent(prompt.id, false)}
                    aria-pressed={bandPresent === false}
                  >
                    ❌ No
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
