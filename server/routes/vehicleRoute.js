import { Router } from 'express'
import {
  addVehicle,
  deleteVehicle,
  getVehicleById,
  getVehicles,
  updateVehicle,
} from '../controllers/vehicle.controller.js'
import { validationShchema } from '../middleware/validation.js'
import {
  addVehicleValidationSchema,
  updateVehicleValidationSchema,
  vehicleQueryValidationSchema,
} from '../validation/vehicleValidation.js'

const vehicle = Router()

/**
 * @swagger
 * /api/vehicles:
 *   get:
 *     summary: Mashinalar ro'yxati
 *     tags: [Vehicles]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [available, on_trip, maintenance]
 *     responses:
 *       200:
 *         description: Mashinalar ro'yxati
 */
vehicle.get('/', validationShchema(vehicleQueryValidationSchema, 'query'), getVehicles)

/**
 * @swagger
 * /api/vehicles:
 *   post:
 *     summary: Yangi mashina qo'shish
 *     tags: [Vehicles]
 *     responses:
 *       201:
 *         description: Mashina yaratildi
 *       400:
 *         description: Ma'lumot xato
 *       409:
 *         description: Raqam takrorlanadi
 */
vehicle.post('/', validationShchema(addVehicleValidationSchema), addVehicle)

/**
 * @swagger
 * /api/vehicles/{id}:
 *   get:
 *     summary: Mashinani ID bo'yicha olish
 *     tags: [Vehicles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Mashina topildi
 *       404:
 *         description: Mashina topilmadi
 */
vehicle.get('/:id', getVehicleById)

/**
 * @swagger
 * /api/vehicles/{id}:
 *   put:
 *     summary: Mashinani tahrirlash
 *     tags: [Vehicles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Mashina yangilandi
 *       404:
 *         description: Mashina topilmadi
 *       409:
 *         description: Biznes qoidasi buzildi
 */
vehicle.put('/:id', validationShchema(updateVehicleValidationSchema), updateVehicle)

/**
 * @swagger
 * /api/vehicles/{id}:
 *   delete:
 *     summary: Mashinani o'chirish
 *     tags: [Vehicles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       204:
 *         description: Mashina o'chirildi
 *       409:
 *         description: Mashinaga yuk biriktirilgan
 */
vehicle.delete('/:id', deleteVehicle)

export { vehicle }
