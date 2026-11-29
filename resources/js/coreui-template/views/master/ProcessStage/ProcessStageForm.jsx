import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CButton, CCard, CCardBody, CCardHeader, CCol, CForm, CFormInput, CFormSwitch, CFormTextarea, CRow, CSpinner } from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const initialValues = { code: '', name: '', description: '', isActive: true }

const ProcessStageForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let active = true
    apiClient.get(`/process-stages/${id}`)
      .then(({ data }) => active && setValues({ ...initialValues, ...(data.data || {}) }))
      .catch((e) => active && setError(e.response?.data?.message || 'Gagal memuat tahapan proses.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [id])

  const change = (key) => (event) => setValues((current) => ({
    ...current,
    [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  }))

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = { ...values, code: values.code.trim().toUpperCase(), name: values.name.trim() }
      if (id) await apiClient.put(`/process-stages/${id}`, payload)
      else await apiClient.post('/process-stages', payload)
      navigate('/process-stages', { state: { notice: `Tahapan proses berhasil ${id ? 'diperbarui' : 'ditambahkan'}.` } })
    } catch (e) {
      const validation = e.response?.data?.errors
      setError((validation ? Object.values(validation).flat()[0] : null) || e.response?.data?.message || 'Gagal menyimpan tahapan proses.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Tahapan Proses' : 'Tambah Tahapan Proses'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="py-3"><strong className="fs-5">{id ? 'Ubah Tahapan Proses' : 'Tambah Tahapan Proses'}</strong></CCardHeader>
        <CCardBody className="p-4">
          {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" />Memuat tahapan proses...</div> : (
            <CForm onSubmit={save}>
              <CRow className="g-3">
                <CCol xs={12} md={6}><CFormInput label="Kode Tahapan *" placeholder="Contoh: SORTIR" value={values.code} onChange={change('code')} maxLength={30} required disabled={saving} /></CCol>
                <CCol xs={12} md={6}><CFormInput label="Nama Tahapan *" placeholder="Contoh: Sortir" value={values.name} onChange={change('name')} maxLength={100} required disabled={saving} /></CCol>
                <CCol xs={12}><CFormTextarea label="Deskripsi" rows={3} placeholder="Jelaskan aktivitas pada tahapan ini (opsional)" value={values.description || ''} onChange={change('description')} disabled={saving} /></CCol>
                <CCol xs={12} md={6}><div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100"><div><div className="fw-semibold mb-1">Status</div><div className="role-status-note">Tahapan nonaktif tidak dapat dipilih pada layanan baru.</div></div><CFormSwitch label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={change('isActive')} disabled={saving} /></div></CCol>
              </CRow>
              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top"><CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/process-stages')}>Batal</CButton><CButton color="primary" size="sm" type="submit" disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan'}</CButton></div>
            </CForm>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default ProcessStageForm
