import mongoose from 'mongoose'
import { ShipmentModel } from './model/shipmentSchema.js'
import { VehicleModel } from './model/vehicleSchema.js'

let connectionPromise = null

async function seedIfEmpty() {
  if (process.env.SEED_DB === 'false') return
  if (await VehicleModel.countDocuments()) return

  const [first, second, third] = await VehicleModel.create([
    { name: 'Mercedes Actros', plate: '01A123AA', driver: 'Aziz Karimov', capacityKg: 24000, status: 'available' },
    { name: 'MAN TGX', plate: '30B456BB', driver: 'Rustam Allayev', capacityKg: 18000, status: 'on_trip' },
    { name: 'Kamaz 5490', plate: '80C789CC', driver: 'Sardor Aliyev', capacityKg: 12000, status: 'available' },
  ])

  await ShipmentModel.create([
    { cargo: 'Elektronika', weightKg: 8500, fromCity: 'Toshkent', toCity: 'Samarqand', vehicleId: first._id, status: 'in_transit' },
    { cargo: 'Mebel', weightKg: 4200, fromCity: 'Toshkent', toCity: 'Buxoro', vehicleId: second._id, status: 'pending' },
    { cargo: 'Qishloq xojaligi mahsuloti', weightKg: 11000, fromCity: 'Andijon', toCity: 'Toshkent', vehicleId: third._id, status: 'delivered' },
    { cargo: 'Kiyim-kechak', weightKg: 3200, fromCity: 'Namangan', toCity: 'Fargona', vehicleId: first._id, status: 'pending' },
  ])
}

export async function connectToDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (!process.env.MONGO_URL) throw new Error('MONGO_URL not configured')

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 8000 })
      .then(async () => {
        await seedIfEmpty()
        return mongoose.connection
      })
      .catch((error) => {
        connectionPromise = null
        throw error
      })
  }
  return connectionPromise
}

export async function requireDb(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next()
  try {
    await connectToDB()
    next()
  } catch {
    console.error('MongoDB connection error')
    res.status(503).json({ error: 'Ma\'lumotlar bazasiga ulanib bo\'lmadi' })
  }
}
