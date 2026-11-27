import { Router } from 'express'
import {
  addShipment,
  deleteShipment,
  getShipmentById,
  getShipments,
  updateShipment,
  updateShipmentStatus,
} from '../controllers/shipment.controller.js'
import { validationShchema } from '../middleware/validation.js'
import {
  addShipmentValidationSchema,
  shipmentQueryValidationSchema,
  updateShipmentStatusValidationSchema,
  updateShipmentValidationSchema,
} from '../validation/shipmentValidation.js'

const shipment = Router()

/**
 * @swagger
 * /api/shipments:
 *   get:
 *     summary: Yuklar ro'yxati (status, vehicleId, q bo'yicha filtr)
 *     tags: [Shipments]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, in_transit, delivered]
 *       - in: query
 *         name: vehicleId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Yuklar ro'yxati
 */
shipment.get('/', validationShchema(shipmentQueryValidationSchema, 'query'), getShipments)

/**
 * @swagger
 * /api/shipments:
 *   post:
 *     summary: Yangi yuk qo'shish
 *     tags: [Shipments]
 *     responses:
 *       201:
 *         description: Yuk yaratildi
 *       400:
 *         description: Ma'lumot xato
 *       409:
 *         description: Mashina sig'imi oshib ketdi
 */
shipment.post('/', validationShchema(addShipmentValidationSchema), addShipment)

/**
 * @swagger
 * /api/shipments/{id}:
 *   get:
 *     summary: Yukni ID bo'yicha olish
 *     tags: [Shipments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Yuk topildi
 *       404:
 *         description: Yuk topilmadi
 */
shipment.get('/:id', getShipmentById)

/**
 * @swagger
 * /api/shipments/{id}:
 *   put:
 *     summary: Yukni tahrirlash
 *     tags: [Shipments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Yuk yangilandi
 *       409:
 *         description: Mashina sig'imi oshib ketdi
 */
shipment.put('/:id', validationShchema(updateShipmentValidationSchema), updateShipment)

/**
 * @swagger
 * /api/shipments/{id}:
 *   patch:
 *     summary: Yuk holatini o'zgartirish
 *     tags: [Shipments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Holat yangilandi
 *       400:
 *         description: Holat noto'g'ri
 */
shipment.patch('/:id', validationShchema(updateShipmentStatusValidationSchema), updateShipmentStatus)

/**
 * @swagger
 * /api/shipments/{id}:
 *   delete:
 *     summary: Yukni o'chirish
 *     tags: [Shipments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       204:
 *         description: Yuk o'chirildi
 *       404:
 *         description: Yuk topilmadi
 */
shipment.delete('/:id', deleteShipment)

export { shipment }
