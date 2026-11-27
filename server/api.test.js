import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, it } from 'node:test'

process.env.NODE_ENV = 'test'

const { Vehicle } = await import('./model/vehicleSchema.js')
const { Shipment } = await import('./model/shipmentSchema.js')
const { createApp } = await import('./app.js')

const server = createServer(createApp())
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

after(() => server.close())

let counter = 10
function newId() {
  counter += 1
  return String(counter).padStart(24, '0')
}

const vehicles = [
  {
    id: '507f1f77bcf86cd799439011',
    name: 'Seed mashina',
    plate: '01A123AA',
    driver: 'Seed haydovchi',
    capacityKg: 1000,
    status: 'available',
  },
]

const shipments = [
  {
    id: '507f1f77bcf86cd799439021',
    cargo: 'Seed yuk',
    weightKg: 100,
    fromCity: 'Toshkent',
    toCity: 'Samarqand',
    vehicleId: vehicles[0].id,
    status: 'pending',
  },
]

function activeLoad(id) {
  const rows = shipments.filter((item) => item.vehicleId === id && item.status !== 'delivered')
  return { used: rows.reduce((sum, item) => sum + item.weightKg, 0), count: rows.length }
}

function vehicleView(vehicle) {
  if (!vehicle) return null
  const active = activeLoad(vehicle.id)
  return {
    ...vehicle,
    activeLoadKg: active.used,
    activeShipments: active.count,
    freeCapacityKg: vehicle.capacityKg - active.used,
  }
}

function shipmentView(shipment) {
  if (!shipment) return null
  const vehicle = vehicles.find((item) => item.id === shipment.vehicleId) || {}
  return {
    ...shipment,
    vehicleName: vehicle.name || '',
    vehiclePlate: vehicle.plate || '',
    vehicleCapacityKg: vehicle.capacityKg || 0,
  }
}

Object.assign(Vehicle, {
  async findAll(status) {
    return vehicles
      .filter((vehicle) => !status || vehicle.status === status)
      .map(vehicleView)
  },
  async findById(id) {
    return vehicleView(vehicles.find((vehicle) => vehicle.id === id))
  },
  async findByPlate(plate, excludeId = null) {
    return vehicles.find((vehicle) => vehicle.plate === plate && vehicle.id !== excludeId)
  },
  async findByIdRaw(id) {
    return vehicles.find((vehicle) => vehicle.id === id)
  },
  async activeLoad(id) {
    return activeLoad(id)
  },
  async usedWeight(id, excludeId = null) {
    return shipments
      .filter((item) => item.vehicleId === id && item.status !== 'delivered' && item.id !== excludeId)
      .reduce((sum, item) => sum + item.weightKg, 0)
  },
  async create(data) {
    const vehicle = { id: newId(), ...data }
    vehicles.push(vehicle)
    return vehicleView(vehicle)
  },
  async updateById(id, data) {
    const vehicle = vehicles.find((item) => item.id === id)
    Object.assign(vehicle, data)
    return vehicleView(vehicle)
  },
  async remove(id) {
    const index = vehicles.findIndex((vehicle) => vehicle.id === id)
    if (index === -1) return false
    vehicles.splice(index, 1)
    return true
  },
})

Object.assign(Shipment, {
  async findAll(filters) {
    return shipments
      .filter((item) => !filters.status || item.status === filters.status)
      .filter((item) => !filters.vehicleId || item.vehicleId === filters.vehicleId)
      .filter((item) => !filters.q || item.cargo.toLowerCase().includes(filters.q.toLowerCase()))
      .map(shipmentView)
  },
  async findById(id) {
    return shipmentView(shipments.find((item) => item.id === id))
  },
  async findByIdRaw(id) {
    return shipments.find((item) => item.id === id)
  },
  async countByVehicle(id) {
    return shipments.filter((item) => item.vehicleId === id).length
  },
  async create(data) {
    const shipment = { id: newId(), ...data }
    shipments.push(shipment)
    return shipmentView(shipment)
  },
  async updateById(id, data) {
    const shipment = shipments.find((item) => item.id === id)
    Object.assign(shipment, data)
    return shipmentView(shipment)
  },
  async updateStatus(id, status) {
    const shipment = shipments.find((item) => item.id === id)
    shipment.status = status
    return shipmentView(shipment)
  },
  async remove(id) {
    const index = shipments.findIndex((item) => item.id === id)
    if (index === -1) return false
    shipments.splice(index, 1)
    return true
  },
  async dashboard() {
    return {
      total: shipments.length,
      in_transit: shipments.filter((item) => item.status === 'in_transit').length,
      delivered: shipments.filter((item) => item.status === 'delivered').length,
      available_vehicles: vehicles.filter((item) => item.status === 'available').length,
      active_weight: activeLoad(vehicles[0].id).used,
    }
  },
})

async function request(path, method = 'GET', body) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

let testVehicleId
let testShipmentId

it('health va statistika endpointlari ishlaydi', async () => {
  assert.equal((await request('/api/health')).body.data.status, 'ok')
  const stats = await request('/api/stats')
  assert.equal(stats.status, 200)
  assert.ok(stats.body.data.total >= 1)
})

it('mashina yaratiladi, takroriy raqam va noto\'g\'ri ma\'lumot rad etiladi', async () => {
  const created = await request('/api/vehicles', 'POST', {
    name: 'Test yuk mashinasi',
    plate: 'test01',
    driver: 'Test haydovchi',
    capacityKg: 100,
    status: 'available',
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.data.plate, 'TEST01')
  testVehicleId = created.body.data.id

  const duplicate = await request('/api/vehicles', 'POST', {
    name: 'Boshqa mashina',
    plate: 'TEST01',
    driver: 'Haydovchi',
    capacityKg: 500,
  })
  assert.equal(duplicate.status, 409)

  const invalid = await request('/api/vehicles', 'POST', { name: '', capacityKg: -5 })
  assert.equal(invalid.status, 400)
  assert.ok(invalid.body.details.capacityKg)
})

it('yuk yaratiladi va filtrlanadi', async () => {
  const created = await request('/api/shipments', 'POST', {
    cargo: 'Test yuk',
    weightKg: 80,
    fromCity: 'Toshkent',
    toCity: 'Andijon',
    vehicleId: testVehicleId,
    status: 'pending',
  })
  assert.equal(created.status, 201)
  testShipmentId = created.body.data.id

  const filtered = await request('/api/shipments?status=pending&q=Test%20yuk')
  assert.equal(filtered.status, 200)
  assert.equal(filtered.body.data.length, 1)
  assert.equal(filtered.body.data[0].id, testShipmentId)

  const byVehicle = await request(`/api/shipments?vehicleId=${testVehicleId}`)
  assert.equal(byVehicle.status, 200)
  assert.equal(byVehicle.body.data.length, 1)
})

it('mashina sigimi biznes qoidasi buzilishining oldini oladi', async () => {
  const overflow = await request('/api/shipments', 'POST', {
    cargo: 'Og\'ir yuk',
    weightKg: 50,
    fromCity: 'Toshkent',
    toCity: 'Namangan',
    vehicleId: testVehicleId,
  })
  assert.equal(overflow.status, 409)
  assert.match(overflow.body.error, /sig'im/)

  const delivered = await request(`/api/shipments/${testShipmentId}`, 'PATCH', {
    status: 'delivered',
  })
  assert.equal(delivered.status, 200)

  const allowed = await request('/api/shipments', 'POST', {
    cargo: 'Yengil yuk',
    weightKg: 50,
    fromCity: 'Toshkent',
    toCity: 'Namangan',
    vehicleId: testVehicleId,
  })
  assert.equal(allowed.status, 201)

  const capacity = await request(`/api/vehicles/${testVehicleId}`, 'PUT', {
    name: 'Test yuk mashinasi',
    plate: 'TEST01',
    driver: 'Test haydovchi',
    capacityKg: 40,
    status: 'available',
  })
  assert.equal(capacity.status, 409)

  const blockedVehicle = await request(`/api/vehicles/${testVehicleId}`, 'DELETE')
  assert.equal(blockedVehicle.status, 409)
})

it('CRUD oxirgi nuqtalari to\'g\'ri status kodlarini qaytaradi', async () => {
  const linked = await request(`/api/shipments?vehicleId=${testVehicleId}`)
  for (const shipment of linked.body.data.filter((item) => item.id !== testShipmentId)) {
    assert.equal((await request(`/api/shipments/${shipment.id}`, 'DELETE')).status, 204)
  }

  const updated = await request(`/api/shipments/${testShipmentId}`, 'PUT', {
    cargo: 'Yangilangan yuk',
    weightKg: 80,
    fromCity: 'Samarqand',
    toCity: 'Buxoro',
    vehicleId: testVehicleId,
    status: 'in_transit',
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.data.cargo, 'Yangilangan yuk')

  assert.equal((await request(`/api/shipments/${testShipmentId}`, 'DELETE')).status, 204)
  const missing = await request(`/api/shipments/${testShipmentId}`)
  assert.equal(missing.status, 404)
  assert.ok(missing.body.error)
  assert.equal((await request(`/api/vehicles/${testVehicleId}`, 'DELETE')).status, 204)
  assert.equal((await request(`/api/vehicles/${testVehicleId}`)).status, 404)
})
