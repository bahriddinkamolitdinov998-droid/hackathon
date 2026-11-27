import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Badge, EmptyState, ErrorState, Field, LoadingState, Modal } from '../components/Ui.jsx'

const STATUSES = [
  { value: 'pending', label: 'Kutilmoqda' },
  { value: 'in_transit', label: 'Yo\'lda' },
  { value: 'delivered', label: 'Yetkazilgan' },
]

const EMPTY_FORM = {
  cargo: '',
  weightKg: '',
  fromCity: '',
  toCity: '',
  vehicleId: '',
  status: 'pending',
}

function formatNumber(value) {
  return new Intl.NumberFormat('uz-UZ').format(value || 0)
}

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [stats, setStats] = useState(null)
  const [filters, setFilters] = useState({ status: '', vehicleId: '', q: '' })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setFilters((current) => ({ ...current, q: search })), 250)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true
    const query = new URLSearchParams()
    if (filters.status) query.set('status', filters.status)
    if (filters.vehicleId) query.set('vehicleId', filters.vehicleId)
    if (filters.q) query.set('q', filters.q)

    Promise.all([
      api(`/shipments?${query}`),
      api('/vehicles'),
      api('/stats'),
    ])
      .then(([ shipmentsData, vehiclesData, statsData ]) => {
        if (!active) return
        setShipments(shipmentsData)
        setVehicles(vehiclesData)
        setStats(statsData)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [filters.status, filters.vehicleId, filters.q, reloadKey])

  function refresh() {
    setLoading(true)
    setError('')
    setReloadKey((value) => value + 1)
  }

  function openForm(shipment) {
    setFormError('')
    setForm(shipment
      ? {
          id: shipment.id,
          cargo: shipment.cargo,
          weightKg: String(shipment.weightKg),
          fromCity: shipment.fromCity,
          toCity: shipment.toCity,
          vehicleId: String(shipment.vehicleId),
          status: shipment.status,
        }
      : { ...EMPTY_FORM, vehicleId: vehicles[0] ? String(vehicles[0].id) : '' })
  }

  async function saveShipment(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        cargo: form.cargo.trim(),
        weightKg: Number(form.weightKg),
        fromCity: form.fromCity.trim(),
        toCity: form.toCity.trim(),
        vehicleId: form.vehicleId,
        status: form.status,
      }
      await api(form.id ? `/shipments/${form.id}` : '/shipments', {
        method: form.id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setForm(null)
      setNotice(form.id ? 'Yuk ma\'lumotlari yangilandi' : 'Yangi yuk qo\'shildi')
      refresh()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function removeShipment(shipment) {
    if (!window.confirm(`"${shipment.cargo}" yukini o'chirishni tasdiqlang?`)) return
    try {
      await api(`/shipments/${shipment.id}`, { method: 'DELETE' })
      setNotice('Yuk o\'chirildi')
      refresh()
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function changeStatus(shipment, status) {
    try {
      await api(`/shipments/${shipment.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setNotice('Holat yangilandi')
      refresh()
    } catch (err) {
      setNotice(err.message)
    }
  }

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function exportCsv() {
    const rows = [
      ['ID', 'Yuk', 'Og\'irlik (kg)', 'Qayerdan', 'Qayerga', 'Mashina', 'Holat', 'Sana'],
      ...shipments.map((shipment) => [
        shipment.id,
        shipment.cargo,
        shipment.weightKg,
        shipment.fromCity,
        shipment.toCity,
        shipment.vehiclePlate,
        shipment.status,
        shipment.createdAt,
      ]),
    ]
    const escapeCell = (cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`
    const csv = `\uFEFF${rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `yuklar-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    setNotice(`${shipments.length} ta yuk CSV faylga yuklandi`)
  }

  return (
    <>
      <section className="page-head">
        <div>
          <p className="eyebrow">Yuk tashish boshqaruvi</p>
          <h1>Yuklar va yetkazib berish</h1>
          <p className="lead">Buyurtmalarni kuzating, mashinaga taqsimlang va holatini boshqaring.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => openForm(null)}>
          + Yangi yuk
        </button>
      </section>

      <section className="stats" aria-label="Statistika">
        <div className="stat"><span>Jami yuklar</span><strong>{formatNumber(stats?.total)}</strong></div>
        <div className="stat"><span>Yo'lda</span><strong>{formatNumber(stats?.in_transit)}</strong></div>
        <div className="stat"><span>Yetkazilgan</span><strong>{formatNumber(stats?.delivered)}</strong></div>
        <div className="stat"><span>Faol yuk og'irligi</span><strong>{formatNumber(stats?.active_weight)} kg</strong></div>
      </section>

      {notice && <div className="notice" role="status" onClick={() => setNotice('')}>{notice}</div>}

      <section className="panel">
        <div className="panel__head">
          <div className="panel__title">
            <h2>Yuk ro'yxati</h2>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={exportCsv}
              disabled={shipments.length === 0 || loading}
            >
              CSV yuklash
            </button>
          </div>
          <div className="filters">
            <input
              type="search"
              placeholder="Yuk yoki shahar qidirish"
              value={search}
              onChange={(event) => {
                setLoading(true)
                setError('')
                setSearch(event.target.value)
              }}
              aria-label="Qidirish"
            />
            <select
              value={filters.status}
              onChange={(event) => {
                setLoading(true)
                setError('')
                setFilters((current) => ({ ...current, status: event.target.value }))
              }}
              aria-label="Holat bo'yicha filtr"
            >
              <option value="">Barcha holatlar</option>
              {STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <select
              value={filters.vehicleId}
              onChange={(event) => {
                setLoading(true)
                setError('')
                setFilters((current) => ({ ...current, vehicleId: event.target.value }))
              }}
              aria-label="Mashina bo'yicha filtr"
            >
              <option value="">Barcha mashinalar</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>{vehicle.plate}</option>
              ))}
            </select>
          </div>
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={refresh} />}
        {!loading && !error && shipments.length === 0 && (
          <EmptyState
            title="Yuklar topilmadi"
            text="Filtrlarni o'zgartiring yoki yangi yuk qo'shing."
          />
        )}

        {!loading && !error && shipments.length > 0 && (
          <div className="cards">
            {shipments.map((shipment) => (
              <article className="shipment" key={shipment.id}>
                <div className="shipment__top">
                  <div>
                    <h3>{shipment.cargo}</h3>
                    <p className="muted">#{shipment.id} · {shipment.createdAt}</p>
                  </div>
                  <Badge status={shipment.status} />
                </div>
                <div className="route">
                  <span>{shipment.fromCity}</span>
                  <span aria-hidden="true">→</span>
                  <span>{shipment.toCity}</span>
                </div>
                <dl className="details">
                  <div><dt>Og'irlik</dt><dd>{formatNumber(shipment.weightKg)} kg</dd></div>
                  <div><dt>Mashina</dt><dd>{shipment.vehiclePlate}</dd></div>
                  <div><dt>Haydovchi</dt><dd>{shipment.vehicleName}</dd></div>
                </dl>
                <div className="shipment__actions">
                  <label>
                    <span>Holat</span>
                    <select
                      value={shipment.status}
                      onChange={(event) => changeStatus(shipment, event.target.value)}
                      aria-label={`${shipment.cargo} holati`}
                    >
                      {STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </label>
                  <button type="button" className="btn btn--ghost" onClick={() => openForm(shipment)}>Tahrirlash</button>
                  <button type="button" className="btn btn--danger" onClick={() => removeShipment(shipment)}>O'chirish</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {form && (
        <Modal title={form.id ? 'Yukni tahrirlash' : 'Yangi yuk'} onClose={() => setForm(null)}>
          <form onSubmit={saveShipment} className="form">
            <Field label="Yuk nomi">
              <input required value={form.cargo} onChange={(event) => updateForm('cargo', event.target.value)} placeholder="Masalan: elektronika" />
            </Field>
            <div className="form__grid">
              <Field label="Og'irlik (kg)">
                <input required type="number" min="1" value={form.weightKg} onChange={(event) => updateForm('weightKg', event.target.value)} />
              </Field>
              <Field label="Mashina">
                <select required value={form.vehicleId} onChange={(event) => updateForm('vehicleId', event.target.value)}>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.plate} · {formatNumber(vehicle.freeCapacityKg)} kg bo'sh
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="form__grid">
              <Field label="Qayerdan">
                <input required value={form.fromCity} onChange={(event) => updateForm('fromCity', event.target.value)} placeholder="Toshkent" />
              </Field>
              <Field label="Qayerga">
                <input required value={form.toCity} onChange={(event) => updateForm('toCity', event.target.value)} placeholder="Samarqand" />
              </Field>
            </div>
            <Field label="Holat">
              <select value={form.status} onChange={(event) => updateForm('status', event.target.value)}>
                {STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>
            {formError && <div className="form__error" role="alert">{formError}</div>}
            <div className="form__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setForm(null)}>Bekor qilish</button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
