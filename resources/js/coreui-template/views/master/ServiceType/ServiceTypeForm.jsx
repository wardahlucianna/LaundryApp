import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const iconOptions = [
  { value: '🧺', label: '🧺 Keranjang - Cuci / Laundry' },
  { value: '👔', label: '👔 Kemeja - Setrika / Pakaian' },
  { value: '✨', label: '✨ Kilau - Dry Clean / Perawatan khusus' },
  { value: '👟', label: '👟 Sepatu' },
  { value: '🛏️', label: '🛏️ Bed Cover / Perlengkapan tidur' },
  { value: '🧼', label: '🧼 Sabun - Perawatan umum' },
  { value: '🧴', label: '🧴 Perawatan khusus' },
  { value: '🧵', label: '🧵 Perbaikan / Jahit' },
]

const initialValues = { name: '', icon: '🧺', isActive: true }

const ServiceTypeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return undefined
    }

    setLoading(true)
    let active = true
    const controller = new AbortController()
    apiClient.get(`/service-types/${id}`, { signal: controller.signal })
      .then(({ data: payload }) => {
        if (!active) return
        const data = payload.data || {}
        setValues({
          name: data.name || '',
          icon: data.icon || '🧺',
          isActive: data.isActive ?? true,
        })
      })
      .catch((loadError) => {
        if (!active || loadError.code === 'ERR_CANCELED') return
        const validationMessage = loadError.response?.data?.errors ? Object.values(loadError.response.data.errors).flat().join(' ') : ''
        setError(validationMessage || loadError.response?.data?.message || 'Gagal memuat jenis layanan.')
      })
      .finally(() => active && setLoading(false))

    return () => { active = false; controller.abort() }
  }, [id])

  const change = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues((current) => ({ ...current, [key]: value }))
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await apiClient({ url: id ? `/service-types/${id}` : '/service-types', method: id ? 'put' : 'post', data: values })
      navigate('/service-types', {
        state: { notice: id ? 'Jenis layanan berhasil diperbarui.' : 'Jenis layanan berhasil ditambahkan.' },
      })
    } catch (saveError) {
      const validationMessage = saveError.response?.data?.errors ? Object.values(saveError.response.data.errors).flat().join(' ') : ''
      setError(validationMessage || saveError.response?.data?.message || 'Gagal menyimpan jenis layanan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Jenis Layanan' : 'Tambah Jenis Layanan'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
          <strong className="fs-5">{id ? 'Ubah Jenis Layanan' : 'Tambah Jenis Layanan'}</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? (
            <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" /><span>Memuat data jenis layanan...</span></div>
          ) : (
            <CForm onSubmit={save}>
              <CRow className="g-3">
                <CCol xs={12} md={6}>
                  <CFormInput
                    label={<span>Nama Jenis Layanan <span className="text-danger">*</span></span>}
                    placeholder="Masukkan nama jenis layanan"
                    value={values.name}
                    onChange={change('name')}
                    maxLength={100}
                    required
                    disabled={saving}
                  />
                </CCol>
                <CCol xs={12} md={6}>
                  <CFormSelect
                    label={<span>Ikon Jenis Layanan <span className="text-danger">*</span></span>}
                    value={values.icon}
                    onChange={change('icon')}
                    options={iconOptions.map((option) => ({ label: option.label, value: option.value }))}
                    disabled={saving}
                    required
                  />
                  <div className="d-flex align-items-center gap-2 mt-2 small text-body-secondary">
                    <span className="fs-3" aria-hidden="true">{values.icon}</span>
                    <span>Pratinjau ikon jenis layanan</span>
                  </div>
                </CCol>
              </CRow>

              <div className="mt-4">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy">
                        <div className="fw-semibold mb-1">Status</div>
                        <div className="role-status-note">Jenis layanan aktif dapat digunakan pada master layanan.</div>
                      </div>
                      <CFormSwitch
                        className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`}
                        label={values.isActive ? 'Aktif' : 'Nonaktif'}
                        checked={Boolean(values.isActive)}
                        onChange={change('isActive')}
                        disabled={saving}
                      />
                    </div>
                  </CCol>
                </CRow>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/service-types')}>Batal</CButton>
                <CButton color="primary" size="sm" type="submit" disabled={saving}>
                  {saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan'}
                </CButton>
              </div>
            </CForm>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default ServiceTypeForm
