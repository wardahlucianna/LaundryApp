import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput, CFormSwitch, CRow, CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilPencil } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient, { getDeduped } from '../../../../services/api'

const formatQuantity = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 })
const formatRupiah = (value) => new Intl.NumberFormat('id-ID').format(Number(value || 0))

const ReadOnlyField = ({ label, children, strong = false }) => (
  <div>
    <label className="form-label">{label}</label>
    <div
      className={`form-control bg-body-tertiary d-flex align-items-center ${strong ? 'fw-semibold' : ''}`}
      aria-readonly="true"
      style={{ minHeight: '38px', height: 'auto', overflowWrap: 'anywhere' }}
    >
      {children || '-'}
    </div>
  </div>
)

const ServiceDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [service, setService] = useState(null)
  const [serviceTypes, setServiceTypes] = useState([])
  const [units, setUnits] = useState([])
  const [outlets, setOutlets] = useState([])
  const [processStages, setProcessStages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [serviceResponse, typesResponse, unitsResponse, outletsResponse, stagesResponse] = await Promise.all([
          getDeduped(`/services/${id}`),
          getDeduped('/service-types/options'),
          getDeduped('/units/options'),
          getDeduped('/outlets/options'),
          getDeduped('/process-stages/options'),
        ])
        if (!active) return
        setService(serviceResponse.data?.data || null)
        setServiceTypes(typesResponse.data?.data || [])
        setUnits(unitsResponse.data?.data || [])
        setOutlets(outletsResponse.data?.data || [])
        setProcessStages(stagesResponse.data?.data || [])
      } catch (loadError) {
        if (!active) return
        setError(loadError.response?.data?.message || 'Gagal memuat detail layanan.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [id])

  const selectedServiceType = serviceTypes.find((type) => type.serviceTypeId === service?.serviceTypeId)
  const selectedUnit = units.find((unit) => unit.unitId === service?.unitId)
  const selectedStageIds = new Set((service?.processStages || []).map((stage) => stage.processStageId))
  const selectedStages = service?.processStages || []
  const availableStages = processStages.filter((stage) => !selectedStageIds.has(stage.processStageId))
  const priceByOutlet = new Map((service?.prices || []).map((price) => [price.outletId, price]))

  return (
    <MasterPageLayout
      title="Detail Layanan"
      className="role-form-page"
      error={error}
      onClearError={() => setError('')}
    >
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader
          className="d-flex align-items-center py-3"
          style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}
        >
          <strong className="fs-5">Detail Layanan</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? (
            <div className="d-flex align-items-center gap-2 py-3 text-body-secondary">
              <CSpinner size="sm" />Memuat detail layanan...
            </div>
          ) : service ? (
            <>
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Layanan</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Jenis Layanan">
                      {selectedServiceType ? `${selectedServiceType.icon || '🧺'} ${selectedServiceType.name}` : '-'}
                    </ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Nama Layanan" strong>{service.name}</ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <ReadOnlyField label="Satuan">
                      {selectedUnit ? `${selectedUnit.name}${selectedUnit.symbol ? ` (${selectedUnit.symbol})` : ''}` : '-'}
                    </ReadOnlyField>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <div>
                      <label className="form-label">Estimasi Pengerjaan <span className="text-danger">*</span></label>
                      <div className="d-flex gap-2">
                        <CFormInput type="number" value={service.duration ?? ''} readOnly aria-label="Durasi pengerjaan" />
                        <CFormInput value={service.durationUnit || 'Hari'} readOnly aria-label="Satuan durasi" style={{ maxWidth: 150 }} />
                      </div>
                    </div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <div>
                      <div className="form-check mb-2">
                        <input className="form-check-input" type="checkbox" id="detailHasMinimumOrder" checked={Boolean(service.hasMinimumOrder)} readOnly disabled />
                        <label className="form-check-label fw-semibold" htmlFor="detailHasMinimumOrder">Terapkan Minimal Order</label>
                      </div>
                      {service.hasMinimumOrder && (
                        <>
                          <ReadOnlyField label="Minimal Order">
                            {formatQuantity(service.minimumOrder)}
                          </ReadOnlyField>
                          <div className="form-text">Jumlah minimum pesanan dalam satuan layanan yang dipilih.</div>
                        </>
                      )}
                    </div>
                  </CCol>
                </CRow>
              </div>

              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <div className="fw-semibold">Tahapan Proses</div>
                    <div className="small text-body-secondary">Urutan tahapan yang digunakan layanan ini.</div>
                  </div>
                  <span className="small text-body-secondary">{selectedStages.length} tahapan dipilih</span>
                </div>
                {processStages.length ? (
                  <CRow className="g-3">
                    <CCol xs={12} md={6}>
                      <div className="border rounded p-3 h-100">
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                          <div className="fw-semibold">Urutan Tahapan Layanan</div>
                          <span className="badge bg-primary">{selectedStages.length} dipilih</span>
                        </div>
                        {selectedStages.length ? (
                          <div className="d-flex flex-column gap-2">
                            {selectedStages.map((stage, index) => (
                              <div key={stage.processStageId} className="border rounded p-2 d-flex align-items-center gap-2">
                                <span className="badge bg-primary">{index + 1}</span>
                                <div className="flex-grow-1 min-w-0">
                                  <div className="fw-semibold">{stage.name}</div>
                                  {stage.description && <div className="small text-body-secondary">{stage.description}</div>}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : <div className="small text-body-secondary border rounded p-3">Belum ada tahapan yang dipilih.</div>}
                      </div>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <div className="border rounded p-3 h-100">
                        <div className="fw-semibold mb-3">Tahapan Tidak Digunakan</div>
                        {availableStages.length ? (
                          <div className="d-flex flex-column gap-2">
                            {availableStages.map((stage) => (
                              <div key={stage.processStageId} className="border rounded p-2 d-flex align-items-center gap-2">
                                <input className="form-check-input mt-0" type="checkbox" checked={false} readOnly disabled aria-label={stage.name} />
                                <span className="flex-grow-1"><span className="fw-semibold">{stage.name}</span></span>
                              </div>
                            ))}
                          </div>
                        ) : <div className="small text-body-secondary border rounded p-3">Semua tahapan sudah digunakan.</div>}
                      </div>
                    </CCol>
                  </CRow>
                ) : (
                  <CAlert color="warning" className="mb-0">Belum ada tahapan proses. Tambahkan melalui Master Tahapan Proses.</CAlert>
                )}
                <div className="small text-body-secondary mt-2">{selectedStages.length} tahapan dipilih. Urutan di atas berlaku khusus untuk layanan ini.</div>
              </div>

              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <div className="fw-semibold">Harga per Outlet</div>
                    <div className="small text-body-secondary">Outlet diambil dari Master Outlet. Harga outlet aktif wajib diisi.</div>
                  </div>
                  <span className="small text-body-secondary">Harga dapat berbeda antar outlet</span>
                </div>
                {outlets.length ? (
                  <CRow className="g-3">
                    {outlets.map((outlet) => {
                      const price = priceByOutlet.get(outlet.outletId)
                      return (
                        <CCol xs={12} md={6} key={outlet.outletId}>
                          <div className="border rounded p-3 h-100">
                            <label className="form-label fw-semibold">{outlet.name}</label>
                            <div className="input-group">
                              <span className="input-group-text">Rp</span>
                              <CFormInput type="text" value={price ? formatRupiah(price.price) : '-'} readOnly aria-label={`Harga ${outlet.name}`} />
                            </div>
                          </div>
                        </CCol>
                      )
                    })}
                  </CRow>
                ) : (
                  <CAlert color="warning" className="mb-0">Belum ada outlet. Tambahkan outlet melalui Master Outlet terlebih dahulu.</CAlert>
                )}
              </div>

              <div className="border-top pt-4">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy">
                        <div className="fw-semibold mb-1">Status</div>
                        <div className="role-status-note">Layanan aktif dapat digunakan dalam transaksi.</div>
                      </div>
                      <CFormSwitch
                        className={`role-status-switch ${service.isActive ? 'is-active' : 'is-inactive'}`}
                        label={service.isActive ? 'Aktif' : 'Nonaktif'}
                        checked={Boolean(service.isActive)}
                        disabled
                      />
                    </div>
                  </CCol>
                </CRow>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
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
