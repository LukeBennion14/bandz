import { PHOTO_WINDOWS, ON_TIME_THRESHOLD_MINUTES } from '../data/mockData';
import './Settings.css';

export default function Settings() {
  return (
    <div className="settings-page">
      <h1 className="page-title">Settings</h1>
      <p className="page-subtitle">MVP: time windows and on-time threshold are read-only.</p>

      <section className="settings-section">
        <h2 className="section-title">Photo windows</h2>
        <p className="settings-hint">Notification times are randomized within these windows (hard-coded for MVP).</p>
        <ul className="settings-list">
          <li>
            <span className="setting-label">Morning</span>
            <span className="setting-value">Random between {PHOTO_WINDOWS.morning}</span>
          </li>
          <li>
            <span className="setting-label">Midday</span>
            <span className="setting-value">Random between {PHOTO_WINDOWS.midday}</span>
          </li>
          <li>
            <span className="setting-label">Evening</span>
            <span className="setting-value">Random between {PHOTO_WINDOWS.evening}</span>
          </li>
        </ul>
      </section>

      <section className="settings-section">
        <h2 className="section-title">On-time threshold</h2>
        <p className="settings-hint">A submission counts as on-time if received within this many minutes of the notification.</p>
        <div className="setting-row">
          <span className="setting-label">Threshold</span>
          <span className="setting-value">{ON_TIME_THRESHOLD_MINUTES} minutes</span>
        </div>
      </section>
    </div>
  );
}
