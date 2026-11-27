import { asyncHandler } from '../errors.js'
import { Shipment } from '../model/shipmentSchema.js'

const health = asyncHandler(async (req, res) => {
  res.status(200).json({ data: { status: 'ok' } })
})

const getStats = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await Shipment.dashboard() })
})

export { health, getStats }
