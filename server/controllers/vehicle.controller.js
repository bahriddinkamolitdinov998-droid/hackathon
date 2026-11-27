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

const getVehicles = asyncHandler(async (req, res) => {
  const filters = req.validatedQuery || {}
  res.status(200).json({ data: await Vehicle.findAll(filters.status) })
})

const getVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(parseId(req.params.id, 'Mashina ID'))
  if (!vehicle) throw new HttpError(404, 'Mashina topilmadi')
  res.status(200).json({ data: vehicle })
})

const addVehicle = asyncHandler(async (req, res) => {
  const data = req.body
  if (await Vehicle.findByPlate(data.plate)) {
    throw new HttpError(409, 'Bu davlat raqami allaqachon mavjud')
  }
  res.status(201).json({ data: await Vehicle.create(data) })
})

const updateVehicle = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'Mashina ID')
  const data = req.body
  if (!(await Vehicle.findById(id))) throw new HttpError(404, 'Mashina topilmadi')
  if (await Vehicle.findByPlate(data.plate, id)) {
    throw new HttpError(409, 'Bu davlat raqami allaqachon mavjud')
  }
  const active = await Vehicle.activeLoad(id)
  if (data.status === 'maintenance' && active.count > 0) {
    throw new HttpError(409, 'Faol yuklar borligi sababli mashinani ta\'mirlashga o\'tkazib bo\'lmaydi')
  }
  if (active.used > data.capacityKg) {
    throw new HttpError(409, `Sig'im faol yuklardan kam: ${active.used} kg`)
  }
  res.status(200).json({ data: await Vehicle.updateById(id, data) })
})

const deleteVehicle = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'Mashina ID')
  if (!(await Vehicle.findById(id))) throw new HttpError(404, 'Mashina topilmadi')
  if (await Shipment.countByVehicle(id) > 0) {
    throw new HttpError(409, 'Avval bu mashinadagi yuklarni o\'chiring yoki boshqa mashinaga o\'tkazing')
  }
  await Vehicle.remove(id)
  res.status(204).send()
})

export {
  getVehicles,
  getVehicleById,
  addVehicle,
  updateVehicle,
  deleteVehicle,
}
