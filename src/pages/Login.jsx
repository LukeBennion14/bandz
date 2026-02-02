import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (await login(email, password)) {
      navigate(from, { replace: true });
    } else {
      setError('Invalid email or password.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-logo">
          <img src="/BANDZLOGO.jpg" alt="BANDZ" className="bandz-logo" />
        </h1>
        <p className="login-subtitle">Orthodontist dashboard</p>
        <form onSubmit={handleSubmit} className="login-form">
          <label>
            <span className="label-text">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dr.bennion@bandz.demo"
              required
              autoComplete="email"
            />
          </label>
          <label>
            <span className="label-text">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="demo"
              required
              autoComplete="current-password"
            />
          </label>
          {error && <p className="login-error">{error}</p>}
          <button type="submit" className="login-btn">Log in</button>
        </form>
        <p className="login-footer">
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
        <p className="login-hint">Demo: dr.bennion@bandz.demo / demo</p>
      </div>
    </div>
  );
}
