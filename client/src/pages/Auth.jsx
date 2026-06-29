import React, { useState } from 'react';
import { authAPI } from '../services/api';

function Auth({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      if (isLogin) {
        const res = await authAPI.login({ email: formData.email, password: formData.password });
        setMessage('Login successful!');
        onLoginSuccess(res.data.user);
      } else {
        await authAPI.signup(formData);
        setMessage('Registration successful! Please log in.');
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication error. Please check your inputs.');
    }
  };

  return (
    <div style={{
      background: '#18181b',
      padding: '40px',
      borderRadius: '12px',
      width: '100%',
      maxWidth: '400px',
      border: '1px solid #27272a',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)'
    }}>
      
      <h2 style={{ margin: '0 0 8px 0', fontSize: '28px', fontWeight: 'bold', color: '#fff', letterSpacing: '-0.5px' }}>
        {isLogin ? 'Sign in to Pulse' : 'Create an Account'}
      </h2>
      <p style={{ margin: '0 0 28px 0', color: '#a1a1aa', fontSize: '14px' }}>
        {isLogin ? 'Enter your details below to access your workspace' : 'Fill in the fields below to get started'}
      </p>

      <form onSubmit={handleSubmit}>
        {/* Username Field - Only visible during Sign Up */}
        {!isLogin && (
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
              Username
            </label>
            <input 
              type="text" 
              name="username"
              placeholder="your_username" 
              value={formData.username}
              onChange={handleChange}
              required
              style={{
                width: '100%', padding: '12px', background: '#09090b', color: '#fff',
                border: '1px solid #27272a', borderRadius: '8px', boxSizing: 'border-box',
                fontSize: '15px', outline: 'none', transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#27272a'}
            />
          </div>
        )}

        {/* Email Field */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
            Email Address
          </label>
          <input 
            type="email" 
            name="email"
            placeholder="name@example.com" 
            value={formData.email}
            onChange={handleChange}
            required
            style={{
              width: '100%', padding: '12px', background: '#09090b', color: '#fff',
              border: '1px solid #27272a', borderRadius: '8px', boxSizing: 'border-box',
              fontSize: '15px', outline: 'none', transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#27272a'}
          />
        </div>

        {/* Password Field */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
            Password
          </label>
          <input 
            type="password" 
            name="password"
            placeholder="••••••••" 
            value={formData.password}
            onChange={handleChange}
            required
            style={{
              width: '100%', padding: '12px', background: '#09090b', color: '#fff',
              border: '1px solid #27272a', borderRadius: '8px', boxSizing: 'border-box',
              fontSize: '15px', outline: 'none', transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#27272a'}
          />
        </div>

        {/* Submit Button */}
        <button 
          type="submit" 
          style={{
            width: '100%', padding: '12px', background: '#2563eb', color: '#fff',
            border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '15px',
            cursor: 'pointer', transition: 'background 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
          onMouseLeave={(e) => e.target.style.background = '#2563eb'}
        >
          {isLogin ? 'Sign In' : 'Sign Up'}
        </button>
      </form>

      {/* Success/Error Alerts */}
      {message && <p style={{ marginTop: '15px', marginBottom: 0, fontSize: '14px', color: '#4ade80', textAlign: 'center' }}>{message}</p>}
      {error && <p style={{ marginTop: '15px', marginBottom: 0, fontSize: '14px', color: '#f87171', textAlign: 'center' }}>{error}</p>}

      {/* Footer Link toggling between Login and Sign Up views */}
      <p style={{ marginTop: '24px', marginBottom: 0, textAlign: 'center', color: '#a1a1aa', fontSize: '14px' }}>
        {isLogin ? "New to Pulse? " : "Already have an account? "}
        <span 
          onClick={() => {
            setIsLogin(!isLogin);
            setMessage('');
            setError('');
          }}
          style={{ color: '#3b82f6', cursor: 'pointer', fontWeight: '500' }}
          onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
          onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
        >
          {isLogin ? 'Sign Up' : 'Sign In'}
        </span>
      </p>
    </div>
  );
}

export default Auth;