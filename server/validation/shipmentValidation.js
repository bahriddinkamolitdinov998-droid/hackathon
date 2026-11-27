import Joi from 'joi'

const messages = {
  'any.required': '{#label} majburiy',
  'string.empty': '{#label} majburiy',
  'string.min': '{#label} juda qisqa',
  'string.max': '{#label} juda uzun',
  'number.base': '{#label} son bo\'lishi kerak',
  'number.integer': '{#label} butun son bo\'lishi kerak',
  'number.min': '{#label} musbat butun son bo\'lishi kerak',
  'string.pattern.base': '{#label} noto\'g\'ri',
  'any.only': '{#label} noto\'g\'ri',
}

const statuses = ['pending', 'in_transit', 'delivered']
const objectId = /^(?:[a-f\d]{24}|\d+)$/i

export const addShipmentValidationSchema = Joi.object({
  cargo: Joi.string().trim().min(2).max(120).required().label('Yuk nomi'),
  weightKg: Joi.number().integer().min(1).required().label('Vazn'),
  fromCity: Joi.string().trim().min(2).max(60).required().label('Jo\'nash shahri'),
  toCity: Joi.string().trim().min(2).max(60).required().label('Yetib borish shahri'),
  vehicleId: Joi.string().pattern(objectId).required().label('Mashina'),
  status: Joi.string().valid(...statuses).default('pending').label('Holat'),
}).messages(messages)

export const updateShipmentValidationSchema = addShipmentValidationSchema

export const updateShipmentStatusValidationSchema = Joi.object({
  status: Joi.string().valid(...statuses).required().label('Holat'),
}).messages(messages)

export const shipmentQueryValidationSchema = Joi.object({
  status: Joi.string().valid(...statuses).label('Holat'),
  vehicleId: Joi.string().pattern(objectId).label('Mashina'),
  q: Joi.string().trim().max(120).allow('').label('Qidiruv'),
}).messages(messages)
