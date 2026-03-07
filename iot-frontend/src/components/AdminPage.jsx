import { useState, useCallback } from 'react'
import { adminApi } from '../api/api'
import './AdminPage.css'

const FLOOR_LABELS = {
  0: 'Piano Terra',
  1: 'Piano Terra',
  2: 'Piano 2',
  3: 'Piano 3',
}

function getFloorLabel(floorNumber) {
  return FLOOR_LABELS[floorNumber] ?? `Piano ${floorNumber}`
}

function flattenHierarchy(university) {
  if (!university?.buildings) return []
  const rows = []
  for (const building of university.buildings) {
    for (const floor of building.floors || []) {
      const floorLabel = getFloorLabel(floor.floorNumber)
      for (const room of floor.rooms || []) {
        const devices = room.devices || []
        if (devices.length === 0) {
          rows.push({
            polo: building.name,
            floor: floorLabel,
            room: room.name,
            sensorId: '—',
          })
        } else {
          for (const device of devices) {
            rows.push({
              polo: building.name,
              floor: floorLabel,
              room: room.name,
              sensorId: device.id,
            })
          }
        }
      }
    }
  }
  return rows
}

function AdminPage({ onLogout, onGoToViewer, refreshHierarchy }) {
  const [file, setFile] = useState(null)
  const [parsed, setParsed] = useState(null)
  const [parseError, setParseError] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [saveStatus, setSaveStatus] = useState(null)
  const [resetStatus, setResetStatus] = useState(null)

  const handleFile = useCallback((f) => {
    if (!f || f.type !== 'application/json') {
      setParseError('Please select a JSON file.')
      setParsed(null)
      setFile(null)
      return
    }
    setFile(f)
    setParseError(null)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result)
        if (!json.buildings) {
          setParseError('Invalid format: expected "buildings" array.')
          setParsed(null)
          return
        }
        setParsed(json)
      } catch (e) {
        setParseError('Invalid JSON: ' + (e.message || 'parse error'))
        setParsed(null)
      }
    }
    reader.readAsText(f)
  }, [])

  const onDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer?.files?.[0])
  }

  const onDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const onDragLeave = () => setIsDragging(false)

  const onSelectFile = (e) => {
    handleFile(e.target.files?.[0])
    e.target.value = ''
  }

  const handleSave = async () => {
    if (!parsed) {
      setSaveStatus({ error: 'No configuration loaded. Upload a JSON file first.' })
      return
    }
    setSaveStatus(null)
    try {
      await adminApi.saveHierarchy(parsed)
      setSaveStatus({ success: 'Configuration saved successfully.' })
      refreshHierarchy?.()
    } catch (err) {
      setSaveStatus({
        error: err.response?.data?.error || err.message || 'Failed to save configuration.',
      })
    }
  }

  const handleReset = async () => {
    if (!confirm('Are you sure you want to reset the system? This will clear the current hierarchy.')) {
      return
    }
    setResetStatus(null)
    try {
      await adminApi.resetSystem()
      setResetStatus({ success: 'System reset successfully.' })
      setParsed(null)
      setFile(null)
    } catch (err) {
      setResetStatus({
        error: err.response?.data?.error || err.message || 'Failed to reset system.',
      })
    }
  }

  const rows = parsed ? flattenHierarchy(parsed) : []

  return (
    <div className="admin-page">
      <div className="admin-background" />
      <div className="admin-overlay" />

      <main className="admin-glass">
        <header className="admin-header">
          <div className="admin-header-left">
            <img
              src="/unicam-logo-mobile.svg"
              alt="University of Camerino"
              className="admin-logo"
            />
            <div>
              <h1 className="admin-header-title">Configuration Dashboard</h1>
              <p className="admin-header-subtitle">
                Manage the UNICAM IoT hierarchy and room configuration.
              </p>
            </div>
          </div>
          <div className="admin-header-actions">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={onGoToViewer}
            >
              Go to Viewer Dashboard
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-outline"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <section className="admin-section">
          <h2 className="admin-section-title">Upload Hierarchy (JSON)</h2>
          <div
            className={`admin-dropzone ${isDragging ? 'admin-dropzone--active' : ''}`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
          >
            <input
              type="file"
              accept=".json,application/json"
              onChange={onSelectFile}
              className="admin-dropzone-input"
              id="admin-file-input"
            />
            <label htmlFor="admin-file-input" className="admin-dropzone-label">
              <span className="admin-dropzone-icon">📁</span>
              <span>Drag & drop your JSON file here, or click to select</span>
              <span className="admin-dropzone-hint">Polo → Floor → Room → SensorID</span>
            </label>
          </div>
          {file && (
            <p className="admin-file-name">
              Selected: <strong>{file.name}</strong>
            </p>
          )}
          {parseError && <p className="admin-error">{parseError}</p>}
        </section>

        {rows.length > 0 && (
          <section className="admin-section">
            <h2 className="admin-section-title">Preview & Mapping</h2>
            <p className="admin-preview-hint">
              The .json configuration is valid and ready for use.
            </p>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Polo</th>
                    <th>Floor</th>
                    <th>Room</th>
                    <th>Sensor ID</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      <td>{row.polo}</td>
                      <td>{row.floor}</td>
                      <td>{row.room}</td>
                      <td>{row.sensorId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="admin-section admin-actions">
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={handleSave}
            disabled={!parsed}
          >
            Save Configuration
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-danger"
            onClick={handleReset}
          >
            Reset System
          </button>
        </section>

        {saveStatus && (
          <p
            className={
              saveStatus.success
                ? 'admin-status admin-status--success'
                : 'admin-status admin-status--error'
            }
          >
            {saveStatus.success || saveStatus.error}
          </p>
        )}
        {resetStatus && (
          <p
            className={
              resetStatus.success
                ? 'admin-status admin-status--success'
                : 'admin-status admin-status--error'
            }
          >
            {resetStatus.success || resetStatus.error}
          </p>
        )}
      </main>
    </div>
  )
}

export default AdminPage
