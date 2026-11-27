import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Badge, EmptyState, ErrorState, Field, LoadingState, Modal } from '../components/Ui.jsx'

const STATUSES = [
  { value: 'available', label: 'Bo\'sh' },
  { value: 'on_trip', label: 'Yo\'lda' },
  { value: 'maintenance', label: 'Ta\'mirlashda' },
]

const EMPTY_FORM = {
  name: '',
  plate: '',
  driver: '',
  capacityKg: '',
  status: 'available',
}

function formatNumber(value) {
  return new Intl.NumberFormat('uz-UZ').format(value || 0)
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const query = filter ? `?status=${filter}` : ''
    api(`/vehicles${query}`)
      .then((data) => {
        if (active) setVehicles(data)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [filter, reloadKey])

  function refresh() {
    setLoading(true)
    setError('')
    setReloadKey((value) => value + 1)
  }

  function openForm(vehicle) {
    setFormError('')
    setForm(vehicle
      ? {
          id: vehicle.id,
          name: vehicle.name,
          plate: vehicle.plate,
          driver: vehicle.driver,
          capacityKg: String(vehicle.capacityKg),
          status: vehicle.status,
        }
      : { ...EMPTY_FORM })
  }

  async function saveVehicle(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        name: form.name.trim(),
        plate: form.plate.trim().toUpperCase(),
        driver: form.driver.trim(),
        capacityKg: Number(form.capacityKg),
        status: form.status,
      }
      await api(form.id ? `/vehicles/${form.id}` : '/vehicles', {
        method: form.id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setForm(null)
      setNotice(form.id ? 'Mashina ma\'lumotlari yangilandi' : 'Mashina qo\'shildi')
      refresh()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function removeVehicle(vehicle) {
    if (!window.confirm(`"${vehicle.plate}" mashinasini o'chirishni tasdiqlang?`)) return
    try {
      await api(`/vehicles/${vehicle.id}`, { method: 'DELETE' })
      setNotice('Mashina o\'chirildi')
      refresh()
    } catch (err) {
      setNotice(err.message)
    }
  }

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <>
      <section className="page-head">
        <div>
          <p className="eyebrow">Park va resurslar</p>
          <h1>Transport vositalari</h1>
          <p className="lead">Mashinalar sig'imi, haydovchilar va bandlik holati bir joyda.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => openForm(null)}>
          + Mashina qo'shish
        </button>
      </section>

      {notice && <div className="notice" role="status" onClick={() => setNotice('')}>{notice}</div>}

      <section className="panel">
        <div className="panel__head">
          <h2>Avtopark</h2>
          <select
            value={filter}
            onChange={(event) => {
              setLoading(true)
              setError('')
              setFilter(event.target.value)
            }}
            aria-label="Mashina holati bo'yicha filtr"
          >
            <option value="">Barcha holatlar</option>
            {STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={refresh} />}
        {!loading && !error && vehicles.length === 0 && (
          <EmptyState title="Mashinalar topilmadi" text="Filterni o'zgartiring yoki yangi mashina qo'shing." />
        )}

        {!loading && !error && vehicles.length > 0 && (
          <div className="cards">
            {vehicles.map((vehicle) => {
              const percent = Math.min(100, Math.round((vehicle.activeLoadKg / vehicle.capacityKg) * 100))
              return (
                <article className="vehicle" key={vehicle.id}>
                  <div className="vehicle__top">
                    <div>
                      <h3>{vehicle.name}</h3>
                      <p className="muted">{vehicle.plate} · {vehicle.driver}</p>
                    </div>
                    <Badge status={vehicle.status} />
                  </div>
                  <div className="capacity">
                    <div className="capacity__label">
                      <span>Band sig'im</span>
                      <strong>{formatNumber(vehicle.activeLoadKg)} / {formatNumber(vehicle.capacityKg)} kg</strong>
                    </div>
                    <div className="capacity__bar"><span style={{ width: `${percent}%` }} /></div>
                    <p className="muted">{formatNumber(vehicle.freeCapacityKg)} kg bo'sh · {vehicle.activeShipments} faol yuk</p>
                  </div>
                  <div className="vehicle__actions">
                    <button type="button" className="btn btn--ghost" onClick={() => openForm(vehicle)}>Tahrirlash</button>
                    <button type="button" className="btn btn--danger" onClick={() => removeVehicle(vehicle)}>O'chirish</button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {form && (
        <Modal title={form.id ? 'Mashinani tahrirlash' : 'Yangi mashina'} onClose={() => setForm(null)}>
          <form onSubmit={saveVehicle} className="form">
            <Field label="Mashina nomi">
              <input required value={form.name} onChange={(event) => updateForm('name', event.target.value)} placeholder="Mercedes Actros" />
            </Field>
            <div className="form__grid">
              <Field label="Davlat raqami">
                <input required value={form.plate} onChange={(event) => updateForm('plate', event.target.value)} placeholder="01A123AA" />
              </Field>
              <Field label="Sig'im (kg)">
                <input required type="number" min="1" value={form.capacityKg} onChange={(event) => updateForm('capacityKg', event.target.value)} />
              </Field>
            </div>
            <Field label="Haydovchi">
              <input required value={form.driver} onChange={(event) => updateForm('driver', event.target.value)} placeholder="Ism familiya" />
            </Field>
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
