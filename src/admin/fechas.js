// Fechas de fin de promoción en hora de Guatemala.
// El campo <input type="date"> usa "2026-12-24"; se guarda como el final de ese día (23:59:59 GT).
export const finDelDia = (yyyyMmDd) => (yyyyMmDd ? `${yyyyMmDd}T23:59:59-06:00` : null)

export const aFechaInput = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' }) : ''

export const fechaLegible = (iso) =>
  new Date(iso).toLocaleDateString('es-GT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Guatemala' })

export const hoyInput = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' })
