import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput,
  CFormSelect, CModal, CModalBody, CModalFooter, CModalHeader,
  CModalTitle, CRow, CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilSearch, cilReload, cilTrash } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import ConfirmModal from '../../../components/ConfirmModal'
import apiClient, { getDeduped } from '../../../../services/api'

const formatQuantity = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 })
const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0))

const ServiceList = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [rows, setRows] = useState([])
  const [serviceTypes, setServiceTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [serviceTypesLoading, setServiceTypesLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeType, setActiveType] = useState(location.state?.activeType || 'Semua')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusInput, setStatusInput] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [detailService, setDetailService] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const pageSize = 10

  const loadServices = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: String(pageSize) })
      if (search) params.set('search', search)
      if (status !== '') params.set('isActive', status)

      if (activeType !== 'Semua') {
        const selectedType = serviceTypes.find((type) => type.name === activeType)
        if (selectedType?.serviceTypeId) params.set('serviceTypeId', selectedType.serviceTypeId)
      }

      const response = await getDeduped(`/services?${params.toString()}`)
      const payload = response.data || {}
      setRows(payload.data || [])
      setPagination({
        current_page: payload.current_page || 1,
        last_page: payload.last_page || 1,
        total: payload.total || 0,
      })
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Gagal memuat data layanan.')
    } finally {
      setLoading(false)
    }
  }, [page, search, status, activeType, serviceTypes])

  useEffect(() => {
    let active = true
    getDeduped('/service-types/options')
      .then((response) => {
        if (!active) return
        const types = response.data?.data || []
        setServiceTypes(types)
        if (activeType !== 'Semua' && !types.some((type) => type.name === activeType)) {
          setActiveType('Semua')
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || 'Gagal memuat jenis layanan.')
      })
      .finally(() => {
        if (active) setServiceTypesLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    loadServices()
  }, [loadServices])

  const tabs = [{ name: 'Semua', icon: '▦' }, ...serviceTypes]

  const applySearch = () => {
    const nextSearch = searchInput.trim()
    const nextStatus = statusInput
    if (nextSearch === search && nextStatus === status && page === 1) {
      loadServices()
      return
    }
    setPage(1)
    setSearch(nextSearch)
    setStatus(nextStatus)
  }

  const resetSearch = () => {
    setSearchInput('')
    setStatusInput('')
    if (search === '' && status === '' && page === 1) {
      loadServices()
      return
    }
    setSearch('')
    setStatus('')
    setPage(1)
  }

  const openDetail = async (row) => {
    setDetailService(null)
    setDetailLoading(true)
    try {
      const response = await apiClient.get(`/services/${row.serviceId}`)
      setDetailService(response.data?.data || null)
    } catch (detailError) {
      setError(detailError.response?.data?.message || 'Gagal memuat detail layanan.')
    } finally {
      setDetailLoading(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await apiClient.delete(`/services/${deleteTarget.serviceId}`)
      setNotice(`Layanan "${deleteTarget.name}" berhasil dihapus.`)
      setDeleteTarget(null)
      if (page === 1) {
        await loadServices()
      } else {
        setPage(1)
      }
    } catch (deleteError) {
      setError(deleteError.response?.data?.message || 'Gagal menghapus layanan.')
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (pagination.current_page - 1) * pageSize + index + 1 },
    { key: 'name', title: 'Nama Layanan', render: (row) => <div className="fw-semibold">{row.name}</div> },
    { key: 'unit', title: 'Satuan', width: 90, render: (row) => row.unit?.symbol || row.unit?.name || '-' },
    { key: 'minimumOrder', title: 'Minimal Order', width: 130, render: (row) => row.hasMinimumOrder ? `${formatQuantity(row.minimumOrder)} ${row.unit?.symbol || row.unit?.name || ''}`.trim() : '-' },
    { key: 'duration', title: 'Estimasi', width: 110, render: (row) => `${row.duration} ${row.durationUnit}` },
    { key: 'status', title: 'Status', width: 100, render: (row) => <CBadge color={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Aktif' : 'Nonaktif'}</CBadge> },
    {
      key: 'actions', title: 'Aksi', width: 150, className: 'text-center', headerClassName: 'text-center',
      render: (row) => (
        <div className="table-actions d-inline-flex gap-2">
          <CButton color="info" variant="outline" size="sm" onClick={() => openDetail(row)} title="Detail layanan" aria-label={`Detail ${row.name}`}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
            </svg></CButton>
          <CButton color="primary" variant="outline" size="sm" onClick={() => navigate(`/services/form/${row.serviceId}`)} title="Ubah layanan" aria-label={`Ubah ${row.name}`}><CIcon icon={cilPencil} /></CButton>
          <CButton color="danger" variant="outline" size="sm" onClick={() => setDeleteTarget(row)} title="Hapus layanan" aria-label={`Hapus ${row.name}`}><CIcon icon={cilTrash} /></CButton>
        </div>
      ),
    },
  ]

  return (
    <MasterPageLayout title="Master Layanan" className="role-list-page" notice={notice} error={error} onClearNotice={() => setNotice('')} onClearError={() => setError('')}>
      <div className="role-list-page">
        <CCard className="role-panel role-list-panel mb-4">
          <CCardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div><strong className="fs-5">Daftar Layanan</strong><div className="small text-body-secondary mt-1">Kelola layanan dan jenis layanan pada setiap outlet.</div></div>
            <CButton color="primary" size="sm" className="role-compact-button" onClick={() => navigate('/services/form', { state: { serviceType: activeType === 'Semua' ? '' : activeType } })}><CIcon icon={cilPlus} className="me-1" />Tambah Layanan</CButton>
          </CCardHeader>
          <CCardBody>
            <div className="mb-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <div className="fw-semibold">Kategori Layanan</div><small className="text-body-secondary">Pilih kategori untuk memfilter layanan</small>
              </div>
              <div className="d-flex flex-nowrap gap-2 overflow-auto pb-2" role="group" aria-label="Filter jenis layanan">
                {tabs.map((type) => {
                  const selected = activeType === type.name
                  return <button key={type.name} type="button" aria-pressed={selected} onClick={() => { setActiveType(type.name); setSearchInput(''); setSearch(''); setStatusInput(''); setStatus(''); setPage(1) }} className={`btn d-inline-flex align-items-center gap-2 rounded-pill px-3 py-2 text-nowrap flex-shrink-0 ${selected ? 'btn-primary shadow-sm' : 'btn-light border text-body'}`} style={{ transition: 'all 160ms ease', fontWeight: selected ? 600 : 500 }}><span className="fs-6" aria-hidden="true">{type.icon || '🧺'}</span><span>{type.name}</span></button>
                })}
              </div>
              {(serviceTypesLoading || loading) && <div className="d-flex align-items-center gap-2 small text-body-secondary mt-1"><CSpinner size="sm" />Memuat data layanan...</div>}
            </div>
            <CRow className="mb-3"><CCol xs={12}>
              <div className="d-flex flex-column gap-2 w-100">
                <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 w-100">
                  <CFormInput className="flex-grow-1 w-auto" placeholder="Cari nama layanan" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), applySearch())} />
                  <CFormSelect style={{ maxWidth: 160 }} value={statusInput} onChange={(event) => setStatusInput(event.target.value)} options={[{ label: 'Semua Status', value: '' }, { label: 'Aktif', value: '1' }, { label: 'Nonaktif', value: '0' }]} />
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2 pb-3 border-bottom">
                  <CButton color="primary" size="sm" className="role-search-button role-compact-button" onClick={applySearch}><CIcon icon={cilSearch} className="me-1" />Cari</CButton>
                  <CButton color="secondary" variant="outline" size="sm" className="role-reset-button role-compact-button" onClick={resetSearch}><CIcon icon={cilReload} className="me-1" />Reset</CButton>
                </div>
              </div>
            </CCol></CRow>
            <GlobalTable columns={columns} rows={rows} rowKey="serviceId" loading={loading} emptyMessage="Data layanan belum tersedia." hover responsive className="role-table" />
            <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={pageSize} onPageChange={setPage} loading={loading} />
          </CCardBody>
        </CCard>
      </div>

      <CModal visible={Boolean(detailService) || detailLoading} onClose={() => { if (!detailLoading) setDetailService(null) }} alignment="center" size="xl">
        <CModalHeader style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
          <CModalTitle className="fw-semibold">Detail Layanan</CModalTitle>
        </CModalHeader>
        <CModalBody className="p-3 p-md-4">
          {detailLoading ? (
            <div className="d-flex align-items-center gap-2 py-4 text-body-secondary">
              <CSpinner size="sm" />Memuat detail layanan...
            </div>
          ) : detailService && (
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
                      <div className="form-control bg-body-tertiary" aria-readonly="true">{detailService.serviceType?.icon || '🧺'} {detailService.serviceType?.name || '-'}</div>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <label className="form-label">Nama Layanan</label>
                      <div className="form-control bg-body-tertiary fw-semibold" aria-readonly="true">{detailService.name}</div>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <label className="form-label">Satuan</label>
                      <div className="form-control bg-body-tertiary" aria-readonly="true">{detailService.unit?.name || '-'}{detailService.unit?.symbol ? ` (${detailService.unit.symbol})` : ''}</div>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <label className="form-label">Estimasi Pengerjaan</label>
                      <div className="form-control bg-body-tertiary" aria-readonly="true">{detailService.duration} {detailService.durationUnit}</div>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <label className="form-label">Minimal Order</label>
                      <div className="form-control bg-body-tertiary" aria-readonly="true">{detailService.hasMinimumOrder ? `${formatQuantity(detailService.minimumOrder)} ${detailService.unit?.symbol || detailService.unit?.name || ''}`.trim() : 'Tidak diberlakukan'}</div>
                    </CCol>
                  </CRow>
                </div>

                <div className="border-top pt-4 mb-4">
                  <div className="fw-semibold mb-3">Tahapan Proses</div>
                  {detailService.processStages?.length ? (
                    <CRow className="g-3">
                      <CCol xs={12} md={8}>
                        <div className="border rounded p-3">
                          <div className="fw-semibold mb-3">Urutan Tahapan Layanan</div>
                          <div className="d-flex flex-column gap-2">
                            {detailService.processStages.map((stage, index) => (
                              <div key={stage.processStageId} className="border rounded p-3 d-flex align-items-center gap-3">
                                <span className="badge bg-primary">{index + 1}</span>
                                <span className="fw-semibold">{stage.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CCol>
                    </CRow>
                  ) : (
                    <div className="border rounded p-3 small text-body-secondary">Belum ada tahapan proses yang dipetakan.</div>
                  )}
                </div>

                <div className="border-top pt-4 mb-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div className="fw-semibold">Harga per Outlet</div>
                    <span className="small text-body-secondary">Harga dapat berbeda antar outlet</span>
                  </div>
                  {detailService.prices?.length ? (
                    <CRow className="g-3">
                      {detailService.prices.map((price) => (
                        <CCol xs={12} md={6} key={price.outletId}>
                          <div className="border rounded p-3 h-100">
                            <label className="form-label fw-semibold">{price.outlet || 'Outlet'}</label>
                            <div className="form-control bg-body-tertiary fw-semibold" aria-readonly="true">{formatRupiah(price.price)}</div>
                          </div>
                        </CCol>
                      ))}
                    </CRow>
                  ) : (
                    <div className="border rounded p-3 small text-body-secondary">Belum ada informasi harga outlet.</div>
                  )}
                </div>

                <div className="border-top pt-4">
                  <CRow className="g-3">
                    <CCol xs={12} md={6}>
                      <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                        <div className="role-status-copy">
                          <div className="fw-semibold mb-1">Status</div>
                          <div className="role-status-note">Status penggunaan layanan.</div>
                        </div>
                        <CBadge color={detailService.isActive ? 'success' : 'secondary'}>{detailService.isActive ? 'Aktif' : 'Nonaktif'}</CBadge>
                      </div>
                    </CCol>
                  </CRow>
                </div>
              </CCardBody>
            </CCard>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setDetailService(null)} disabled={detailLoading}>Tutup</CButton>
        </CModalFooter>
      </CModal>

      <ConfirmModal visible={Boolean(deleteTarget)} title="Konfirmasi Hapus Layanan" message={deleteTarget ? `Yakin ingin menghapus layanan "${deleteTarget.name}"?` : ''} confirmText={deleting ? 'Menghapus...' : 'Hapus'} cancelText="Batal" color="danger" onConfirm={confirmDelete} onCancel={() => !deleting && setDeleteTarget(null)} />
    </MasterPageLayout>
  )
}

export default ServiceList
