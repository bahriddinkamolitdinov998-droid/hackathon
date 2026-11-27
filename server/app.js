import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import cors from 'cors'
import express from 'express'
import swaggerJsdoc from 'swagger-jsdoc'
import swaggerUi from 'swagger-ui-express'
import { health } from './controllers/stats.controller.js'
import { requireDb } from './db.js'
import { errorHandler } from './errors.js'
import { shipment } from './routes/shipmentRoute.js'
import { stats } from './routes/statsRoute.js'
import { vehicle } from './routes/vehicleRoute.js'

const DIST_DIR = resolve('dist')

export function createApp() {
  const app = express()

  app.use(express.json({ limit: '1mb' }))
  app.use(cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  }))

  app.get('/api/health', health)
  app.use('/api', requireDb)
  app.use('/api', stats)
  app.use('/api/vehicles', vehicle)
  app.use('/api/shipments', shipment)

  const swaggerOptions = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'YukNazorat API',
        version: '1.0.0',
        description: 'Transport va logistika boshqaruvi REST API',
      },
      servers: [{ url: '/' }],
    },
    apis: ['./server/routes/*.js'],
  }
  let swaggerSpec
  try {
    swaggerSpec = swaggerJsdoc(swaggerOptions)
  } catch {
    swaggerSpec = { openapi: '3.0.0', info: { title: 'YukNazorat API', version: '1.0.0' }, paths: {} }
  }
  app.get('/api-docs/swagger.json', (req, res) => res.json(swaggerSpec))
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Bunday API manzili topilmadi' })
  })

  app.use(express.static(DIST_DIR))
  app.use((req, res) => {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Bu usul ruxsat etilmagan' })
    }
    const indexFile = resolve(DIST_DIR, 'index.html')
    if (!existsSync(indexFile)) {
      return res.status(404).json({ error: 'Frontend topilmadi: npm run build bajarilsin' })
    }
    return res.type('html').send(readFileSync(indexFile))
  })

  app.use(errorHandler)
  return app
}
