import { useState, useEffect, useRef } from 'react'
import { historyApi } from '../api/api'
import { getFloorDisplayLabel } from '../utils/floorLabels'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import './Dashboard.css'

const WS_URL = 'ws://localhost:8080'

/** Round to exactly 1 decimal place, keeping as number for chart axes. */
const round1 = (v) => Number(Number(v).toFixed(1))

const TIME_RANGES = {
  '30m': { label: 'Last 30 min', minutes: 30, points: 20 },
  '1h': { label: 'Last 1h', minutes: 60, points: 30 },
  '3h': { label: 'Last 3h', minutes: 180, points: 36 },
  '6h': { label: 'Last 6h', minutes: 360, points: 48 },
  '12h': { label: 'Last 12h', minutes: 720, points: 60 },
  '24h': { label: 'Last 24h', minutes: 1440, points: 96 },
}

function generateTimeSeries(baseValue, variance, rangeKey = '30m') {
  const config = TIME_RANGES[rangeKey] || TIME_RANGES['30m']
  const { minutes, points } = config
  const intervalMs = (minutes * 60 * 1000) / (points - 1)
  const now = new Date()
  return Array.from({ length: points }, (_, i) => {
    const t = new Date(now - (points - i - 1) * intervalMs)
    const v = baseValue + (Math.random() - 0.5) * variance
    return {
      time: t.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
      value: Math.round(v * 10) / 10,
    }
  })
}

function LiveChart({ title, unit, data, color, glass = false, timeRange, onTimeRangeChange, isMultiSensor, sensorCount = 0, supported = true }) {
  const textStroke = glass ? '#e6edf3' : '#8b949e'
  const gridStroke = glass ? 'rgba(255,255,255,0.15)' : '#30363d'
  const tooltipBg = glass ? 'rgba(0,0,0,0.7)' : '#161b22'
  const tooltipBorder = glass ? 'rgba(255,255,255,0.2)' : '#30363d'
  const chartHeight = glass ? 240 : 140

  const average = data?.length > 0
    ? data.reduce((sum, d) => sum + (d.value ?? 0), 0) / data.length
    : 0
  const avgFormatted = data?.length > 0 ? Number(average).toFixed(1) : '—'
  const hasData = (data?.length ?? 0) > 0

  return (
    <div className={`chart-card ${glass ? 'chart-card-glass' : ''}`}>
      <div className="chart-card-header">
        <div className="chart-title-row">
          <h4>{title}</h4>
          {isMultiSensor && sensorCount > 1 && supported && hasData && (
            <span className="chart-badge chart-badge-multi-sensor" title="Data from multiple sensors averaged">
              Average of {sensorCount} sensors
            </span>
          )}
        </div>
        <div className="chart-header-stats">
          <span className="chart-average">
            Average {title}: {avgFormatted} {unit}
          </span>
          <select
            className="chart-time-range-select"
            value={timeRange}
            onChange={(e) => onTimeRangeChange?.(e.target.value)}
            aria-label="Time range"
          >
            {Object.entries(TIME_RANGES).map(([key, { label }]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      </div>
      <div className={`chart-container ${!supported || !hasData ? 'chart-container-message' : ''}`}>
        {supported ? (
          hasData ? (
            <ResponsiveContainer width="100%" height={chartHeight}>
              <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="time" stroke={textStroke} fontSize={10} tickFormatter={(v) => v?.slice(-8) || v} />
                <YAxis stroke={textStroke} fontSize={10} domain={['auto', 'auto']} tickFormatter={(v) => Number(v).toFixed(1)} />
                <Tooltip
                  contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 6 }}
                  labelStyle={{ color: '#e6edf3' }}
                  formatter={(value, name, props) => {
                    const avg = `${Number(value).toFixed(1)} ${unit}`
                    const deviceValues = props?.payload?.deviceValues
                    if (deviceValues && Object.keys(deviceValues).length > 0) {
                      const items = Object.entries(deviceValues)
                        .map(([id, v]) => `${id}: ${Number(v).toFixed(1)} ${unit}`)
                        .join(' • ')
                      return [`${avg} (avg) | ${items}`, title]
                    }
                    return [avg, title]
                  }}
                />
                <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty-message">
              No information received from sensor for the selected time range.
            </div>
          )
        ) : (
          <div className="chart-empty-message chart-empty-message--unsupported">
            No information received from sensor for the selected time range.
          </div>
        )}
      </div>
    </div>
  )
}

const DEVICE_ID_TO_ROOM = {
  StanzaCulmone: 'Stanza Culmone',
  SalaRiunioni: 'Sala Riunioni',
  StanzaDocente: 'Stanza Docente',
  'LB1-01': 'LB1',
}

function getRoomFromDeviceId(deviceId) {
  if (!deviceId) return null
  if (DEVICE_ID_TO_ROOM[deviceId]) return DEVICE_ID_TO_ROOM[deviceId]
  return deviceId.replace(/-\d+$/, '')
}

function isDeviceInSelection(deviceId, selectedItem) {
  if (!selectedItem || !deviceId) return false
  const roomName = getRoomFromDeviceId(deviceId)
  if (!roomName) return false
  if (selectedItem.type === 'room') return selectedItem.room?.name === roomName
  if (selectedItem.type === 'device') return selectedItem.device?.id === deviceId
  if (selectedItem.type === 'floor') {
    const roomNames = selectedItem.floor?.rooms?.map((r) => r.name) ?? []
    return roomNames.includes(roomName)
  }
  if (selectedItem.type === 'building') {
    const roomNames = selectedItem.building?.floors?.flatMap((f) => f.rooms?.map((r) => r.name) ?? []) ?? []
    return roomNames.includes(roomName)
  }
  return false
}

function getMaxPoints(rangeKey) {
  return (TIME_RANGES[rangeKey] || TIME_RANGES['30m']).points
}

function getDeviceIdsFromSelection(selectedItem) {
  if (!selectedItem) return []
  if (selectedItem.type === 'device') return [selectedItem.device?.id].filter(Boolean)
  if (selectedItem.type === 'room') return selectedItem.room?.devices?.map((d) => d.id) ?? []
  if (selectedItem.type === 'floor') return selectedItem.floor?.rooms?.flatMap((r) => r.devices?.map((d) => d.id) ?? []) ?? []
  if (selectedItem.type === 'building') return selectedItem.building?.floors?.flatMap((f) => f.rooms?.flatMap((r) => r.devices?.map((d) => d.id) ?? []) ?? []) ?? []
  return []
}

function formatHistoryTime(isoString) {
  if (!isoString) return ''
  try {
    return new Date(isoString).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return String(isoString).slice(-8)
  }
}

function historyToChartData(history, valueKey, formatter = (v) => v, fallbackKey) {
  if (!Array.isArray(history)) return []
  return history
    .filter((d) => d[valueKey] != null || (fallbackKey && d[fallbackKey] != null))
    .map((d) => {
      const raw = d[valueKey] ?? d[fallbackKey]
      return {
        time: formatHistoryTime(d.collected_at),
        value: formatter(Number(raw)),
        deviceId: d.device_id,
        _ts: new Date(d.collected_at).getTime(),
      }
    })
    .sort((a, b) => a._ts - b._ts) // oldest first
    .map(({ _ts, ...rest }) => rest)
}

/** Merge multiple device histories: bucket by collected_at (minute), average per bucket. */
function mergeHistoryToChartData(historyList, valueKey, formatter = (v) => v, fallbackKey) {
  const all = (historyList ?? []).flatMap((arr) =>
    (Array.isArray(arr) ? arr : [])
      .filter((d) => d[valueKey] != null || (fallbackKey && d[fallbackKey] != null))
      .map((d) => {
        const raw = d[valueKey] ?? d[fallbackKey]
        return {
          ts: new Date(d.collected_at).getTime(),
          bucket: Math.floor(new Date(d.collected_at).getTime() / 60000),
          value: Number(raw),
          deviceId: d.device_id,
        }
      })
  )
  if (all.length === 0) return []
  const byBucket = new Map()
  for (const p of all) {
    const list = byBucket.get(p.bucket) ?? []
    list.push(p)
    byBucket.set(p.bucket, list)
  }
  const buckets = [...byBucket.keys()].sort((a, b) => a - b)
  return buckets.map((b) => {
    const pts = byBucket.get(b)
    const avg = pts.reduce((s, p) => s + p.value, 0) / pts.length
    const ts = pts[0].ts
    return {
      time: formatHistoryTime(new Date(ts).toISOString()),
      value: formatter(avg),
    }
  })
}

/**
 * Returns the path to the room-specific photo based on building, floor, and room name.
 * Polo A Piano Terra: AA1, LA1, TeamLab (.png)
 * Polo A Primo Piano: AB1, AB2, SalaRiunioni (.png) | StanzaCulmone, StanzaDocente (.jpeg)
 * Polo B: B1, LB1 (.png)
 * LA1 and TeamLab always use pianoTerra assets regardless of floor.
 */
function getRoomPhoto(roomName, buildingName, floor) {
  if (!roomName || !buildingName) return null
  const clean = String(roomName).replace(/\s+/g, '')
  const isPoloA = String(buildingName).toLowerCase().includes('polo a')
  const isPoloB = String(buildingName).toLowerCase().includes('polo b')

  if (isPoloA) {
    // LA1 and TeamLab always use pianoTerra folder regardless of floor
    if (['LA1', 'TeamLab'].includes(roomName)) {
      return `/assets/images/polo-a/poloA-pianoTerra/${clean}.png`
    }
    if (floor?.label === 'Piano Terra' || (floor?.floorNumber === 1 && !floor?.label)) {
      return `/assets/images/polo-a/poloA-pianoTerra/${clean}.png`
    }
    if (floor?.floorNumber === 2 || floor?.label === 'Piano 2' || floor?.label?.toLowerCase().includes('primo')) {
      if (['StanzaCulmone', 'StanzaDocente'].includes(clean)) {
        return `/assets/images/polo-a/poloA-primoPiano/${clean}.jpeg`
      }
      return `/assets/images/polo-a/poloA-primoPiano/${clean}.png`
    }
  }
  if (isPoloB) {
    return `/assets/images/polo-b/${clean}.png`
  }
  return null
}

function getTopImageUrl(selectedItem) {
  if (!selectedItem) return null
  const isPoloA = selectedItem.building?.name?.toLowerCase().includes('polo a')
  const isPoloB = selectedItem.building?.name?.toLowerCase().includes('polo b')

  if (selectedItem.type === 'building') {
    if (isPoloA) return '/assets/images/polo-a/polo-a-exterior.png'
    if (isPoloB) return '/assets/images/polo-b/polo-b-exterior.png'
    return null
  }

  if (selectedItem.type === 'floor' || selectedItem.type === 'room' || selectedItem.type === 'device') {
    const floor = selectedItem.floor
    const floorLabel = floor?.label
    const floorNum = floor?.floorNumber
    if (isPoloA) {
      if (floorLabel === 'Piano Terra' || (floorNum === 1 && !floorLabel)) return '/assets/images/polo-a/poloA-pianoTerra/poloATerra.png'
      if (floorNum === 2 || floorLabel === 'Piano 2' || floorLabel?.toLowerCase().includes('primo')) return '/assets/images/polo-a/poloA-primoPiano/poloA.png'
    }
    if (isPoloB && (floorNum === 1 || floorLabel === 'Piano Terra')) return '/assets/images/polo-b/polo-b.png'
    return selectedItem.floor?.mapUrl ?? null
  }
  return null
}

function Dashboard({ selectedItem, university }) {
  const chartScope = selectedItem?.type === 'building' ? 'building' : selectedItem?.type === 'floor' ? 'floor' : 'room'
  const [tempTimeRange, setTempTimeRange] = useState('30m')
  const [co2TimeRange, setCo2TimeRange] = useState('30m')
  const [humidityTimeRange, setHumidityTimeRange] = useState('30m')
  const [lightTimeRange, setLightTimeRange] = useState('30m')
  const [tempData, setTempData] = useState([])
  const [co2Data, setCo2Data] = useState([])
  const [humidityData, setHumidityData] = useState([])
  const [lightData, setLightData] = useState([])
  const [supportedMetrics, setSupportedMetrics] = useState({ temp: true, co2: true, humidity: true, light: true })
  const [isHistoryLoading, setIsHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState(null)

  const handleTempRangeChange = (range) => setTempTimeRange(range)
  const handleCo2RangeChange = (range) => setCo2TimeRange(range)
  const handleHumidityRangeChange = (range) => setHumidityTimeRange(range)
  const handleLightRangeChange = (range) => setLightTimeRange(range)

  const hasAssetSelected = selectedItem && ['building', 'floor', 'room', 'device'].includes(selectedItem.type)
  const [isLive, setIsLive] = useState(false)
  const loadingCountRef = useRef(0)

  const fetchMetric = (range, valueKey, fallbackKey, setter, metricKey) => {
    if (!selectedItem) return
    const deviceIds = getDeviceIdsFromSelection(selectedItem)
    if (deviceIds.length === 0) return
    loadingCountRef.current += 1
    setIsHistoryLoading(true)
    Promise.all(deviceIds.map((id) => historyApi.fetchHistory(id, range)))
      .then((responses) => {
        const rawHistories = responses.map((r) => r.data ?? [])
        const isMulti = deviceIds.length > 1
        const data = isMulti
          ? mergeHistoryToChartData(rawHistories, valueKey, round1, fallbackKey)
          : historyToChartData(rawHistories[0] ?? [], valueKey, round1, fallbackKey)
        setter(data)
        setSupportedMetrics((prev) => ({ ...prev, [metricKey]: data.length > 0 }))
        setHistoryError(null)
      })
      .catch(() => {
        setter([])
        setSupportedMetrics((prev) => ({ ...prev, [metricKey]: false }))
        setHistoryError('No historical data available for this sensor yet')
      })
      .finally(() => {
        loadingCountRef.current -= 1
        if (loadingCountRef.current <= 0) {
          loadingCountRef.current = 0
          setIsHistoryLoading(false)
        }
      })
  }

  useEffect(() => {
    if (!hasAssetSelected || !selectedItem) return
    const deviceIds = getDeviceIdsFromSelection(selectedItem)
    if (deviceIds.length === 0) {
      setTempData([])
      setCo2Data([])
      setHumidityData([])
      setLightData([])
      setSupportedMetrics({ temp: false, co2: false, humidity: false, light: false })
      setHistoryError('No historical data available for this sensor yet')
      setIsHistoryLoading(false)
      return
    }
    setHistoryError(null)
    setSupportedMetrics({ temp: true, co2: true, humidity: true, light: true })
  }, [hasAssetSelected, selectedItem])

  useEffect(() => {
    if (!hasAssetSelected || !selectedItem) return
    const deviceIds = getDeviceIdsFromSelection(selectedItem)
    if (deviceIds.length === 0) return
    fetchMetric(tempTimeRange, 'temperature', undefined, setTempData, 'temp')
  }, [hasAssetSelected, selectedItem, tempTimeRange])

  useEffect(() => {
    if (!hasAssetSelected || !selectedItem) return
    const deviceIds = getDeviceIdsFromSelection(selectedItem)
    if (deviceIds.length === 0) return
    fetchMetric(co2TimeRange, 'co2', 'eco2', setCo2Data, 'co2')
  }, [hasAssetSelected, selectedItem, co2TimeRange])

  useEffect(() => {
    if (!hasAssetSelected || !selectedItem) return
    const deviceIds = getDeviceIdsFromSelection(selectedItem)
    if (deviceIds.length === 0) return
    fetchMetric(humidityTimeRange, 'humidity', undefined, setHumidityData, 'humidity')
  }, [hasAssetSelected, selectedItem, humidityTimeRange])

  useEffect(() => {
    if (!hasAssetSelected || !selectedItem) return
    const deviceIds = getDeviceIdsFromSelection(selectedItem)
    if (deviceIds.length === 0) return
    fetchMetric(lightTimeRange, 'light', undefined, setLightData, 'light')
  }, [hasAssetSelected, selectedItem, lightTimeRange])

  const rangeRef = useRef({ tempTimeRange, co2TimeRange, humidityTimeRange, lightTimeRange })
  rangeRef.current = { tempTimeRange, co2TimeRange, humidityTimeRange, lightTimeRange }
  const selectedRef = useRef(selectedItem)
  selectedRef.current = selectedItem
  const lastKnownByDeviceRef = useRef({})

  useEffect(() => {
    if (!hasAssetSelected) {
      setIsLive(false)
      return
    }
    const ws = new WebSocket(WS_URL)
    ws.onopen = () => setIsLive(true)
    ws.onclose = () => setIsLive(false)
    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data)
        const { device_id: deviceId, temperature, humidity, co2, eco2, light } = payload
        const co2Value = co2 ?? eco2
        const sel = selectedRef.current
        if (!isDeviceInSelection(deviceId, sel)) return

        const deviceIds = getDeviceIdsFromSelection(sel)
        const lastKnown = lastKnownByDeviceRef.current

        if (!lastKnown[deviceId]) lastKnown[deviceId] = {}
        if (temperature != null) lastKnown[deviceId].temp = round1(temperature)
        if (humidity != null) lastKnown[deviceId].humidity = round1(humidity)
        if (co2Value != null) lastKnown[deviceId].co2 = round1(co2Value)
        if (light != null) lastKnown[deviceId].light = round1(light)

        const avgValue = (key, formatter = (v) => v) => {
          const vals = deviceIds.map((id) => lastKnown[id]?.[key]).filter((v) => v != null)
          if (vals.length === 0) return null
          return formatter(vals.reduce((s, v) => s + v, 0) / vals.length)
        }

        const { tempTimeRange: tr, co2TimeRange: cr, humidityTimeRange: hr, lightTimeRange: lr } = rangeRef.current
        const time = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

        const getDeviceValues = (key) => {
          if (deviceIds.length <= 1) return {}
          return Object.fromEntries(
            deviceIds
              .map((id) => [id, lastKnown[id]?.[key]])
              .filter(([, val]) => val != null)
          )
        }

        const push = (setter, value, maxPoints, deviceValues = {}) => {
          if (value == null) return
          const point = deviceIds.length > 1 && Object.keys(deviceValues).length > 0
            ? { time, value, deviceValues }
            : { time, value }
          setter((prev) => [...prev.slice(-(maxPoints - 1)), point])
        }

        const tempAvg = avgValue('temp', round1)
        const humidityAvg = avgValue('humidity', round1)
        const co2Avg = avgValue('co2', round1)
        const lightAvg = avgValue('light', round1)

        if (tempAvg != null) push(setTempData, tempAvg, getMaxPoints(tr), getDeviceValues('temp'))
        if (humidityAvg != null) push(setHumidityData, humidityAvg, getMaxPoints(hr), getDeviceValues('humidity'))
        if (co2Avg != null) push(setCo2Data, co2Avg, getMaxPoints(cr), getDeviceValues('co2'))
        if (lightAvg != null) push(setLightData, lightAvg, getMaxPoints(lr), getDeviceValues('light'))
      } catch (e) {
        console.warn('WebSocket parse error:', e)
      }
    }
    ws.onerror = () => console.warn('WebSocket error')
    return () => ws.close()
  }, [hasAssetSelected])

  const topImageUrl = hasAssetSelected ? getTopImageUrl(selectedItem) : null
  const showExterior = selectedItem?.type === 'building'
  const showFloorMap = selectedItem && ['floor', 'room', 'device'].includes(selectedItem.type)
  const isSensorSelected = selectedItem?.type === 'device'
  const isRoomSelected = selectedItem?.type === 'room'
  const roomPhotoUrl = isRoomSelected
    ? getRoomPhoto(selectedItem?.room?.name, selectedItem?.building?.name, selectedItem?.floor)
    : null
  const deviceIds = getDeviceIdsFromSelection(selectedItem)
  const isMultiSensor = deviceIds.length > 1

  const title = selectedItem
    ? selectedItem.type === 'building'
      ? selectedItem.building.name
      : selectedItem.type === 'floor'
      ? `Piano ${selectedItem.floor.floorNumber}`
      : selectedItem.type === 'room'
      ? `${selectedItem.room.name}`
      : selectedItem.type === 'device'
      ? `${selectedItem.device.type} — ${selectedItem.device.id}`
      : 'Dashboard'
    : university?.name ?? 'IoT Dashboard'

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div className="dashboard-header-row">
          <h1>{title}</h1>
          {hasAssetSelected && (
            <span className={`live-indicator ${isLive ? 'live' : ''}`} title={isLive ? 'WebSocket connected' : 'Connecting…'}>
              <span className="live-dot" />
              Live
            </span>
          )}
        </div>
        {selectedItem?.type === 'floor' && selectedItem.building?.name && (
          <h2 className="dashboard-floor-building">{selectedItem.building.name}</h2>
        )}
        <p className="dashboard-subtitle">
          {selectedItem
            ? selectedItem.type === 'device'
              ? `${selectedItem.room?.name} · ${getFloorDisplayLabel(selectedItem.floor, selectedItem.building?.name)} · ${selectedItem.building?.name}`
              : selectedItem.type === 'room'
              ? `${getFloorDisplayLabel(selectedItem.floor, selectedItem.building?.name)} · ${selectedItem.building?.name}`
              : selectedItem.type === 'floor'
              ? ''
              : selectedItem.type === 'building'
              ? ''
              : ''
            : 'Select a building, floor, room, or device from the sidebar'}
        </p>
      </header>

      {!hasAssetSelected ? (
        <div className="dashboard-landing">
          <img src="/unicam-logo-mobile.svg" alt="University of Camerino" className="landing-logo" />
          <p className="landing-text">Please select an asset from the hierarchy to start monitoring</p>
        </div>
      ) : showExterior && topImageUrl ? (
        <div className="dashboard-building-glass fade-in">
          <div
            className="building-glass-bg"
            style={{ backgroundImage: `url(${topImageUrl})` }}
          >
            <div className="building-glass-overlay" />
            <div className="building-glass-content">
              <span className="building-monitoring-badge">Real-time Environmental Overview</span>
              {isHistoryLoading && <p className="charts-loading glass-loading"><span className="charts-spinner" aria-hidden /> Loading history…</p>}
              {historyError && !isHistoryLoading && <p className="charts-error glass-error">{historyError}</p>}
              <div className="building-glass-charts">
                <LiveChart title="Temperature" unit="°C" data={tempData} color="#f0883e" glass timeRange={tempTimeRange} onTimeRangeChange={handleTempRangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.temp} />
                <LiveChart title="CO₂" unit="ppm" data={co2Data} color="#58a6ff" glass timeRange={co2TimeRange} onTimeRangeChange={handleCo2RangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.co2} />
                <LiveChart title="Humidity" unit="%" data={humidityData} color="#3fb950" glass timeRange={humidityTimeRange} onTimeRangeChange={handleHumidityRangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.humidity} />
                <LiveChart title="Light Intensity" unit="Lux" data={lightData} color="#a371f7" glass timeRange={lightTimeRange} onTimeRangeChange={handleLightRangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.light} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="dashboard-content fade-in">
      <section className="dashboard-top-image">
        {isSensorSelected ? (
          <div className="dashboard-sensor-details-header">
            <div className="dashboard-sensor-logo-container">
              <img
                src="/assets/unicam-iot-device-logo.png"
                alt="UNICAM IoT"
                className="dashboard-sensor-logo"
              />
            </div>
          </div>
        ) : isRoomSelected && roomPhotoUrl ? (
          <div className="dashboard-room-photo-container">
            <img
              key={roomPhotoUrl}
              src={roomPhotoUrl}
              alt={selectedItem?.room?.name ?? 'Room'}
              className="dashboard-room-photo"
            />
          </div>
        ) : (
          <div className={`top-image-container ${topImageUrl ? 'map-container' : ''}`}>
            {topImageUrl ? (
              <img
                key={topImageUrl}
                src={topImageUrl}
                alt={showExterior ? 'Building exterior' : 'Floor plan'}
                className={`top-image ${showExterior ? 'exterior-img' : 'floor-map-img map-image'}`}
              />
            ) : (
              <div className="top-image-fallback">
                <span className="map-icon">🗺</span>
                <p>{showExterior ? 'Building exterior' : '2D Floor Plan'}</p>
                <p className="map-hint">Add images to public/assets/images/polo-a/ or polo-b/</p>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="charts-section">
        {chartScope && (
          <p className="charts-context">
            {chartScope === 'building' && 'Average data for entire building'}
            {chartScope === 'floor' && 'Average data for floor'}
            {chartScope === 'room' && 'Data for selected room'}
          </p>
        )}
        {isHistoryLoading && (
          <p className="charts-loading"><span className="charts-spinner" aria-hidden /> Loading history…</p>
        )}
        {historyError && !isHistoryLoading && (
          <p className="charts-error">{historyError}</p>
        )}
        <LiveChart title="Temperature" unit="°C" data={tempData} color="#f0883e" timeRange={tempTimeRange} onTimeRangeChange={handleTempRangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.temp} />
        <LiveChart title="CO₂" unit="ppm" data={co2Data} color="#58a6ff" timeRange={co2TimeRange} onTimeRangeChange={handleCo2RangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.co2} />
        <LiveChart title="Humidity" unit="%" data={humidityData} color="#3fb950" timeRange={humidityTimeRange} onTimeRangeChange={handleHumidityRangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.humidity} />
        <LiveChart title="Light Intensity" unit="Lux" data={lightData} color="#a371f7" timeRange={lightTimeRange} onTimeRangeChange={handleLightRangeChange} isMultiSensor={isMultiSensor} sensorCount={deviceIds.length} supported={supportedMetrics.light} />
      </section>
        </div>
      )}
    </main>
  )
}

export default Dashboard
