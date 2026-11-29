import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const today = () => new Date().toISOString().slice(0, 10)
const emptyRate = () => ({ serviceId: '', processStageId: '', amount: '', startDate: today(), endDate: '', isNew: true })
const initialValues = () => ({ name: '', description: '', isActive: true, details: [emptyRate()] })

const IncentiveSchemeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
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
        const requests = [apiClient.get('/services?isActive=1&per_page=100', { signal: controller.signal })]
        if (id) requests.push(apiClient.get(`/incentive-schemes/${id}`, { signal: controller.signal }))
        const results = await Promise.all(requests)
        if (!active) return
        const optionData = results[0].data
        setOptions({ services: optionData.data || [] })
        if (id) {
          const scheme = results[1].data.data || {}
          setValues({
            name: scheme.name || '',
            description: scheme.description || '',
            isActive: scheme.isActive ?? true,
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
          })
        } else {
          setValues(initialValues())
        }
      } catch (e) {
        if (!active || e.code === 'ERR_CANCELED') return
        const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
        setError(validation || e.response?.data?.message || 'Gagal memuat data master insentif.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false; controller.abort() }
  }, [id])

  const change = (key, value) => setValues(current => ({ ...current, [key]: value }))
  const changeRate = (index, key, value) => setValues(current => ({
    ...current,
    details: current.details.map((rate, i) => i === index
      ? { ...rate, [key]: value, ...(key === 'serviceId' ? { processStageId: '' } : {}) }
      : rate),
  }))
  const addRate = () => setValues(current => ({ ...current, details: [...current.details, emptyRate()] }))
  const removeNewRate = index => setValues(current => ({ ...current, details: current.details.filter((rate, i) => i !== index || !rate.isNew) }))

  const save = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        isActive: Boolean(values.isActive),
        details: values.details
          .filter(rate => Boolean(rate.serviceId))
          .map(({ isNew, incentiveSchemeDetailId, serviceName, serviceTypeName, processStageName, unitName, unitSymbol, ...rate }) => ({ ...rate, amount: Number(rate.amount), endDate: rate.endDate || null })),
      }
      await apiClient({ url: id ? `/incentive-schemes/${id}` : '/incentive-schemes', method: id ? 'put' : 'post', data: payload })
      navigate('/incentive-schemes', { state: { notice: id ? 'Skema insentif berhasil diperbarui.' : 'Skema insentif berhasil ditambahkan.' } })
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan master insentif.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Master Insentif' : 'Tambah Master Insentif'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
          <strong className="fs-5">{id ? 'Ubah Master Insentif' : 'Tambah Master Insentif'}</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" /><span>Memuat data master insentif...</span></div> : (
            <CForm onSubmit={save}>
              {error && <CAlert color="danger">{error}</CAlert>}
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Master</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <CFormInput label={<span>Nama Master Insentif <span className="text-danger">*</span></span>} placeholder="Contoh: Insentif Operator Reguler" value={values.name} onChange={e => change('name', e.target.value)} maxLength={120} required disabled={saving} />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <CFormInput label="Keterangan (Opsional)" placeholder="Keterangan master insentif" value={values.description} onChange={e => change('description', e.target.value)} maxLength={500} disabled={saving} />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy"><div className="fw-semibold mb-1">Status</div><div className="role-status-note">Skema nonaktif tidak tersedia untuk penetapan baru.</div></div>
                      <CFormSwitch className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`} label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={e => change('isActive', e.target.checked)} disabled={saving} />
                    </div>
                  </CCol>
                </CRow>
              </div>
              <hr className="my-4" />
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div><div className="fw-semibold">Daftar Tarif Insentif</div><div className="small text-body-secondary">Tarif ditentukan berdasarkan kombinasi layanan dan tahapan proses. Nominal dihitung per satuan layanan; satuannya otomatis mengikuti Master Layanan. Periode berlaku diatur pada setiap tarif.</div></div>
                <CButton color="primary" variant="outline" size="sm" type="button" onClick={addRate} disabled={saving}>Tambah Tarif</CButton>
              </div>
              {values.details.map((rate, index) => (
                <CCard key={rate.incentiveSchemeDetailId || `new-${index}`} className="border mb-3">
                  <CCardHeader className="d-flex justify-content-between align-items-center py-2"><strong className="small">Tarif {index + 1}{!rate.isNew && <span className="text-body-secondary fw-normal ms-2">{rate.serviceId ? 'Riwayat tersimpan' : 'Tarif lama belum terhubung ke layanan'}</span>}</strong>{rate.isNew && values.details.length > 1 && <CButton color="danger" variant="ghost" size="sm" type="button" onClick={() => removeNewRate(index)} disabled={saving}>Hapus Baris</CButton>}</CCardHeader>
                  <CCardBody>
                    <CRow className="g-3">
                      <CCol xs={12} md={4}>
                        {rate.isNew ? (
                          <CFormSelect
                            label={<span>Layanan <span className="text-danger">*</span></span>}
                            value={rate.serviceId}
                            onChange={e => changeRate(index, 'serviceId', e.target.value)}
                            options={[{ label: 'Pilih layanan', value: '' }, ...options.services.map(x => ({ label: x.name, value: x.serviceId }))]}
                            required
                            disabled={saving}
                          />
                        ) : (
                          <CFormInput
                            label="Layanan"
                            value={rate.serviceName || (rate.serviceTypeName ? `${rate.serviceTypeName} (belum dipetakan)` : 'Layanan belum dipetakan')}
                            disabled
                          />
                        )}
                      </CCol>
                      <CCol xs={12} md={4}>
                        {rate.isNew ? (
                          <CFormSelect
                            label={<span>Tahapan Proses <span className="text-danger">*</span></span>}
                            value={rate.processStageId}
                            onChange={e => changeRate(index, 'processStageId', e.target.value)}
                            options={[
                              { label: rate.serviceId ? 'Pilih tahapan proses' : 'Pilih layanan terlebih dahulu', value: '' },
                              ...(options.services.find(x => x.serviceId === rate.serviceId)?.processStages || [])
                                .filter(stage => stage.isActive)
                                .map(stage => ({ label: stage.name, value: stage.processStageId })),
                            ]}
                            required
                            disabled={saving || !rate.serviceId}
                          />
                        ) : (
                          <CFormInput label="Tahapan Proses" value={rate.processStageName || 'Tahapan tidak ditemukan'} disabled />
                        )}
                      </CCol>
                      <CCol xs={12} md={2}>
                        <label className="form-label">Satuan Hitung</label>
                        <div className="form-control bg-body-tertiary">
                          {rate.unitSymbol || options.services.find(x => x.serviceId === rate.serviceId)?.unit?.symbol || 'Mengikuti layanan'}
                        </div>
                      </CCol>
                      <CCol xs={12} md={2}><CFormInput type="number" min="0" step="0.01" label={<span>Insentif per Satuan (Rp) <span className="text-danger">*</span></span>} placeholder="Masukkan nominal" value={rate.amount} onChange={e => changeRate(index, 'amount', e.target.value)} required disabled={saving || !rate.isNew} /></CCol>
                      <CCol xs={12} md={6}><CFormInput type="date" label={<span>Mulai Berlaku <span className="text-danger">*</span></span>} value={rate.startDate} onChange={e => changeRate(index, 'startDate', e.target.value)} required disabled={saving || !rate.isNew} /></CCol>
                      <CCol xs={12} md={6}><CFormInput type="date" label="Akhir Berlaku (Opsional)" value={rate.endDate} min={rate.startDate} onChange={e => changeRate(index, 'endDate', e.target.value)} disabled={saving || !rate.isNew} /></CCol>
                    </CRow>
                    {!rate.isNew && <div className="small text-body-secondary mt-2">Tarif yang sudah tersimpan dipertahankan sebagai riwayat. Untuk tarif baru, gunakan tombol Tambah Tarif.</div>}
                  </CCardBody>
                </CCard>
              ))}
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
