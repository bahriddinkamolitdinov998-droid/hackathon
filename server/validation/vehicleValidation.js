import Joi from 'joi'

const messages = {
  'any.required': '{#label} majburiy',
  'string.empty': '{#label} majburiy',
  'string.min': '{#label} juda qisqa',
  'string.max': '{#label} juda uzun',
  'number.base': '{#label} son bo\'lishi kerak',
  'number.integer': '{#label} butun son bo\'lishi kerak',
  'number.min': '{#label} musbat butun son bo\'lishi kerak',
  'any.only': '{#label} noto\'g\'ri',
}

export const addVehicleValidationSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required().label('Mashina nomi'),
  plate: Joi.string().trim().uppercase().min(3).max(30).required().label('Davlat raqami'),
  driver: Joi.string().trim().min(2).max(120).required().label('Haydovchi'),
  capacityKg: Joi.number().integer().min(1).required().label('Sig\'im'),
  status: Joi.string().valid('available', 'on_trip', 'maintenance').default('available').label('Holat'),
}).messages(messages)

export const updateVehicleValidationSchema = addVehicleValidationSchema

export const vehicleQueryValidationSchema = Joi.object({
  status: Joi.string().valid('available', 'on_trip', 'maintenance').label('Holat'),
}).messages(messages)
