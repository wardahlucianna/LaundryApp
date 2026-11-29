import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSwitch, CFormTextarea, CRow, CSpinner,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const initialValues = { name: '', description: '', isActive: true }

const ProcessStageForm = () => {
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

    apiClient.get(`/process-stages/${id}`, { signal: controller.signal })
      .then(({ data: payload }) => {
        if (!active) return
        const data = payload.data || {}
        setValues({
          name: data.name || '',
          description: data.description || '',
          isActive: data.isActive ?? true,
        })
      })
      .catch((loadError) => {
        if (!active || loadError.code === 'ERR_CANCELED') return
        const validationMessage = loadError.response?.data?.errors
          ? Object.values(loadError.response.data.errors).flat().join(' ')
          : ''
        setError(validationMessage || loadError.response?.data?.message || 'Gagal memuat tahapan proses.')
      })
      .finally(() => active && setLoading(false))

    return () => {
      active = false
      controller.abort()
    }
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
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || '',
        isActive: Boolean(values.isActive),
      }

      await apiClient({
        url: id ? `/process-stages/${id}` : '/process-stages',
        method: id ? 'put' : 'post',
        data: payload,
      })

      navigate('/process-stages', {
        state: { notice: id ? 'Tahapan proses berhasil diperbarui.' : 'Tahapan proses berhasil ditambahkan.' },
      })
    } catch (saveError) {
      const validationMessage = saveError.response?.data?.errors
        ? Object.values(saveError.response.data.errors).flat().join(' ')
        : ''
      setError(validationMessage || saveError.response?.data?.message || 'Gagal menyimpan tahapan proses.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout
      title={id ? 'Ubah Tahapan Proses' : 'Tambah Tahapan Proses'}
      className="role-form-page"
      error={error}
      onClearError={() => setError('')}
    >
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader
          className="d-flex align-items-center py-3"
          style={{
            backgroundColor: 'var(--cui-tertiary-bg)',
            borderBottom: '1px solid var(--cui-border-color)',
          }}
        >
          <strong className="fs-5">{id ? 'Ubah Tahapan Proses' : 'Tambah Tahapan Proses'}</strong>
        </CCardHeader>

        <CCardBody className="p-4">
          {loading ? (
            <div className="d-flex align-items-center gap-2 py-3 text-body-secondary">
              <CSpinner size="sm" />
              <span>Memuat data tahapan proses...</span>
            </div>
          ) : (
            <CForm onSubmit={save}>
              <div className="mb-4">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <CFormInput
                      label={<span>Nama Tahapan <span className="text-danger">*</span></span>}
                      placeholder="Masukkan nama tahapan proses"
                      value={values.name}
                      onChange={change('name')}
                      maxLength={100}
                      required
                      disabled={saving}
                    />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <CFormTextarea
                      label="Deskripsi"
                      rows={3}
                      placeholder="Jelaskan aktivitas pada tahapan ini (opsional)"
                      value={values.description}
                      onChange={change('description')}
                      maxLength={2000}
                      disabled={saving}
                    />
                  </CCol>
                </CRow>
              </div>

              <div className="mb-2">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy">
                        <div className="fw-semibold mb-1">Status</div>
                        <div className="role-status-note">Tahapan nonaktif tidak dapat dipilih pada layanan baru.</div>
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
                <CButton
                  color="secondary"
                  size="sm"
                  variant="outline"
                  type="button"
                  disabled={saving}
                  onClick={() => navigate('/process-stages')}
                >
                  Batal
                </CButton>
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

export default ProcessStageForm
