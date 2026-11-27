import mongoose from 'mongoose'
import { fallbackDb } from './fallbackDb.js'
import { setFallback, isFallback } from './runtime.js'
import { shipmentSeeds, vehicleSeeds } from './seedData.js'
import { ShipmentModel } from './model/shipmentSchema.js'
import { VehicleModel } from './model/vehicleSchema.js'

let connectionPromise = null

async function seedIfEmpty() {
  if (process.env.SEED_DB === 'false') return

  let vehicleCount = await VehicleModel.countDocuments()
  for (const seed of vehicleSeeds) {
    if (vehicleCount >= vehicleSeeds.length) break
    if (await VehicleModel.findByPlate(seed.plate)) continue
    await VehicleModel.create(seed)
    vehicleCount += 1
  }

  let shipmentCount = await ShipmentModel.countDocuments()
  for (const { plate, ...seed } of shipmentSeeds) {
    if (shipmentCount >= shipmentSeeds.length) break
    const vehicle = await VehicleModel.findByPlate(plate)
    if (!vehicle) continue
    const exists = await ShipmentModel.findAll({ q: seed.cargo, vehicleId: String(vehicle._id) })
    if (exists.length) continue
    await ShipmentModel.create({ ...seed, vehicleId: vehicle._id })
    shipmentCount += 1
  }
}

export async function connectToDB() {
  if (isFallback()) return null
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (!process.env.MONGO_URL) {
    setFallback(true)
    return null
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 3000 })
      .then(async () => {
        await seedIfEmpty()
        return mongoose.connection
      })
      .catch(() => {
        connectionPromise = null
        setFallback(true)
        console.warn('MongoDB unavailable, local DB is used')
        return null
      })
  }
  return connectionPromise
}

export async function requireDb(req, res, next) {
  void res
  await connectToDB()
  next()
}

export { fallbackDb }

