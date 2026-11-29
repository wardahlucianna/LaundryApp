import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSelect, CRow, CSpinner,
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
const initialValues = () => ({ details: [], rateGroups: [createRateGroup()] })

const IncentiveSchemeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(() => initialValues())
  const [options, setOptions] = useState({ services: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const load = async () => {
      setLoading(true)
      try {
        const requests = [apiClient.get('/services/incentive-options', { signal: controller.signal })]
        if (id) requests.push(apiClient.get(`/incentive-schemes/${id}`, { signal: controller.signal }))
        const results = await Promise.all(requests)
        if (!active) return
        const optionData = results[0].data
        setOptions({ services: optionData.data || [] })
        if (id) {
          const scheme = results[1].data.data || {}
          setValues({
            details: (scheme.details || []).map(rate => ({
              incentiveSchemeDetailId: rate.incentiveSchemeDetailId,
              serviceId: rate.serviceId || '',
              serviceName: rate.serviceName || '',
              serviceTypeName: rate.serviceTypeName || '',
              unitName: rate.unitName || '',
              unitSymbol: rate.unitSymbol || rate.calculationUnit || '',
              processStageId: rate.processStageId,
              processStageName: rate.processStageName || '',
              amount: rate.amount ?? '',
              startDate: rate.startDate || today(),
              endDate: rate.endDate || '',
              isNew: false,
            })),
            rateGroups: [{ ...createRateGroup(), serviceId: scheme.details?.[0]?.serviceId || '' }],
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
      startDate,
      endDate,
      isNew: true,
    }))
  }

  const selectedServiceId = values.rateGroups?.[0]?.serviceId || values.details?.[0]?.serviceId || ''

  const changeService = serviceId => setValues(current => ({
    ...current,
    rateGroups: (current.rateGroups || []).map(group => ({
      ...group,
      serviceId,
      rates: buildRates(serviceId, group.startDate, group.endDate),
    })),
  }))

  const addRateGroup = () => setValues(current => {
    const serviceId = current.rateGroups?.[0]?.serviceId || current.details?.[0]?.serviceId || ''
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
      const payload = {
        details: [
          ...(values.details || []).filter(rate => Boolean(rate.serviceId)),
          ...(values.rateGroups || []).flatMap(group => group.rates || []),
        ].map(({ isNew, incentiveSchemeDetailId, serviceName, serviceTypeName, processStageName, unitName, unitSymbol, ...rate }) => ({ ...rate, amount: Number(rate.amount), endDate: rate.endDate || null })),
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
                  <CFormSelect
                    label={<span>Layanan <span className="text-danger">*</span></span>}
                    value={selectedServiceId}
                    onChange={e => changeService(e.target.value)}
                    options={[{ label: 'Pilih layanan', value: '' }, ...options.services.map(item => ({ label: item.name, value: item.serviceId }))]}
                    required
                    disabled={saving || Boolean(values.details?.length)}
                  />
                  <div className="form-text">Satu pengaturan insentif hanya berlaku untuk satu layanan.</div>
                </CCol>
              </CRow>

              {selectedServiceId && (values.details || []).length > 0 && (
                <div className="mb-4">
                  <div className="fw-semibold mb-2">Riwayat Tarif</div>
                  <div className="table-responsive">
                    <table className="table table-sm align-middle">
                      <thead>
                        <tr>
                          <th>Tahapan Proses</th>
                          <th>Nominal Insentif</th>
                          <th>Mulai Berlaku</th>
                          <th>Akhir Berlaku</th>
                          <th>Satuan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {values.details.map((rate, index) => (
                          <tr key={rate.incentiveSchemeDetailId || index}>
                            <td>{rate.processStageName || '-'}</td>
                            <td>Rp {Number(rate.amount || 0).toLocaleString('id-ID')}</td>
                            <td>{rate.startDate || '-'}</td>
                            <td>{rate.endDate || 'Tidak dibatasi'}</td>
                            <td>{rate.unitSymbol || rate.calculationUnit || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {selectedServiceId && (
                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <strong>Periode Tarif</strong>
                    <CButton color="primary" variant="outline" size="sm" type="button" onClick={addRateGroup} disabled={saving}>
                      Tambah Periode Tarif
                    </CButton>
                  </div>

                  {(values.rateGroups || []).map((group, groupIndex) => {
                    const service = options.services.find(item => item.serviceId === selectedServiceId)
                    return (
                      <div key={group.groupId} className="border rounded p-3 mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <strong>Periode {groupIndex + 1}</strong>
                          {groupIndex > 0 && (
                            <CButton color="danger" variant="ghost" size="sm" type="button" onClick={() => removeRateGroup(group.groupId)} disabled={saving}>
                              Hapus
                            </CButton>
                          )}
                        </div>
                        <CRow className="g-3 mb-3">
                          <CCol xs={12} md={4}>
                            <CFormInput type="date" label={<span>Mulai Berlaku <span className="text-danger">*</span></span>} value={group.startDate} onChange={e => changeGroupField(group.groupId, 'startDate', e.target.value)} required disabled={saving} />
                          </CCol>
                          <CCol xs={12} md={4}>
                            <CFormInput type="date" label="Akhir Berlaku" value={group.endDate} min={group.startDate} onChange={e => changeGroupField(group.groupId, 'endDate', e.target.value)} disabled={saving} />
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
                                    <td>{rate.processStageName}</td>
                                    <td>{service?.unit?.symbol || '-'}</td>
                                    <td>
                                      <CFormInput type="number" min="0" step="0.01" size="sm" placeholder="Masukkan nominal" value={rate.amount} onChange={e => changeGroupRate(group.groupId, rate.processStageId, e.target.value)} required disabled={saving} />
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
