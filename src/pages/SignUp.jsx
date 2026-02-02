import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { signup } from '../data/api';
import './SignUp.css';

export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isOrthodontist, setIsOrthodontist] = useState(false);
  const [practiceCode, setPracticeCode] = useState('');
  const [error, setError] = useState('');
  const { setUserFromSignup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await signup({
      name,
      email,
      phone,
      password,
      isOrthodontist,
      practiceCode,
    });
    if (result.ok) {
      setUserFromSignup(result.orthodontist);
      navigate('/', { replace: true });
    } else {
      setError(result.error || 'Sign up failed');
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <h1 className="signup-logo">
          <img src="/BANDZLOGO.jpg" alt="BANDZ" className="bandz-logo" />
        </h1>
        <p className="signup-subtitle">Create your orthodontist account</p>
        <form onSubmit={handleSubmit} className="signup-form">
          <label>
            <span className="label-text">Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Jane Smith"
              required
              autoComplete="name"
            />
          </label>
          <label>
            <span className="label-text">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dr.smith@example.com"
              required
              autoComplete="email"
            />
          </label>
          <label>
            <span className="label-text">Phone</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 123-4567"
              autoComplete="tel"
            />
          </label>
          <label>
            <span className="label-text">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={isOrthodontist}
              onChange={(e) => setIsOrthodontist(e.target.checked)}
              required
            />
            <span>I am an orthodontist</span>
          </label>
          <label>
            <span className="label-text">Practice code</span>
            <input
              type="text"
              value={practiceCode}
              onChange={(e) => setPracticeCode(e.target.value.toUpperCase())}
              placeholder="e.g. SMITH or SMITH123"
              required
              minLength={3}
              maxLength={20}
            />
            <span className="field-hint">Patients will use this code to join your practice</span>
          </label>
          {error && <p className="signup-error">{error}</p>}
          <button type="submit" className="signup-btn">
            Sign up
          </button>
        </form>
        <p className="signup-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
