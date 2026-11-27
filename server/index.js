import 'dotenv/config'
import { createApp } from './app.js'
import { connectToDB } from './db.js'

const app = createApp()
const PORT = Number(process.env.PORT) || 3001

connectToDB().catch(() => console.error('MongoDB connection error'))

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`)
  console.log(`Swagger docs at http://localhost:${PORT}/api-docs`)
})
