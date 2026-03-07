import { useState } from 'react'
import { Building2, School } from 'lucide-react'
import { getFloorDisplayLabel } from '../utils/floorLabels'
import './Sidebar.css'

function Sidebar({ university, selectedItem, onSelect }) {
  const [expanded, setExpanded] = useState({
    buildings: {},
    floors: {},
    rooms: {},
  })

  if (!university) {
    return (
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Hierarchy</h2>
        </div>
        <div className="sidebar-empty">No hierarchy loaded</div>
      </aside>
    )
  }

  const toggleBuilding = (bldIdx) => {
    setExpanded((prev) => {
      const next = !prev.buildings[bldIdx]
      return {
        buildings: { [bldIdx]: next },
        floors: {},
        rooms: {},
      }
    })
  }

  const toggleFloor = (bldIdx, floorIdx) => {
    const key = `${bldIdx}-${floorIdx}`
    setExpanded((prev) => {
      const next = !prev.floors[key]
      return {
        ...prev,
        floors: { [key]: next },
        rooms: {},
      }
    })
  }

  const toggleRoom = (bldIdx, floorIdx, roomIdx) => {
    const key = `${bldIdx}-${floorIdx}-${roomIdx}`
    setExpanded((prev) => ({
      ...prev,
      rooms: { [key]: !prev.rooms[key] },
    }))
  }

  const isSelected = (type, item, building) => {
    if (!selectedItem) return false
    if (type === 'building') return selectedItem.type === 'building' && selectedItem.building?.name === item.name
    if (type === 'floor') return selectedItem.type === 'floor' && selectedItem.floor?.floorNumber === item.floorNumber && selectedItem.building?.name === building.name
    if (type === 'room') return selectedItem.type === 'room' && selectedItem.room?.name === item.name
    if (type === 'device') return selectedItem.type === 'device' && selectedItem.device?.id === item.id
    return false
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2><School size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />{university.name}</h2>
      </div>
      <nav className="sidebar-tree">
        {university.buildings?.map((building, bldIdx) => (
          <div key={bldIdx} className="tree-node tree-building">
            <button
              className={`tree-item ${isSelected('building', building, building) ? 'selected' : ''}`}
              onClick={() => onSelect({ type: 'building', building, university })}
            >
              <span
                className="tree-chevron"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleBuilding(bldIdx)
                }}
                aria-hidden
              >
                {expanded.buildings[bldIdx] ? '▾' : '▸'}
              </span>
              <Building2 size={14} style={{ marginRight: 6 }} />
              {building.name}
            </button>
            {expanded.buildings[bldIdx] && (
              <div className="tree-children">
                {building.floors?.map((floor, floorIdx) => (
                  <div key={floorIdx} className="tree-node tree-floor">
                    <button
                      className={`tree-item indent-1 ${isSelected('floor', floor, building) ? 'selected' : ''}`}
                      onClick={() => onSelect({ type: 'floor', floor, building, university })}
                    >
                      <span
                        className="tree-chevron"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleFloor(bldIdx, floorIdx)
                        }}
                        aria-hidden
                      >
                        {expanded.floors[`${bldIdx}-${floorIdx}`] ? '▾' : '▸'}
                      </span>
                      {getFloorDisplayLabel(floor, building.name)}
                    </button>
                    {expanded.floors[`${bldIdx}-${floorIdx}`] && (
                      <div className="tree-children">
                        {floor.rooms?.map((room, roomIdx) => (
                          <div key={roomIdx} className="tree-node tree-room">
                            <button
                              className={`tree-item indent-2 ${isSelected('room', room) ? 'selected' : ''}`}
                              onClick={() => onSelect({ type: 'room', room, floor, building, university })}
                            >
                              <span
                                className="tree-chevron"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleRoom(bldIdx, floorIdx, roomIdx)
                                }}
                                aria-hidden
                              >
                                {(room.devices?.length ?? 0) > 0
                                  ? expanded.rooms[`${bldIdx}-${floorIdx}-${roomIdx}`]
                                    ? '▾'
                                    : '▸'
                                  : ''}
                              </span>
                              {room.name}
                            </button>
                            {expanded.rooms[`${bldIdx}-${floorIdx}-${roomIdx}`] && room.devices?.length > 0 && (
                              <div className="tree-children">
                                {room.devices.map((device, deviceIdx) => (
                                  <button
                                    key={deviceIdx}
                                    className={`tree-item indent-3 tree-device ${isSelected('device', device) ? 'selected' : ''}`}
                                    onClick={() => onSelect({ type: 'device', device, room, floor, building, university })}
                                  >
                                    <span className="tree-icon device-icon">◇</span>
                                    {device.type === 'Sensor' ? device.id : `${device.type} (${device.id})`}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
