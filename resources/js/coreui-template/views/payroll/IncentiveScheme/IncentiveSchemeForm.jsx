import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CRow, CSpinner,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const today = () => new Date().toISOString().slice(0, 10)
const createRateGroup = () => ({
  groupId: `${Date.now()}-${Math.random()}`,
  serviceId: '',
  startDate: today(),
  endDate: '',
  rates: [],
})
const initialValues = () => ({ serviceId: '', periods: [], rateGroups: [createRateGroup()] })

const IncentiveSchemeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(() => initialValues())
  const [options, setOptions] = useState({ services: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false)
  const [serviceSearch, setServiceSearch] = useState('')
  const [editingPeriodId, setEditingPeriodId] = useState('')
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
        const requests = [apiClient.get('/services/incentive-options', { params: id ? { incentiveSchemeId: id } : {}, signal: controller.signal })]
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
              amount: rate.amount ?? '',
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
    setValues(current => ({ ...current, rateGroups: [{ ...createRateGroup(), incentivePeriodId: period.incentivePeriodId, serviceId: current.serviceId, startDate: period.startDate, endDate: period.endDate, rates: period.rates.map(rate => ({ ...rate, enabled: true, isNew: false })) }] }))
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

  const save = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const hasValidRates = (values.rateGroups || []).some(group => group.rates.some(rate => rate.enabled && rate.amount !== ''))
      if (!hasValidRates) {
        setError('Pilih minimal satu tahapan proses dan isi nominal insentifnya.')
        setSaving(false)
        return
      }
      const payload = {
        serviceId: selectedServiceId,
        periods: (values.rateGroups || []).map(group => ({
          incentivePeriodId: group.incentivePeriodId || null,
          startDate: group.startDate,
          endDate: group.endDate || null,
          rates: (group.rates || []).filter(rate => rate.enabled).map(rate => ({
            processStageId: rate.processStageId,
            amount: Number(rate.amount),
          })),
        })),
      }
      await apiClient({ url: id ? `/incentive-schemes/${id}` : '/incentive-schemes', method: id ? 'put' : 'post', data: payload })
      navigate('/incentive-schemes', { state: { notice: id ? 'Tarif insentif berhasil diperbarui.' : 'Tarif insentif berhasil ditambahkan.' } })
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan master insentif.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Insentif' : 'Tambah Insentif'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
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
                        {options.services.find(item => item.serviceId === selectedServiceId)?.name || 'Pilih layanan'}
                      </span>
                      <span className="text-body-secondary">▾</span>
                    </CButton>
                    {serviceDropdownOpen && !id && !values.periods?.length && (
                      <div className="position-absolute start-0 end-0 mt-1 p-2 bg-body border rounded shadow" style={{ zIndex: 1050, maxHeight: '280px', overflowY: 'auto' }} role="listbox" aria-label="Pilihan layanan">
                        <CFormInput type="search" placeholder="Cari layanan..." value={serviceSearch} onChange={e => setServiceSearch(e.target.value)} className="mb-2" autoFocus aria-label="Cari layanan" />
                        {options.services.filter(item => item.name.toLowerCase().includes(serviceSearch.trim().toLowerCase())).length ? options.services.filter(item => item.name.toLowerCase().includes(serviceSearch.trim().toLowerCase())).map(item => (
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

              {selectedServiceId && (values.periods || []).length > 0 && (
                <div className="mb-4">
                  <div className="fw-semibold mb-2">Riwayat Tarif</div>
                  {(values.periods || []).map((period, periodIndex) => (
                    <div key={period.incentivePeriodId || periodIndex} className="border rounded p-3 mb-3">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <strong>Periode Tarif {periodIndex + 1}</strong>
                        <CButton size="sm" color="primary" variant="outline" onClick={() => editPeriod(period)} disabled={saving || Boolean(editingPeriodId)}>Koreksi Periode</CButton>
                      </div>
                      <CRow className="g-3 mb-3">
                        <CCol xs={12} md={4}>
                          <label className="form-label fw-semibold">Mulai Berlaku</label>
                          <div className="position-relative">
                            <CFormInput
                              type="date"
                              value={period.startDate || ''}
                              readOnly
                              disabled
                              className="incentive-date-input pe-5"
                            />
                            <span className="position-absolute top-50 end-0 translate-middle-y me-3 text-body-secondary" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
                            </span>
                          </div>
                        </CCol>
                        <CCol xs={12} md={4}>
                          <label className="form-label fw-semibold">Akhir Berlaku</label>
                          <div className="position-relative">
                            <CFormInput
                              type="date"
                              value={period.endDate || ''}
                              readOnly
                              disabled
                              placeholder="Tidak dibatasi"
                              className="incentive-date-input pe-5"
                            />
                            <span className="position-absolute top-50 end-0 translate-middle-y me-3 text-body-secondary" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
                            </span>
                          </div>
                          <div className="form-text">{period.endDate ? 'Tarif berakhir pada tanggal ini.' : 'Tidak dibatasi sampai ada periode tarif baru.'}</div>
                        </CCol>
                      </CRow>
                      <div className="table-responsive">
                        <table className="table table-sm align-middle mb-0">
                          <thead>
                            <tr>
                              <th>Tahapan Proses</th>
                              <th>Satuan</th>
                              <th>Nominal Insentif</th>
                            </tr>
                          </thead>
                          <tbody>
                            {period.rates.map(rate => (
                              <tr key={rate.processStageId}>
                                <td>{rate.processStageName || '-'}</td>
                                <td>{options.services.find(item => item.serviceId === selectedServiceId)?.unit?.symbol || '-'}</td>
                                <td>Rp {Number(rate.amount || 0).toLocaleString('id-ID')}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedServiceId && (
                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <strong>{editingPeriodId ? 'Koreksi Periode Tarif' : 'Periode Tarif'}</strong>
                    {id && !editingPeriodId && !(values.rateGroups || []).length && <CButton color="primary" variant="outline" size="sm" type="button" onClick={addRateGroup} disabled={saving}>
                      Tambah Periode Tarif
                    </CButton>}
                  </div>

                  {(values.rateGroups || []).map((group, groupIndex) => {
                    const service = options.services.find(item => item.serviceId === selectedServiceId)
                    return (
                      <div key={group.groupId} className="border rounded p-3 mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <div className="d-flex align-items-center gap-2"><strong>{group.incentivePeriodId ? 'Koreksi Periode' : 'Periode Baru'}</strong>{group.incentivePeriodId && <CButton size="sm" color="secondary" variant="ghost" type="button" onClick={() => { setEditingPeriodId(''); removeRateGroup(group.groupId) }} disabled={saving}>Batal Koreksi</CButton>}</div>
                          {groupIndex > 0 && (
                            <CButton color="danger" variant="ghost" size="sm" type="button" onClick={() => removeRateGroup(group.groupId)} disabled={saving}>
                              Hapus
                            </CButton>
                          )}
                        </div>
                        <CRow className="g-3 mb-3">
                          <CCol xs={12} md={4}>
                            <label className="form-label fw-semibold">Mulai Berlaku <span className="text-danger">*</span></label>
                            <div className="position-relative">
                              <CFormInput
                                type="date"
                                value={group.startDate}
                                onChange={e => changeGroupField(group.groupId, 'startDate', e.target.value)}
                                required
                                disabled={saving}
                                className="incentive-date-input pe-5"
                              />
                              <span className="position-absolute top-50 end-0 translate-middle-y me-3 text-body-secondary" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
                              </span>
                            </div>
                          </CCol>
                          <CCol xs={12} md={4}>
                            <label className="form-label fw-semibold">Akhir Berlaku</label>
                            <div className="position-relative">
                              <CFormInput
                                type="date"
                                value={group.endDate}
                                min={group.startDate}
                                onChange={e => changeGroupField(group.groupId, 'endDate', e.target.value)}
                                disabled={saving}
                                className="incentive-date-input pe-5"
                              />
                              <span className="position-absolute top-50 end-0 translate-middle-y me-3 text-body-secondary" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>
                              </span>
                            </div>
                            <div className="form-text">Kosongkan jika tarif tidak memiliki tanggal akhir.</div>
                          </CCol>
                        </CRow>
                        {group.rates.length === 0 ? (
                          <CAlert color="warning" className="mb-0">Layanan ini belum memiliki tahapan proses aktif.</CAlert>
                        ) : (
                          <div className="table-responsive">
                            <table className="table table-sm align-middle mb-0">
                              <thead>
                                <tr>
                                  <th>Tahapan Proses</th>
                                  <th style={{ width: '160px' }}>Satuan</th>
                                  <th style={{ width: '260px' }}>Nominal Insentif (Rp)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.rates.map(rate => (
                                  <tr key={rate.processStageId}>
                                    <td>
                                      <label className="d-flex align-items-center gap-3 mb-0 py-1" style={{ cursor: saving ? 'default' : 'pointer' }}>
                                        <input
                                          className="form-check-input mt-0 flex-shrink-0"
                                          type="checkbox"
                                          checked={Boolean(rate.enabled)}
                                          onChange={e => toggleGroupRate(group.groupId, rate.processStageId, e.target.checked)}
                                          disabled={saving}
                                          style={{
                                            width: '1.25rem',
                                            height: '1.25rem',
                                            borderWidth: '2px',
                                            accentColor: '#0d6efd',
                                            backgroundColor: rate.enabled ? '#0d6efd' : 'var(--cui-form-check-bg)',
                                            borderColor: rate.enabled ? '#0d6efd' : '#6c757d',
                                            cursor: saving ? 'default' : 'pointer',
                                          }}
                                        />
                                        <span className={rate.enabled ? 'fw-semibold' : ''} style={rate.enabled ? { color: '#0d6efd' } : undefined}>{rate.processStageName}</span>
                                      </label>
                                    </td>
                                    <td>{service?.unit?.symbol || '-'}</td>
                                    <td>
                                      <CFormInput type="number" min="0" step="0.01" size="sm" placeholder="Masukkan nominal" value={rate.amount} onChange={e => changeGroupRate(group.groupId, rate.processStageId, e.target.value)} required={Boolean(rate.enabled)} disabled={saving || !rate.enabled} />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {!selectedServiceId && (
                <div className="text-body-secondary small mb-3">Pilih layanan untuk mengatur tarif insentif pada setiap tahapan proses.</div>
              )}

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/incentive-schemes')}>Batal</CButton>
                <CButton color="primary" size="sm" type="submit" disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan'}</CButton>
              </div>
            </CForm>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default IncentiveSchemeForm
