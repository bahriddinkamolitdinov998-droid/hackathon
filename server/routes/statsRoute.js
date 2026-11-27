import { Router } from 'express'
import { getStats } from '../controllers/stats.controller.js'

const stats = Router()

stats.get('/stats', getStats)

export { stats }
