import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSelect, CRow, CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilPencil, cilTrash } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import ConfirmModal from '../../../components/ConfirmModal'
import apiClient, { getCached } from '../../../../services/api'

const today = () => new Date().toISOString().slice(0, 10)
const createRateGroup = () => ({
  groupId: `${Date.now()}-${Math.random()}`,
  serviceId: '',
  startDate: today(),
  endDate: '',
  rates: [],
})
const initialValues = () => ({ serviceId: '', periods: [], rateGroups: [createRateGroup()] })

const formatRupiah = value => {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits ? Number(digits).toLocaleString('id-ID') : ''
}

const isPeriodActive = period => {
  const now = new Date()
  const currentDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  return Boolean(period.startDate && period.startDate <= currentDate && (!period.endDate || period.endDate >= currentDate))
}

const formatDate = value => {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}

const DatePicker = ({ label, value, onChange, min, required = false, disabled = false, clearable = false }) => {
  const [open, setOpen] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const source = value || min || today()
    const [year, month] = source.split('-').map(Number)
    return new Date(year, month - 1, 1)
  })
  const pickerRef = useRef(null)
  const year = visibleMonth.getFullYear()
  const month = visibleMonth.getMonth()
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  while (cells.length % 7) cells.push(null)
  const minimum = min ? new Date(`${min}T00:00:00`) : null
  const selected = value ? new Date(`${value}T00:00:00`) : null
  const monthLabel = visibleMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })

  useEffect(() => {
    if (!open) return undefined
    const closeOutside = event => {
      if (!pickerRef.current?.contains(event.target)) setOpen(false)
    }
    const closeEscape = event => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeEscape)
    }
  }, [open])

  useEffect(() => {
    if (value) {
      const [selectedYear, selectedMonth] = value.split('-').map(Number)
      setVisibleMonth(new Date(selectedYear, selectedMonth - 1, 1))
    }
  }, [value])

  return (
    <div className="position-relative" ref={pickerRef}>
      <label className="form-label fw-semibold">{label}{required && <span className="text-danger"> *</span>}</label>
      <CButton
        type="button"
        color="secondary"
        variant="outline"
        className="d-flex align-items-center justify-content-between w-100 text-start bg-body"
        style={{ minHeight: '44px', height: '44px', padding: '0 0.75rem', lineHeight: 1.4, boxSizing: 'border-box' }}
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        <span className={value ? '' : 'text-body-secondary'} style={{ display: 'flex', alignItems: 'center', minHeight: '24px' }}>
          {value ? formatDate(value) : 'Pilih tanggal'}
        </span>
        <span className="d-inline-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '20px', height: '24px', lineHeight: 1 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
        </span>
      </CButton>
      {required && <input tabIndex={-1} aria-hidden="true" required value={value} onChange={() => {}} className="position-absolute opacity-0" style={{ width: 1, height: 1, bottom: 0, left: 0 }} />}
      {open && (
        <div className="position-absolute start-0 mt-2 p-3 bg-body border rounded-3 shadow" style={{ zIndex: 1100, width: 'min(320px, calc(100vw - 48px))' }}>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <CButton size="sm" color="secondary" variant="ghost" type="button" aria-label="Bulan sebelumnya" onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}>‹</CButton>
            <strong className="text-capitalize">{monthLabel}</strong>
            <CButton size="sm" color="secondary" variant="ghost" type="button" aria-label="Bulan berikutnya" onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}>›</CButton>
          </div>
          <div className="d-grid text-center small text-body-secondary mb-2" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(day => <div key={day} className="py-1 fw-semibold">{day}</div>)}
          </div>
          <div className="d-grid text-center" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {cells.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />
              const date = new Date(year, month, day)
              const dateValue = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const isDisabled = Boolean(minimum && date < minimum)
              const isSelected = Boolean(selected && date.toDateString() === selected.toDateString())
              const isToday = date.toDateString() === new Date().toDateString()
              return <button key={dateValue} type="button" disabled={isDisabled} onClick={() => { onChange(dateValue); setOpen(false) }} className={`btn btn-sm rounded-circle p-0 ${isSelected ? 'btn-primary' : isToday ? 'border border-primary text-primary' : 'btn-ghost'}`} style={{ width: 34, height: 34, opacity: isDisabled ? 0.35 : 1 }}>{day}</button>
            })}
          </div>
          <div className="d-flex justify-content-between align-items-center border-top mt-3 pt-2">
            {clearable ? <CButton size="sm" color="secondary" variant="ghost" type="button" onClick={() => { onChange(''); setOpen(false) }}>Hapus tanggal</CButton> : <span />}
            <CButton size="sm" color="primary" variant="ghost" type="button" onClick={() => { onChange(today()); setOpen(false) }} disabled={Boolean(minimum && new Date(`${today()}T00:00:00`) < minimum)}>Hari ini</CButton>
          </div>
        </div>
      )}
    </div>
  )
}

const IncentiveSchemeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(() => initialValues())
  const [options, setOptions] = useState({ services: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editingPeriodId, setEditingPeriodId] = useState('')
  const [deletePeriodTarget, setDeletePeriodTarget] = useState(null)
  const [deletingPeriod, setDeletingPeriod] = useState(false)
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false)
  const [serviceSearch, setServiceSearch] = useState('')
  const serviceDropdownRef = useRef(null)

  useEffect(() => {
    if (!serviceDropdownOpen) return undefined
    const handleOutsideClick = event => {
      if (!serviceDropdownRef.current?.contains(event.target)) {
        setServiceDropdownOpen(false)
        setServiceSearch('')
      }
    }
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        setServiceDropdownOpen(false)
        setServiceSearch('')
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [serviceDropdownOpen])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const load = async () => {
      setLoading(true)
      try {
        const requests = [getCached('/services/incentive-options', { params: id ? { incentiveSchemeId: id } : {} })]
        if (id) requests.push(apiClient.get(`/incentive-schemes/${id}`, { signal: controller.signal }))
        const results = await Promise.all(requests)
        if (!active) return
        const optionData = results[0].data
        setOptions({ services: optionData.data || [] })
        if (id) {
          const scheme = results[1].data.data || {}
          const periods = (scheme.periods || []).map(period => ({
            incentivePeriodId: period.incentivePeriodId,
            startDate: period.startDate || today(),
            endDate: period.endDate || '',
            rates: (period.rates || []).map(rate => ({
              processStageId: rate.processStageId,
              processStageName: rate.processStageName || '',
              amount: String(rate.amount ?? '').replace(/\D/g, ''),
              isNew: false,
              enabled: true,
            })),
          }))
          setValues({
            serviceId: scheme.serviceId || '',
            periods,
            rateGroups: [],
          })
        } else {
          setValues(initialValues())
        }
      } catch (e) {
        if (!active || e.code === 'ERR_CANCELED') return
        const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
        setError(validation || e.response?.data?.message || 'Gagal memuat tarif insentif.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false; controller.abort() }
  }, [id])

  const change = (key, value) => setValues(current => ({ ...initialValues(), ...current, [key]: value }))
  const buildRates = (serviceId, startDate = today(), endDate = '') => {
    const service = options.services.find(item => item.serviceId === serviceId)
    return (service?.processStages || []).map(stage => ({
      serviceId,
      processStageId: stage.processStageId,
      processStageName: stage.name,
      amount: '',
      enabled: false,
      startDate,
      endDate,
      isNew: true,
    }))
  }

  const selectedServiceId = values.serviceId || values.rateGroups?.[0]?.serviceId || ''
  const filteredServices = options.services.filter(item => item.name.toLowerCase().includes(serviceSearch.trim().toLowerCase()))

  const headingActions = (
    <CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/incentive-schemes')}>
      <CIcon icon={cilArrowLeft} className="me-1" />Kembali
    </CButton>
  )

  const changeService = serviceId => setValues(current => ({
    ...current,
    serviceId,
    rateGroups: (current.rateGroups || []).map(group => ({
      ...group,
      serviceId,
      rates: buildRates(serviceId, group.startDate, group.endDate),
    })),
  }))

  const editPeriod = period => {
    setEditingPeriodId(period.incentivePeriodId)
    setValues(current => {
      const service = options.services.find(item => item.serviceId === current.serviceId)
      const existingRates = period.rates || []
      const isFuturePeriod = Boolean(period.startDate && period.startDate > today())
      const rates = isFuturePeriod && service?.processStages?.length
        ? service.processStages.map(stage => {
          const existingRate = existingRates.find(rate => rate.processStageId === stage.processStageId)
          return existingRate
            ? { ...existingRate, enabled: true, isNew: false }
            : {
              processStageId: stage.processStageId,
              processStageName: stage.name || '-',
              amount: '',
              enabled: false,
              isNew: true,
            }
        })
        : existingRates.map(rate => ({ ...rate, enabled: true, isNew: false }))

      return {
        ...current,
        rateGroups: [{
          ...createRateGroup(),
          incentivePeriodId: period.incentivePeriodId,
          serviceId: current.serviceId,
          startDate: period.startDate,
          endDate: period.endDate,
          rates,
        }],
      }
    })
  }

  const addRateGroup = () => setValues(current => {
    if ((current.rateGroups || []).length >= 1) return current
    const serviceId = current.serviceId || current.rateGroups?.[0]?.serviceId || ''
    return {
      ...current,
      rateGroups: [...(current.rateGroups || []), {
        ...createRateGroup(),
        serviceId,
        rates: buildRates(serviceId),
      }],
    }
  })
  const changeGroupField = (groupId, key, value) => setValues(current => ({
    ...current,
    rateGroups: (current.rateGroups || []).map(group => group.groupId === groupId ? {
      ...group,
      [key]: value,
      rates: group.rates.map(rate => ({ ...rate, [key]: value })),
    } : group),
  }))
  const toggleGroupRate = (groupId, processStageId, enabled) => setValues(current => ({
    ...current,
    rateGroups: current.rateGroups.map(group => group.groupId === groupId ? {
      ...group,
      rates: group.rates.map(rate => rate.processStageId === processStageId ? { ...rate, enabled } : rate),
    } : group),
  }))
  const changeGroupRate = (groupId, processStageId, amount) => setValues(current => ({
    ...current,
    rateGroups: current.rateGroups.map(group => group.groupId === groupId ? {
      ...group,
      rates: group.rates.map(rate => rate.processStageId === processStageId ? { ...rate, amount } : rate),
    } : group),
  }))
  const removeRateGroup = groupId => setValues(current => ({ ...current, rateGroups: current.rateGroups.filter(group => group.groupId !== groupId) }))

  const save = async (event, groupId = null) => {
    event?.preventDefault()
    setSaving(true)
    setError('')
    try {
      const groupsToSave = groupId ? (values.rateGroups || []).filter(group => group.groupId === groupId) : (values.rateGroups || [])
      const hasValidRates = groupsToSave.some(group => group.rates.some(rate => rate.enabled && rate.amount !== ''))
      if (!hasValidRates) {
        setError('Pilih minimal satu tahapan proses dan isi nominal insentifnya.')
        setSaving(false)
        return
      }
      const payload = {
        serviceId: selectedServiceId,
        periods: groupsToSave.map(group => ({
          incentivePeriodId: group.incentivePeriodId || null,
          startDate: group.startDate,
          endDate: group.endDate || null,
          rates: (group.rates || []).filter(rate => rate.enabled).map(rate => ({
            processStageId: rate.processStageId,
            amount: Number(String(rate.amount).replace(/\D/g, '')),
          })),
        })),
      }
      const response = await apiClient({ url: id ? `/incentive-schemes/${id}` : '/incentive-schemes', method: id ? 'put' : 'post', data: payload })
      if (id) {
        window.location.reload()
      } else {
        const savedId = response.data?.data?.incentiveSchemeId || response.data?.incentiveSchemeId || response.data?.data?.id
        if (savedId) {
          navigate(`/incentive-schemes/form/${savedId}`, { replace: true })
        } else {
          setError('Data berhasil disimpan, tetapi ID tarif tidak ditemukan pada respons. Silakan muat ulang halaman untuk memeriksa data.')
        }
      }
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan master insentif.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Insentif' : 'Tambah Insentif'} className="role-form-page" headingActions={headingActions} error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{
            backgroundColor: '#EAF1F8',
            borderBottom: '1px solid #D4DFEC',
            color: '#192F4D',
          }}>
          <strong className="fs-5">{id ? 'Ubah Insentif' : 'Tambah Insentif'}</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" /><span>Memuat tarif insentif...</span></div> : (
            <CForm onSubmit={save}>
              {error && <CAlert color="danger">{error}</CAlert>}
              <CRow className="g-3 mb-4">
                <CCol xs={12} md={6}>
                  <label className="form-label">Layanan <span className="text-danger">*</span></label>
                  <div className="position-relative" ref={serviceDropdownRef}>
                    <CButton
                      type="button"
                      color="secondary"
                      variant="outline"
                      className="d-flex align-items-center justify-content-between w-100 text-start"
                      aria-label="Pilih layanan"
                      aria-expanded={serviceDropdownOpen}
                      disabled={saving || Boolean(id) || Boolean(values.periods?.length)}
                      onClick={() => setServiceDropdownOpen(open => !open)}
                    >
                      <span className={selectedServiceId ? '' : 'text-body-secondary'}>
                        {options.services.find(item => item.serviceId === selectedServiceId)?.name || 'Pilih Layanan'}
                      </span>
                      <span className="text-body-secondary">▾</span>
                    </CButton>
                    {serviceDropdownOpen && (
                      <div className="position-absolute start-0 end-0 mt-1 p-2 bg-body border rounded shadow" style={{ zIndex: 1050, maxHeight: '280px', overflowY: 'auto' }} role="listbox" aria-label="Pilihan layanan">
                        <CFormInput type="search" placeholder="Cari layanan..." value={serviceSearch} onChange={event => setServiceSearch(event.target.value)} className="mb-2" autoFocus aria-label="Cari layanan" />
                        {filteredServices.length ? filteredServices.map(item => (
                          <CButton key={item.serviceId} type="button" color={item.serviceId === selectedServiceId ? 'primary' : 'secondary'} variant={item.serviceId === selectedServiceId ? 'outline' : 'ghost'} className="d-block w-100 text-start mb-1" role="option" aria-selected={item.serviceId === selectedServiceId} onClick={() => { changeService(item.serviceId); setServiceDropdownOpen(false); setServiceSearch('') }}>
                            {item.name}
                          </CButton>
                        )) : <div className="small text-body-secondary p-2">Layanan tidak ditemukan.</div>}
                      </div>
                    )}
                  </div>
                  <div className="form-text">Satu pengaturan insentif hanya berlaku untuk satu layanan.</div>
                </CCol>
              </CRow>

              {selectedServiceId && (values.periods || []).filter(period => !period.endDate || period.endDate >= today()).length > 0 && (
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                    <div className="fw-semibold">Periode Tarif</div>
                    {id && !editingPeriodId && !(values.rateGroups || []).length && (
                      <CButton color="primary" variant="outline" size="sm" type="button" onClick={addRateGroup} disabled={saving}>
                        Tambah Periode Tarif
                      </CButton>
                    )}
                  </div>
                  {[...(values.periods || []).filter(period => !period.endDate || period.endDate >= today())]
                    .sort((a, b) => {
                      const aActive = isPeriodActive(a)
                      const bActive = isPeriodActive(b)
                      if (aActive !== bActive) return aActive ? -1 : 1
                      return String(a.startDate || '').localeCompare(String(b.startDate || ''))
                    })
                    .map((period, periodIndex) => (
                    <div key={period.incentivePeriodId || periodIndex} className="border rounded p-3 mb-3">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <strong>Periode Tarif {periodIndex + 1}</strong>
                          {isPeriodActive(period) && <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle">Aktif</span>}
                        </div>
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <CButton
                          size="sm"
                          color="primary"
                          variant="outline"
                          onClick={() => editPeriod(period)}
                          disabled={saving || Boolean(editingPeriodId) || Boolean(period.endDate && period.endDate < today())}
                          title={period.endDate && period.endDate < today() ? 'Riwayat tarif yang sudah berakhir tidak dapat dikoreksi.' : undefined}
                          aria-label="Koreksi Periode"
                        >
                          <CIcon icon={cilPencil} />
                        </CButton>
                        {period.startDate > today() && (
                          <CButton
                            size="sm"
                            color="danger"
                            variant="outline"
                            type="button"
                            disabled={saving}
                            onClick={() => setDeletePeriodTarget(period)}
                            aria-label="Hapus Periode"
                            title="Hapus Periode"
                          >
                            <CIcon icon={cilTrash} />
                          </CButton>
                        )}
                        </div>
                      </div>
                      {editingPeriodId !== period.incentivePeriodId && (
                        <CRow className="g-2 mb-2">
                          <CCol xs={12} md={4}>
                            <label className="form-label fw-semibold">Mulai Berlaku</label>
                            <div className="position-relative">
                              <div className="form-control bg-body-secondary d-flex align-items-center" style={{ minHeight: '44px', height: '44px', padding: '0 3rem 0 0.75rem', boxSizing: 'border-box' }}>{formatDate(period.startDate) || '-'}</div>
                              <span className="position-absolute top-50 end-0 translate-middle-y me-3 d-flex align-items-center justify-content-center text-body-secondary" aria-hidden="true" style={{ pointerEvents: 'none', width: '20px', height: '24px', lineHeight: 1 }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
                              </span>
                            </div>
                          </CCol>
                          <CCol xs={12} md={4}>
                            <label className="form-label fw-semibold">Akhir Berlaku</label>
                            <div className="position-relative">
                              <div className="form-control bg-body-secondary d-flex align-items-center" style={{ minHeight: '44px', height: '44px', padding: '0 3rem 0 0.75rem', boxSizing: 'border-box' }}>{period.endDate ? formatDate(period.endDate) : 'Tidak dibatasi'}</div>
                              <span className="position-absolute top-50 end-0 translate-middle-y me-3 d-flex align-items-center justify-content-center text-body-secondary" aria-hidden="true" style={{ pointerEvents: 'none', width: '20px', height: '24px', lineHeight: 1 }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
                              </span>
                            </div>
                            <div className="form-text">{period.endDate ? 'Tarif berakhir pada tanggal ini.' : 'Tidak dibatasi sampai ada periode tarif baru.'}</div>
                          </CCol>
                        </CRow>
                      )}
                      {editingPeriodId === period.incentivePeriodId ? (
                        <div className="border-top pt-3 mt-3">
                          {(values.rateGroups || []).map(group => {
                            const service = options.services.find(item => item.serviceId === selectedServiceId)
                            return (
                              <div key={group.groupId}>
                                <div className="fw-semibold mb-3">Koreksi Tarif Periode Ini</div>
                                <CRow className="g-3 mb-3">
                                  <CCol xs={12} md={4}>
                                    <DatePicker label="Mulai Berlaku" value={group.startDate} onChange={date => changeGroupField(group.groupId, 'startDate', date)} required disabled={saving} />
                                  </CCol>
                                  <CCol xs={12} md={4}>
                                    <DatePicker label="Akhir Berlaku" value={group.endDate} min={group.startDate} onChange={date => changeGroupField(group.groupId, 'endDate', date)} disabled={saving} clearable />
                                    <div className="form-text">Kosongkan jika tarif tidak memiliki tanggal akhir.</div>
                                  </CCol>
                                </CRow>
                                {group.rates.length === 0 ? (
                                  <CAlert color="warning" className="mb-0">Layanan ini belum memiliki tahapan proses aktif.</CAlert>
                                ) : (
                                  <div className="table-responsive border rounded-3 overflow-hidden">
                                    <table className="table table-hover role-table incentive-rate-table align-middle mb-0" style={{ width: '100%', tableLayout: 'fixed' }}>
                              <colgroup>
                                <col style={{ width: '42%' }} />
                                <col style={{ width: '16%' }} />
                                <col style={{ width: '42%' }} />
                              </colgroup>
                                      <thead>
                                        <tr>
                                          <th className="py-2 ps-3 text-uppercase text-body-secondary" style={{ backgroundColor: "#EAF1F8", color: "#385575", letterSpacing: "0.04em", fontSize: "0.72rem", fontWeight: 700 }}>Tahapan Proses</th>
                                          <th className="py-2 text-uppercase text-body-secondary" style={{ backgroundColor: "#EAF1F8", color: "#385575", letterSpacing: "0.04em", fontSize: "0.72rem", fontWeight: 700 }}>Satuan</th>
                                          <th className="py-2 pe-3 text-uppercase text-body-secondary text-end" style={{ backgroundColor: "#EAF1F8", color: "#385575", letterSpacing: "0.04em", fontSize: "0.72rem", fontWeight: 700 }}>Nominal Insentif (Rp)</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {group.rates.map(rate => (
                                          <tr key={rate.processStageId}>
                                            <td className="ps-3 py-2">
                                              <label className="d-flex align-items-center gap-3 mb-0" style={{ cursor: saving ? 'default' : 'pointer' }}>
                                                <input className="form-check-input mt-0 flex-shrink-0" type="checkbox" checked={Boolean(rate.enabled)} onChange={e => toggleGroupRate(group.groupId, rate.processStageId, e.target.checked)} disabled={saving} style={{ width: '1.25rem', height: '1.25rem', borderWidth: '2px', accentColor: '#0d6efd', backgroundColor: rate.enabled ? '#0d6efd' : 'var(--cui-form-check-bg)', borderColor: rate.enabled ? '#0d6efd' : '#6c757d', cursor: saving ? 'default' : 'pointer' }} />
                                                <span className={rate.enabled ? 'fw-semibold' : ''} style={rate.enabled ? { color: '#0d6efd' } : undefined}>{rate.processStageName}</span>
                                              </label>
                                            </td>
                                            <td className="py-2 text-center"><span>{service?.unit?.symbol || '-'}</span></td>
                                            <td className="pe-3 py-2"><CFormInput type="text" inputMode="numeric" size="sm" style={{ height: "40px" }} placeholder="Masukkan nominal (Rp)" value={formatRupiah(rate.amount)} onChange={e => changeGroupRate(group.groupId, rate.processStageId, e.target.value.replace(/\D/g, ''))} required={Boolean(rate.enabled)} disabled={saving || !rate.enabled} /></td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                                <div className="d-flex justify-content-end gap-2 mt-3">
                                  <CButton size="sm" color="secondary" variant="outline" type="button" onClick={() => { setEditingPeriodId(''); removeRateGroup(group.groupId) }} disabled={saving}>Kembali</CButton>
                                  <CButton size="sm" color="primary" type="button" onClick={event => save(event, group.groupId)} disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan Koreksi'}</CButton>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="table-responsive border rounded-3 overflow-hidden mt-1">
                          <table className="table role-table incentive-rate-table align-middle mb-0" style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0 }}>
                            <colgroup>
                              <col style={{ width: '44%' }} />
                              <col style={{ width: '16%' }} />
                              <col style={{ width: '40%' }} />
                            </colgroup>
                            <thead>
                              <tr>
                                <th className="py-2 ps-4 text-uppercase" style={{ backgroundColor: '#F1F5FA', color: '#52677F', letterSpacing: '0.055em', fontSize: '0.7rem', fontWeight: 700, borderBottom: '1px solid #E1E8F0' }}>Tahapan Proses</th>
                                <th className="py-2 text-uppercase text-center" style={{ backgroundColor: '#F1F5FA', color: '#52677F', letterSpacing: '0.055em', fontSize: '0.7rem', fontWeight: 700, borderBottom: '1px solid #E1E8F0' }}>Satuan</th>
                                <th className="py-2 pe-4 text-uppercase text-end" style={{ backgroundColor: '#F1F5FA', color: '#52677F', letterSpacing: '0.055em', fontSize: '0.7rem', fontWeight: 700, borderBottom: '1px solid #E1E8F0' }}>Nominal Insentif</th>
                              </tr>
                            </thead>
                            <tbody>
                              {period.rates.map((rate, rateIndex) => (
                                <tr key={rate.processStageId}>
                                  <td className="ps-4 py-2 fw-semibold" style={{ color: '#263B53', backgroundColor: rateIndex % 2 ? '#FAFCFE' : '#FFFFFF', borderBottom: '1px solid #EDF1F5' }}>{rate.processStageName || '-'}</td>
                                  <td className="py-2 text-center" style={{ backgroundColor: rateIndex % 2 ? '#FAFCFE' : '#FFFFFF', borderBottom: '1px solid #EDF1F5' }}>
                                    {options.services.find(item => item.serviceId === selectedServiceId)?.unit?.symbol || '-'}
                                  </td>
                                  <td className="pe-4 py-2 text-end" style={{ backgroundColor: rateIndex % 2 ? '#FAFCFE' : '#FFFFFF', borderBottom: '1px solid #EDF1F5' }}>
                                    <span className="d-inline-flex align-items-center justify-content-center rounded-2 px-3 py-1 fw-bold" style={{ color: '#245B91', backgroundColor: '#EAF3FC', border: '1px solid #D7E7F7', minWidth: '170px', fontVariantNumeric: 'tabular-nums' }}>Rp {Number(rate.amount || 0).toLocaleString('id-ID')}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selectedServiceId && !editingPeriodId && (
                <div className="mb-3">
                  {(values.rateGroups || []).filter(group => !group.incentivePeriodId).map(group => {
                    const service = options.services.find(item => item.serviceId === selectedServiceId)
                    return (
                      <div key={group.groupId} className="border rounded p-3 mb-3">
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                          <strong>Periode Tarif Baru</strong>
                        </div>
                        <CRow className="g-3 mb-3">
                          <CCol xs={12} md={4}>
                            <DatePicker label="Mulai Berlaku" value={group.startDate} onChange={date => changeGroupField(group.groupId, 'startDate', date)} required disabled={saving} />
                          </CCol>
                          <CCol xs={12} md={4}>
                            <DatePicker label="Akhir Berlaku" value={group.endDate} min={group.startDate} onChange={date => changeGroupField(group.groupId, 'endDate', date)} disabled={saving} clearable />
                            <div className="form-text">Kosongkan jika tarif tidak memiliki tanggal akhir.</div>
                          </CCol>
                        </CRow>
                        <div className="table-responsive border rounded-3 overflow-hidden">
                          <table className="table table-hover role-table incentive-rate-table align-middle mb-0" style={{ width: '100%', tableLayout: 'fixed' }}>
                              <colgroup>
                                <col style={{ width: '42%' }} />
                                <col style={{ width: '16%' }} />
                                <col style={{ width: '42%' }} />
                              </colgroup>
                            <thead>
                              <tr>
                                <th className="py-2 ps-3 text-uppercase text-body-secondary" style={{ backgroundColor: "#EAF1F8", color: "#385575", letterSpacing: "0.04em", fontSize: "0.72rem", fontWeight: 700 }}>Tahapan Proses</th>
                                <th className="py-2 text-uppercase text-body-secondary" style={{ backgroundColor: "#EAF1F8", color: "#385575", letterSpacing: "0.04em", fontSize: "0.72rem", fontWeight: 700 }}>Satuan</th>
                                <th className="py-2 pe-3 text-uppercase text-body-secondary" style={{ backgroundColor: "#EAF1F8", color: "#385575", letterSpacing: "0.04em", fontSize: "0.72rem", fontWeight: 700 }}>Nominal Insentif (Rp)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.rates.map(rate => (
                                <tr key={rate.processStageId}>
                                  <td className="ps-3 py-2"><label className="d-flex align-items-center gap-3 mb-0"><input className="form-check-input mt-0 flex-shrink-0" type="checkbox" checked={Boolean(rate.enabled)} onChange={e => toggleGroupRate(group.groupId, rate.processStageId, e.target.checked)} disabled={saving} style={{ width: '1.25rem', height: '1.25rem', accentColor: '#0d6efd' }} /><span className={rate.enabled ? 'fw-semibold text-primary' : ''}>{rate.processStageName}</span></label></td>
                                  <td className="py-2 text-center"><span>{service?.unit?.symbol || '-'}</span></td>
                                  <td className="pe-3 py-2"><CFormInput type="text" inputMode="numeric" size="sm" style={{ height: "40px" }} placeholder="Masukkan nominal (Rp)" value={formatRupiah(rate.amount)} onChange={e => changeGroupRate(group.groupId, rate.processStageId, e.target.value.replace(/\D/g, ''))} required={Boolean(rate.enabled)} disabled={saving || !rate.enabled} /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="d-flex justify-content-end align-items-center gap-2 mt-3">
                          <CButton size="sm" color="secondary" variant="outline" type="button" onClick={() => removeRateGroup(group.groupId)} disabled={saving}>
                            Batal
                          </CButton>
                          <CButton size="sm" color="primary" type="button" onClick={event => save(event, group.groupId)} disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan Periode'}</CButton>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {!selectedServiceId && (
                <div className="border rounded-3 p-4 mb-3 text-center" style={{ borderColor: '#D4DFEC', backgroundColor: '#FAFBFD' }}>
                  <div className="fw-semibold mb-1">Form Tarif Insentif</div>
                  <div className="small text-body-secondary">Pilih layanan di atas. Form periode dan rincian tarif akan langsung ditampilkan di sini sesuai tahapan proses layanan.</div>
                </div>
              )}

            </CForm>
          )}
        </CCardBody>
      </CCard>
      <ConfirmModal
        visible={Boolean(deletePeriodTarget)}
        title="Konfirmasi Hapus Periode Tarif"
        message={deletePeriodTarget ? 'Yakin ingin menghapus periode tarif yang belum berlaku ini?' : ''}
        confirmText={deletingPeriod ? 'Menghapus...' : 'Ya, Hapus'}
        cancelText="Tidak"
        color="danger"
        loading={deletingPeriod}
        onConfirm={async () => {
          if (!deletePeriodTarget || deletingPeriod) return
          setDeletingPeriod(true)
          setError('')
          try {
            await apiClient.delete(`/incentive-schemes/${id}/periods/${deletePeriodTarget.incentivePeriodId}`)
            setDeletePeriodTarget(null)
            window.location.reload()
          } catch (e) {
            setError(e.response?.data?.message || 'Gagal menghapus periode tarif.')
          } finally {
            setDeletingPeriod(false)
          }
        }}
        onCancel={() => !deletingPeriod && setDeletePeriodTarget(null)}
      />
    </MasterPageLayout>
  )
}

export default IncentiveSchemeForm
