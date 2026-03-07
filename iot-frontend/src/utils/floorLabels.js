/**
 * Polo A floor display labels (in main code, not JSON).
 * floorNumber 1 → Piano Terra (ground), floorNumber 2 → Primo Piano (first floor).
 */
const POLO_A_FLOOR_LABELS = {
  1: 'Piano Terra',
  2: 'Primo Piano',
}

export function getFloorDisplayLabel(floor, buildingName) {
  if (!floor) return ''
  const isPoloA = String(buildingName || '').toLowerCase().includes('polo a')
  if (isPoloA && POLO_A_FLOOR_LABELS[floor.floorNumber]) {
    return POLO_A_FLOOR_LABELS[floor.floorNumber]
  }
  return floor.label || 'Piano ' + floor.floorNumber
}
