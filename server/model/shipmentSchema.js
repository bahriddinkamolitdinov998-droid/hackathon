import mongoose from 'mongoose'
import { fallbackDb } from '../fallbackDb.js'
import { isFallback } from '../runtime.js'

const { Schema, Types, model } = mongoose

const shipmentSchema = new Schema({
  cargo: { type: String, required: true },
  weightKg: { type: Number, required: true, min: 1 },
  fromCity: { type: String, required: true },
  toCity: { type: String, required: true },
  vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: true },
  status: {
    type: String,
    enum: ['pending', 'in_transit', 'delivered'],
    default: 'pending',
  },
}, { timestamps: true, collection: 'shipments' })

export const ShipmentModel = model('Shipment', shipmentSchema)

function toObjectId(id) {
  return typeof id === 'string' ? new Types.ObjectId(id) : id
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function view(doc) {
  if (!doc) return null
  const row = typeof doc.toObject === 'function' ? doc.toObject() : doc
  const vehicle = row.vehicleId || {}
  return {
    id: String(row._id),
    cargo: row.cargo,
    weightKg: row.weightKg,
    fromCity: row.fromCity,
    toCity: row.toCity,
    vehicleId: String(vehicle._id || row.vehicleId),
    vehicleName: vehicle.name || '',
    vehiclePlate: vehicle.plate || '',
    vehicleCapacityKg: vehicle.capacityKg || 0,
    vehicleStatus: vehicle.status || '',
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export const Shipment = {
  async findAll(filters) {
    const query = {}
    if (filters.status) query.status = filters.status
    if (filters.vehicleId) query.vehicleId = toObjectId(filters.vehicleId)
    if (filters.q) {
      const pattern = new RegExp(escapeRegex(filters.q), 'i')
      query.$or = [
        { cargo: pattern },
        { fromCity: pattern },
        { toCity: pattern },
      ]
    }
    const rows = await ShipmentModel.find(query).populate('vehicleId').lean()
    return rows.map(view)
  },

  async findById(id) {
    const doc = await ShipmentModel.findById(toObjectId(id)).populate('vehicleId').lean()
    return view(doc)
  },

  async findByIdRaw(id) {
    return ShipmentModel.findById(toObjectId(id)).lean()
  },

  async countByVehicle(id) {
    return ShipmentModel.countDocuments({ vehicleId: toObjectId(id) })
  },

  async create(data) {
    const doc = await ShipmentModel.create({ ...data, vehicleId: toObjectId(data.vehicleId) })
    return this.findById(doc._id)
  },

  async updateById(id, data) {
    await ShipmentModel.findByIdAndUpdate(toObjectId(id), {
      ...data,
      vehicleId: toObjectId(data.vehicleId),
    }, { new: true, runValidators: true })
    return this.findById(id)
  },

  async updateStatus(id, status) {
    await ShipmentModel.findByIdAndUpdate(toObjectId(id), { status }, {
      new: true,
      runValidators: true,
    })
    return this.findById(id)
  },

  async remove(id) {
    const result = await ShipmentModel.deleteOne({ _id: toObjectId(id) })
    return result.deletedCount > 0
  },

  async dashboard() {
    const [total, inTransit, delivered, availableVehicles, activeRows] = await Promise.all([
      ShipmentModel.countDocuments(),
      ShipmentModel.countDocuments({ status: 'in_transit' }),
      ShipmentModel.countDocuments({ status: 'delivered' }),
      mongoose.model('Vehicle').countDocuments({ status: 'available' }),
      ShipmentModel.find({ status: { $ne: 'delivered' } }).select('weightKg').lean(),
    ])
    return {
      total,
      in_transit: inTransit,
      delivered,
      available_vehicles: availableVehicles,
      active_weight: activeRows.reduce((sum, row) => sum + row.weightKg, 0),
    }
  },
}

for (const key of Object.keys(Shipment)) {
  const mongoMethod = Shipment[key]
  Shipment[key] = (...args) => isFallback()
    ? fallbackDb.Shipment[key](...args)
    : mongoMethod.apply(Shipment, args)
}
