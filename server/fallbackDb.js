import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { shipmentSeeds, vehicleSeeds } from './seedData.js'

const dbPath = resolve(process.env.DB_PATH || (process.env.VERCEL ? '/tmp/logistics.db' : './data/logistics.db'))
mkdirSync(dirname(dbPath), { recursive: true })

const db = new DatabaseSync(dbPath)

db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    plate TEXT NOT NULL UNIQUE,
    driver TEXT NOT NULL,
    capacity_kg INTEGER NOT NULL CHECK (capacity_kg > 0),
    status TEXT NOT NULL DEFAULT 'available'
      CHECK (status IN ('available', 'on_trip', 'maintenance')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS shipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cargo TEXT NOT NULL,
    weight_kg INTEGER NOT NULL CHECK (weight_kg > 0),
    from_city TEXT NOT NULL,
    to_city TEXT NOT NULL,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'in_transit', 'delivered')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_shipments_vehicle ON shipments(vehicle_id);
`)

function idByPlate(plate) {
  return db.prepare('SELECT id FROM vehicles WHERE plate = ?').get(plate)?.id
}

if (process.env.SEED_DB !== 'false') {
  for (const vehicle of vehicleSeeds) {
    if (db.prepare('SELECT COUNT(*) AS count FROM vehicles').get().count >= vehicleSeeds.length) break
    if (idByPlate(vehicle.plate)) continue
    db.prepare(`
      INSERT INTO vehicles (name, plate, driver, capacity_kg, status) VALUES (?, ?, ?, ?, ?)
    `).run(vehicle.name, vehicle.plate, vehicle.driver, vehicle.capacityKg, vehicle.status)
  }

  for (const shipment of shipmentSeeds) {
    if (db.prepare('SELECT COUNT(*) AS count FROM shipments').get().count >= shipmentSeeds.length) break
    const vehicleId = idByPlate(shipment.plate)
    if (!vehicleId) continue
    const exists = db.prepare('SELECT id FROM shipments WHERE cargo = ? AND vehicle_id = ?')
      .get(shipment.cargo, vehicleId)
    if (exists) continue
    db.prepare(`
      INSERT INTO shipments (cargo, weight_kg, from_city, to_city, vehicle_id, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(shipment.cargo, shipment.weightKg, shipment.fromCity, shipment.toCity, vehicleId, shipment.status)
  }
}

function close() {
  db.close()
}

function vehicleView(row) {
  if (!row) return null
  return {
    id: String(row.id),
    name: row.name,
    plate: row.plate,
    driver: row.driver,
    capacityKg: row.capacity_kg,
    status: row.status,
    activeLoadKg: row.active_load_kg,
    activeShipments: row.active_shipments || 0,
    freeCapacityKg: row.capacity_kg - row.active_load_kg,
    createdAt: row.created_at,
  }
}

function shipmentView(row) {
  if (!row) return null
  return {
    id: String(row.id),
    cargo: row.cargo,
    weightKg: row.weight_kg,
    fromCity: row.from_city,
    toCity: row.to_city,
    vehicleId: String(row.vehicle_id),
    vehicleName: row.vehicle_name || '',
    vehiclePlate: row.vehicle_plate || '',
    vehicleCapacityKg: row.vehicle_capacity_kg || 0,
    vehicleStatus: row.vehicle_status || '',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const VEHICLE_QUERY = `
  SELECT v.*,
    COALESCE(SUM(CASE WHEN s.status != 'delivered' THEN s.weight_kg ELSE 0 END), 0) AS active_load_kg,
    SUM(CASE WHEN s.status != 'delivered' THEN 1 ELSE 0 END) AS active_shipments
  FROM vehicles v LEFT JOIN shipments s ON s.vehicle_id = v.id
`

const SHIPMENT_QUERY = `
  SELECT s.*, v.name AS vehicle_name, v.plate AS vehicle_plate,
    v.capacity_kg AS vehicle_capacity_kg, v.status AS vehicle_status
  FROM shipments s JOIN vehicles v ON v.id = s.vehicle_id
`

const Vehicle = {
  async findAll(status) {
    const rows = status
      ? db.prepare(`${VEHICLE_QUERY} WHERE v.status = ? GROUP BY v.id ORDER BY v.id`).all(status)
      : db.prepare(`${VEHICLE_QUERY} GROUP BY v.id ORDER BY v.id`).all()
    return rows.map(vehicleView)
  },
  async findById(id) {
    return vehicleView(db.prepare(`${VEHICLE_QUERY} WHERE v.id = ? GROUP BY v.id`).get(id))
  },
  async findByPlate(plate, excludeId = null) {
    return db.prepare('SELECT id FROM vehicles WHERE plate = ? AND id != ?').get(plate, excludeId || 0)
  },
  async findByIdRaw(id) {
    return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id)
  },
  async activeLoad(id) {
    const row = db.prepare(`
      SELECT COALESCE(SUM(weight_kg), 0) AS used, COUNT(*) AS count
      FROM shipments WHERE vehicle_id = ? AND status != 'delivered'
    `).get(id)
    return { used: row.used, count: row.count }
  },
  async usedWeight(id, excludeId = null) {
    return db.prepare(`
      SELECT COALESCE(SUM(weight_kg), 0) AS used FROM shipments
      WHERE vehicle_id = ? AND status != 'delivered' AND id != ?
    `).get(id, excludeId || 0).used
  },
  async create(data) {
    const result = db.prepare(`
      INSERT INTO vehicles (name, plate, driver, capacity_kg, status) VALUES (?, ?, ?, ?, ?)
    `).run(data.name, data.plate, data.driver, data.capacityKg, data.status)
    return this.findById(result.lastInsertRowid)
  },
  async updateById(id, data) {
    db.prepare(`
      UPDATE vehicles SET name = ?, plate = ?, driver = ?, capacity_kg = ?, status = ? WHERE id = ?
    `).run(data.name, data.plate, data.driver, data.capacityKg, data.status, id)
    return this.findById(id)
  },
  async remove(id) {
    return db.prepare('DELETE FROM vehicles WHERE id = ?').run(id).changes > 0
  },
}

const Shipment = {
  async findAll(filters) {
    const conditions = []
    const params = []
    if (filters.status) {
      conditions.push('s.status = ?')
      params.push(filters.status)
    }
    if (filters.vehicleId) {
      conditions.push('s.vehicle_id = ?')
      params.push(filters.vehicleId)
    }
    if (filters.q) {
      conditions.push('(s.cargo LIKE ? OR s.from_city LIKE ? OR s.to_city LIKE ?)')
      params.push(`%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`)
    }
    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''
    return db.prepare(`${SHIPMENT_QUERY}${where} ORDER BY s.id DESC`).all(...params).map(shipmentView)
  },
  async findById(id) {
    return shipmentView(db.prepare(`${SHIPMENT_QUERY} WHERE s.id = ?`).get(id))
  },
  async findByIdRaw(id) {
    return db.prepare('SELECT * FROM shipments WHERE id = ?').get(id)
  },
  async countByVehicle(id) {
    return db.prepare('SELECT COUNT(*) AS count FROM shipments WHERE vehicle_id = ?').get(id).count
  },
  async create(data) {
    const result = db.prepare(`
      INSERT INTO shipments (cargo, weight_kg, from_city, to_city, vehicle_id, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(data.cargo, data.weightKg, data.fromCity, data.toCity, data.vehicleId, data.status)
    return this.findById(result.lastInsertRowid)
  },
  async updateById(id, data) {
    db.prepare(`
      UPDATE shipments SET cargo = ?, weight_kg = ?, from_city = ?, to_city = ?,
        vehicle_id = ?, status = ?, updated_at = datetime('now') WHERE id = ?
    `).run(data.cargo, data.weightKg, data.fromCity, data.toCity, data.vehicleId, data.status, id)
    return this.findById(id)
  },
  async updateStatus(id, status) {
    db.prepare("UPDATE shipments SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id)
    return this.findById(id)
  },
  async remove(id) {
    return db.prepare('DELETE FROM shipments WHERE id = ?').run(id).changes > 0
  },
  async dashboard() {
    return {
      total: db.prepare('SELECT COUNT(*) AS value FROM shipments').get().value,
      in_transit: db.prepare("SELECT COUNT(*) AS value FROM shipments WHERE status = 'in_transit'").get().value,
      delivered: db.prepare("SELECT COUNT(*) AS value FROM shipments WHERE status = 'delivered'").get().value,
      available_vehicles: db.prepare("SELECT COUNT(*) AS value FROM vehicles WHERE status = 'available'").get().value,
      active_weight: db.prepare("SELECT COALESCE(SUM(weight_kg), 0) AS value FROM shipments WHERE status != 'delivered'").get().value,
    }
  },
}

export const fallbackDb = { Vehicle, Shipment, close }
