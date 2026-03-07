import { useState } from 'react'
import './LoginPage.css'

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('Viewer')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) return
    onLogin(role)
  }

  return (
    <div className="login-page">
      <div className="login-background" />
      <div className="login-overlay" />
      <form className="login-box" onSubmit={handleSubmit}>
        <img src="/unicam-logo-mobile.svg" alt="University of Camerino" className="login-logo" />
        <h1 className="login-title">IoT UNICAM Dashboard</h1>
        <p className="login-subtitle">Sign in to access monitoring</p>
        <div className="login-fields">
          <label htmlFor="login-username">Username</label>
          <input
            id="login-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter username"
            autoComplete="username"
            required
          />
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
          />
          <label htmlFor="login-role">Role</label>
          <select
            id="login-role"
            className="login-role-select"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="Admin">Admin</option>
            <option value="Viewer">Viewer</option>
          </select>
        </div>
        <button type="submit" className="login-btn">
          Login
        </button>
      </form>
    </div>
  )
}

export default LoginPage
