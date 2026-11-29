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

const ServiceDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [service, setService] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    apiClient.get(`/services/${id}`)
      .then((response) => {
        if (active) setService(response.data?.data || null)
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || 'Gagal memuat detail layanan.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  const headingActions = (
    <>
      <CButton color="secondary" variant="outline" size="sm" onClick={() => navigate('/services')}>
        <CIcon icon={cilArrowLeft} className="me-1" />Kembali
      </CButton>
      {service && (
        <CButton color="primary" size="sm" onClick={() => navigate(`/services/form/${service.serviceId}`)}>
          <CIcon icon={cilPencil} className="me-1" />Ubah Layanan
        </CButton>
      )}
    </>
  )

  return (
    <MasterPageLayout title="Detail Layanan" className="role-detail-page" headingActions={headingActions} error={error} onClearError={() => setError('')}>
      <div className="role-detail-page">
        {loading ? (
          <CCard className="role-panel role-form-card mb-4">
            <CCardBody>
              <div className="d-flex align-items-center gap-2 py-4 text-body-secondary">
                <CSpinner size="sm" />Memuat detail layanan...
              </div>
            </CCardBody>
          </CCard>
        ) : service ? (
          <CCard className="role-panel role-form-card mb-0">
            <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
              <strong className="fs-5">Informasi Layanan</strong>
            </CCardHeader>
            <CCardBody className="p-3 p-md-4">
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Dasar</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <label className="form-label">Jenis Layanan</label>
                    <div className="form-control bg-body-tertiary" aria-readonly="true">{service.serviceType?.icon || '🧺'} {service.serviceType?.name || '-'}</div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Nama Layanan</label>
                    <div className="form-control bg-body-tertiary fw-semibold" aria-readonly="true">{service.name}</div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Satuan</label>
                    <div className="form-control bg-body-tertiary" aria-readonly="true">{service.unit?.name || '-'}{service.unit?.symbol ? ` (${service.unit.symbol})` : ''}</div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Estimasi Pengerjaan</label>
                    <div className="form-control bg-body-tertiary" aria-readonly="true">{service.duration} {service.durationUnit}</div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Minimal Order</label>
                    <div className="form-control bg-body-tertiary" aria-readonly="true">{service.hasMinimumOrder ? `${formatQuantity(service.minimumOrder)} ${service.unit?.symbol || service.unit?.name || ''}`.trim() : 'Tidak diberlakukan'}</div>
                  </CCol>
                </CRow>
              </div>

              <div className="border-top pt-4 mb-4">
                <div className="fw-semibold mb-3">Tahapan Proses</div>
                {service.processStages?.length ? (
                  <CRow className="g-3">
                    <CCol xs={12} md={8}>
                      <div className="border rounded p-3">
                        <div className="fw-semibold mb-3">Urutan Tahapan Layanan</div>
                        <div className="d-flex flex-column gap-2">
                          {service.processStages.map((stage, index) => (
                            <div key={stage.processStageId} className="border rounded p-3 d-flex align-items-center gap-3">
                              <span className="badge bg-primary">{index + 1}</span>
                              <span className="fw-semibold">{stage.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CCol>
                  </CRow>
                ) : <div className="border rounded p-3 small text-body-secondary">Belum ada tahapan proses yang dipetakan.</div>}
              </div>

              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div className="fw-semibold">Harga per Outlet</div>
                  <span className="small text-body-secondary">Harga dapat berbeda antar outlet</span>
                </div>
                {service.prices?.length ? (
                  <CRow className="g-3">
                    {service.prices.map((price) => (
                      <CCol xs={12} md={6} key={price.outletId}>
                        <div className="border rounded p-3 h-100">
                          <label className="form-label fw-semibold">{price.outlet || 'Outlet'}</label>
                          <div className="form-control bg-body-tertiary fw-semibold" aria-readonly="true">{formatRupiah(price.price)}</div>
                        </div>
                      </CCol>
                    ))}
                  </CRow>
                ) : <div className="border rounded p-3 small text-body-secondary">Belum ada informasi harga outlet.</div>}
              </div>

              <div className="border-top pt-4">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy">
                        <div className="fw-semibold mb-1">Status</div>
                        <div className="role-status-note">Status penggunaan layanan.</div>
                      </div>
                      <CBadge color={service.isActive ? 'success' : 'secondary'}>{service.isActive ? 'Aktif' : 'Nonaktif'}</CBadge>
                    </div>
                  </CCol>
                </CRow>
              </div>
            </CCardBody>
          </CCard>
        ) : (
          <CCard className="role-panel mb-4">
            <CCardBody className="text-center text-body-secondary py-4">Data layanan tidak ditemukan.</CCardBody>
          </CCard>
        )}
      </div>
    </MasterPageLayout>
  )
}

export default ServiceDetail
