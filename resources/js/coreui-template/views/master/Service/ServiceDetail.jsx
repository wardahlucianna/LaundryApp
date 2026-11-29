import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CRow, CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilPencil } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const formatQuantity = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 })
const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0))

const ReadOnlyField = ({ label, children, strong = false }) => (
  <div>
    <label className="form-label">{label}</label>
    <div
      className={`form-control bg-body-tertiary ${strong ? 'fw-semibold' : ''}`}
      aria-readonly="true"
      style={{ minHeight: '38px', height: 'auto', display: 'flex', alignItems: 'center', overflowWrap: 'anywhere' }}
    >
      {children || '-'}
    </div>
  </div>
)

const ServiceDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [service, setService] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setLoading(true)
    setError('')
    apiClient.get(`/services/${id}`, { signal: controller.signal })
      .then((response) => {
        if (active) setService(response.data?.data || null)
      })
      .catch((loadError) => {
        if (!active || loadError.code === 'ERR_CANCELED') return
        setError(loadError.response?.data?.message || 'Gagal memuat detail layanan.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [id])

  return (
    <MasterPageLayout
      title="Detail Layanan"
      className="role-form-page"
      error={error}
      onClearError={() => setError('')}
    >
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-3"
          style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}
        >
          <strong className="fs-5">Detail Layanan</strong>
          {service && (
            <CBadge color={service.isActive ? 'success' : 'secondary'} className="px-3 py-2">
              {service.isActive ? 'Aktif' : 'Nonaktif'}
            </CBadge>
          )}
        </CCardHeader>
        <CCardBody className="p-3 p-md-4">
          {loading ? (
            <div className="d-flex align-items-center gap-2 py-4 text-body-secondary">
              <CSpinner size="sm" />Memuat detail layanan...
            </div>
          ) : service ? (
            <>
              <section className="mb-4">
                <div className="fw-semibold mb-3">Informasi Layanan</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Jenis Layanan">{service.serviceType?.icon || '🧺'} {service.serviceType?.name || '-'}</ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Nama Layanan" strong>{service.name}</ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Satuan">{service.unit?.name || '-'}{service.unit?.symbol ? ` (${service.unit.symbol})` : ''}</ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Estimasi Pengerjaan">{service.duration} {service.durationUnit}</ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Minimal Order">
                      {service.hasMinimumOrder ? `${formatQuantity(service.minimumOrder)} ${service.unit?.symbol || service.unit?.name || ''}`.trim() : 'Tidak diberlakukan'}
                    </ReadOnlyField>
                  </CCol>
                </CRow>
              </section>

              <section className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <div className="fw-semibold">Tahapan Proses</div>
                    <div className="small text-body-secondary">Urutan tahapan yang akan dilalui oleh layanan ini.</div>
                  </div>
                  <span className="badge bg-primary">{service.processStages?.length || 0} Tahapan</span>
                </div>
                {service.processStages?.length ? (
                  <CRow className="g-3">
                    <CCol xs={12} md={6}>
                      <div className="border rounded p-3 h-100">
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                          <div className="fw-semibold">Urutan Tahapan Layanan</div>
                          <span className="badge bg-primary">{service.processStages.length} dipilih</span>
                        </div>
                        <div className="d-flex flex-column gap-2">
                          {service.processStages.map((stage, index) => (
                            <div key={stage.processStageId} className="border rounded p-2 d-flex align-items-center gap-2">
                              <span className="badge bg-primary">{index + 1}</span>
                              <div className="flex-grow-1 min-w-0">
                                <div className="fw-semibold">{stage.name}</div>
                                {stage.description && <div className="small text-body-secondary">{stage.description}</div>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CCol>
                  </CRow>
                ) : (
                  <div className="border rounded p-3 small text-body-secondary">Belum ada tahapan proses yang dipetakan.</div>
                )}
              </section>

              <section className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <div className="fw-semibold">Harga per Outlet</div>
                    <div className="small text-body-secondary">Harga layanan yang berlaku pada masing-masing outlet.</div>
                  </div>
                  <span className="small text-body-secondary">Harga dapat berbeda antar outlet</span>
                </div>
                {service.prices?.length ? (
                  <CRow className="g-3">
                    {service.prices.map((price) => (
                      <CCol xs={12} md={6} key={price.outletId}>
                        <div className="border rounded p-3 h-100">
                          <label className="form-label fw-semibold">{price.outlet || 'Outlet'}</label>
                          <div className="input-group">
                            <span className="input-group-text">Rp</span>
                            <div className="form-control bg-body-tertiary fw-semibold d-flex align-items-center" aria-readonly="true" style={{ minHeight: '38px' }}>
                              {formatRupiah(price.price).replace(/^Rp\\s?/, '')}
                            </div>
                          </div>
                        </div>
                      </CCol>
                    ))}
                  </CRow>
                ) : (
                  <div className="border rounded p-3 small text-body-secondary">Belum ada informasi harga outlet.</div>
                )}
              </section>

              <section className="border-top pt-4">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy">
                        <div className="fw-semibold mb-1">Status Layanan</div>
                        <div className="role-status-note">Layanan {service.isActive ? 'aktif dapat digunakan dalam transaksi' : 'nonaktif tidak dapat digunakan dalam transaksi'}.</div>
                      </div>
                      <CBadge color={service.isActive ? 'success' : 'secondary'}>{service.isActive ? 'Aktif' : 'Nonaktif'}</CBadge>
                    </div>
                  </CCol>
                </CRow>
              </section>

              <div className="d-flex flex-wrap justify-content-end gap-2 mt-4 pt-3 border-top">
                <CButton color="secondary" size="sm" variant="outline" type="button" onClick={() => navigate('/services')}>
                  <CIcon icon={cilArrowLeft} className="me-1" />Kembali
                </CButton>
                <CButton color="primary" size="sm" type="button" onClick={() => navigate(`/services/form/${service.serviceId}`)}>
                  <CIcon icon={cilPencil} className="me-1" />Ubah Layanan
                </CButton>
              </div>
            </>
          ) : (
            <div className="text-center text-body-secondary py-4">Data layanan tidak ditemukan.</div>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default ServiceDetail
