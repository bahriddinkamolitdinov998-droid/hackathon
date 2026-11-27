import mongoose from 'mongoose'
import { fallbackDb } from '../fallbackDb.js'
import { isFallback } from '../runtime.js'
import { ShipmentModel } from './shipmentSchema.js'

const { Schema, Types, model } = mongoose

const vehicleSchema = new Schema({
  name: { type: String, required: true },
  plate: { type: String, required: true, unique: true },
  driver: { type: String, required: true },
  capacityKg: { type: Number, required: true, min: 1 },
  status: {
    type: String,
    enum: ['available', 'on_trip', 'maintenance'],
    default: 'available',
  },
}, { timestamps: true, collection: 'vehicles' })

export const VehicleModel = model('Vehicle', vehicleSchema)

function toObjectId(id) {
  return typeof id === 'string' ? new Types.ObjectId(id) : id
}

async function view(doc) {
  if (!doc) return null
  const row = typeof doc.toObject === 'function' ? doc.toObject() : doc
  const active = await Vehicle.activeLoad(row._id)
  return {
    id: String(row._id),
    name: row.name,
    plate: row.plate,
    driver: row.driver,
    capacityKg: row.capacityKg,
    status: row.status,
    activeLoadKg: active.used,
    activeShipments: active.count,
    freeCapacityKg: row.capacityKg - active.used,
    createdAt: row.createdAt,
  }
}

export const Vehicle = {
  async findAll(status) {
    const filter = status ? { status } : {}
    const rows = await VehicleModel.find(filter).lean()
    return Promise.all(rows.map(view))
  },

  async findById(id) {
    return view(await VehicleModel.findById(toObjectId(id)).lean())
  },

  async findByPlate(plate, excludeId = null) {
    const filter = { plate }
    if (excludeId) filter._id = { $ne: toObjectId(excludeId) }
    return VehicleModel.findOne(filter).lean()
  },

  async findByIdRaw(id) {
    return VehicleModel.findById(toObjectId(id)).lean()
  },

  async activeLoad(vehicleId) {
    const rows = await ShipmentModel
      .find({ vehicleId: toObjectId(vehicleId), status: { $ne: 'delivered' } })
      .select('weightKg')
      .lean()
    return {
      used: rows.reduce((total, row) => total + row.weightKg, 0),
      count: rows.length,
    }
  },

  async usedWeight(vehicleId, excludeShipmentId = null) {
    const filter = { vehicleId: toObjectId(vehicleId), status: { $ne: 'delivered' } }
    if (excludeShipmentId) filter._id = { $ne: toObjectId(excludeShipmentId) }
    const rows = await ShipmentModel.find(filter).select('weightKg').lean()
    return rows.reduce((total, row) => total + row.weightKg, 0)
  },

  async create(data) {
    return view(await VehicleModel.create(data))
  },

  async updateById(id, data) {
    const doc = await VehicleModel.findByIdAndUpdate(toObjectId(id), data, {
      new: true,
      runValidators: true,
    }).lean()
    return view(doc)
  },

  async remove(id) {
    const result = await VehicleModel.deleteOne({ _id: toObjectId(id) })
    return result.deletedCount > 0
  },
}

for (const key of Object.keys(Vehicle)) {
  const mongoMethod = Vehicle[key]
  Vehicle[key] = (...args) => isFallback()
    ? fallbackDb.Vehicle[key](...args)
    : mongoMethod.apply(Vehicle, args)
}
