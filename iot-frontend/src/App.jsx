import { useState, useEffect, useCallback } from 'react'
import { hierarchyApi } from './api/api'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import LoginPage from './components/LoginPage'
import AdminPage from './components/AdminPage'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [role, setRole] = useState(null)
  const [university, setUniversity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)

  const refreshHierarchy = useCallback(() => {
    return hierarchyApi
      .fetchHierarchy()
      .then((res) => {
        setUniversity(res.data)
        setError(null)
      })
      .catch(() => {
        setError('Please start the Java Backend')
      })
  }, [])

  useEffect(() => {
    refreshHierarchy().finally(() => setLoading(false))
  }, [refreshHierarchy])

  if (!isLoggedIn) {
    return (
      <LoginPage
        onLogin={(selectedRole) => {
          setRole(selectedRole)
          setIsLoggedIn(true)
        }}
      />
    )
  }

  if (role === 'Admin') {
    return (
      <AdminPage
        onLogout={() => {
          setRole(null)
          setIsLoggedIn(false)
        }}
        onGoToViewer={() => setRole('Viewer')}
        refreshHierarchy={refreshHierarchy}
      />
    )
  }

  if (loading) {
    return (
      <div className="app-loading">
        <p>Loading hierarchy…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app-error">
        <p>{error}</p>
        <p className="hint">REST API: http://localhost:7070 — WebSocket: ws://localhost:8080</p>
      </div>
    )
  }

  return (
    <div className="app">
      <Sidebar
        university={university}
        selectedItem={selectedItem}
        onSelect={setSelectedItem}
      />
      <Dashboard selectedItem={selectedItem} university={university} />
    </div>
  )
}

export default App
