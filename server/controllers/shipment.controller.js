import { Types } from 'mongoose'
import { HttpError, asyncHandler } from '../errors.js'
import { Shipment } from '../model/shipmentSchema.js'
import { Vehicle } from '../model/vehicleSchema.js'

function parseId(value, label) {
  const id = String(value)
  if (!/^\d+$/.test(id) && !Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `${label} noto'g'ri`)
  }
  return id
}

async function assertCapacity(vehicleId, weightKg, excludeShipmentId = null) {
  const vehicle = await Vehicle.findByIdRaw(vehicleId)
  if (!vehicle) {
    throw new HttpError(400, 'Tanlangan mashina topilmadi', { vehicleId: 'Mashina mavjud emas' })
  }
  if (vehicle.status === 'maintenance' && weightKg > 0) {
    throw new HttpError(409, 'Ta\'mirlashdagi mashinaga yuk biriktirib bo\'lmaydi')
  }
  const used = await Vehicle.usedWeight(vehicleId, excludeShipmentId)
  if (used + weightKg > vehicle.capacityKg) {
    throw new HttpError(409, `Mashina sig'imi oshib ketdi: ${used + weightKg} kg / ${vehicle.capacityKg} kg`)
  }
}

const getShipments = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await Shipment.findAll(req.validatedQuery || {}) })
})

const getShipmentById = asyncHandler(async (req, res) => {
  const shipment = await Shipment.findById(parseId(req.params.id, 'Yuk ID'))
  if (!shipment) throw new HttpError(404, 'Yuk topilmadi')
  res.status(200).json({ data: shipment })
})

const addShipment = asyncHandler(async (req, res) => {
  const data = req.body
  await assertCapacity(data.vehicleId, data.weightKg)
  res.status(201).json({ data: await Shipment.create(data) })
})

const updateShipment = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'Yuk ID')
  const data = req.body
  if (!(await Shipment.findById(id))) throw new HttpError(404, 'Yuk topilmadi')
  await assertCapacity(data.vehicleId, data.weightKg, id)
  res.status(200).json({ data: await Shipment.updateById(id, data) })
})

const updateShipmentStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'Yuk ID')
  const current = await Shipment.findByIdRaw(id)
  if (!current) throw new HttpError(404, 'Yuk topilmadi')
  await assertCapacity(
    current.vehicleId,
    req.body.status === 'delivered' ? 0 : current.weightKg,
    id,
  )
  res.status(200).json({ data: await Shipment.updateStatus(id, req.body.status) })
})

const deleteShipment = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'Yuk ID')
  if (!(await Shipment.findById(id))) throw new HttpError(404, 'Yuk topilmadi')
  await Shipment.remove(id)
  res.status(204).send()
})

export {
  getShipments,
  getShipmentById,
  addShipment,
  updateShipment,
  updateShipmentStatus,
  deleteShipment,
}
