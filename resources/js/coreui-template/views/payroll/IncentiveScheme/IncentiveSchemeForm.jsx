import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const today = () => new Date().toISOString().slice(0, 10)
const emptyRate = () => ({ serviceTypeId: '', processStageId: '', calculationUnit: 'Kg', amount: '', startDate: today(), endDate: '', isNew: true })
const initialValues = () => ({ name: '', isActive: true, details: [emptyRate()] })

const IncentiveSchemeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
  const [options, setOptions] = useState({ serviceTypes: [], processStages: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const load = async () => {
      setLoading(true)
      try {
        const requests = [apiClient.get('/incentive-schemes/form-options', { signal: controller.signal })]
        if (id) requests.push(apiClient.get(`/incentive-schemes/${id}`, { signal: controller.signal }))
        const results = await Promise.all(requests)
        if (!active) return
        const optionData = results[0].data
        setOptions({ serviceTypes: optionData.serviceTypes || [], processStages: optionData.processStages || [] })
        if (id) {
          const scheme = results[1].data.data || {}
          setValues({
            name: scheme.name || '',
            isActive: scheme.isActive ?? true,
            details: (scheme.details || []).map(rate => ({
              incentiveSchemeDetailId: rate.incentiveSchemeDetailId,
              serviceTypeId: rate.serviceTypeId,
              processStageId: rate.processStageId,
              calculationUnit: rate.calculationUnit || 'Kg',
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
        setError(validation || e.response?.data?.message || 'Gagal memuat data skema insentif.')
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
    details: current.details.map((rate, i) => i === index ? { ...rate, [key]: value } : rate),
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
        isActive: Boolean(values.isActive),
        details: values.details.map(({ isNew, incentiveSchemeDetailId, ...rate }) => ({ ...rate, amount: Number(rate.amount), endDate: rate.endDate || null })),
      }
      await apiClient({ url: id ? `/incentive-schemes/${id}` : '/incentive-schemes', method: id ? 'put' : 'post', data: payload })
      navigate('/incentive-schemes', { state: { notice: id ? 'Skema insentif berhasil diperbarui.' : 'Skema insentif berhasil ditambahkan.' } })
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan skema insentif.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Skema Insentif' : 'Tambah Skema Insentif'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
          <strong className="fs-5">{id ? 'Ubah Skema Insentif' : 'Tambah Skema Insentif'}</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" /><span>Memuat data skema insentif...</span></div> : (
            <CForm onSubmit={save}>
              {error && <CAlert color="danger">{error}</CAlert>}
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Skema</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <CFormInput label={<span>Nama Skema Insentif <span className="text-danger">*</span></span>} placeholder="Contoh: Insentif Operator Reguler" value={values.name} onChange={e => change('name', e.target.value)} maxLength={120} required disabled={saving} />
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
                <div><div className="fw-semibold">Daftar Tarif Insentif</div><div className="small text-body-secondary">Tarif dibedakan berdasarkan jenis layanan, tahapan proses, dan satuan hitung. Periode tarif tidak boleh tumpang tindih.</div></div>
                <CButton color="primary" variant="outline" size="sm" type="button" onClick={addRate} disabled={saving}>Tambah Tarif</CButton>
              </div>
              {values.details.map((rate, index) => (
                <CCard key={rate.incentiveSchemeDetailId || `new-${index}`} className="border mb-3">
                  <CCardHeader className="d-flex justify-content-between align-items-center py-2"><strong className="small">Tarif {index + 1}{!rate.isNew && <span className="text-body-secondary fw-normal ms-2">Riwayat tersimpan</span>}</strong>{rate.isNew && values.details.length > 1 && <CButton color="danger" variant="ghost" size="sm" type="button" onClick={() => removeNewRate(index)} disabled={saving}>Hapus Baris</CButton>}</CCardHeader>
                  <CCardBody>
                    <CRow className="g-3">
                      <CCol xs={12} md={3}><CFormSelect label={<span>Jenis Layanan <span className="text-danger">*</span></span>} value={rate.serviceTypeId} onChange={e => changeRate(index, 'serviceTypeId', e.target.value)} options={[{ label: 'Pilih jenis layanan', value: '' }, ...options.serviceTypes.map(x => ({ label: x.name, value: x.serviceTypeId }))]} required disabled={saving || !rate.isNew} /></CCol>
                      <CCol xs={12} md={3}><CFormSelect label={<span>Tahapan Proses <span className="text-danger">*</span></span>} value={rate.processStageId} onChange={e => changeRate(index, 'processStageId', e.target.value)} options={[{ label: 'Pilih tahapan proses', value: '' }, ...options.processStages.map(x => ({ label: x.name, value: x.processStageId }))]} required disabled={saving || !rate.isNew} /></CCol>
                      <CCol xs={6} md={2}><CFormSelect label={<span>Satuan Hitung <span className="text-danger">*</span></span>} value={rate.calculationUnit} onChange={e => changeRate(index, 'calculationUnit', e.target.value)} options={[{ label: 'Per Kg', value: 'Kg' }, { label: 'Per Piece', value: 'Piece' }]} required disabled={saving || !rate.isNew} /></CCol>
                      <CCol xs={6} md={4}><CFormInput type="number" min="0" step="0.01" label={<span>Nominal Insentif (Rp) <span className="text-danger">*</span></span>} placeholder="Masukkan nominal" value={rate.amount} onChange={e => changeRate(index, 'amount', e.target.value)} required disabled={saving || !rate.isNew} /></CCol>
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
