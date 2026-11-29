import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput,
  CFormSelect, CModal, CModalBody, CModalFooter, CModalHeader,
  CModalTitle, CRow, CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilInfo, cilPencil, cilPlus, cilSearch, cilReload, cilTrash, cilEye } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import ConfirmModal from '../../../components/ConfirmModal'
import { getDeduped } from '../../../../services/api'

const initialRows = [
  { serviceId: '1', name: 'Cuci Reguler', type: 'Cuci', unit: 'Kg', duration: '2 Hari', prices: [{ outlet: 'Gresik', price: 7000 }, { outlet: 'Nganjuk', price: 8000 }, { outlet: 'Surabaya', price: 9000 }], isActive: true },
  { serviceId: '2', name: 'Cuci Express', type: 'Cuci', unit: 'Kg', duration: '1 Hari', prices: [{ outlet: 'Gresik', price: 12000 }, { outlet: 'Nganjuk', price: 13000 }, { outlet: 'Surabaya', price: 14000 }], isActive: true },
  { serviceId: '3', name: 'Cuci Bed Cover', type: 'Cuci', unit: 'Pcs', duration: '3 Hari', prices: [{ outlet: 'Gresik', price: 25000 }, { outlet: 'Nganjuk', price: 27000 }, { outlet: 'Surabaya', price: 30000 }], isActive: true },
  { serviceId: '4', name: 'Cuci Sepatu', type: 'Cuci', unit: 'Pasang', duration: '3 Hari', prices: [{ outlet: 'Gresik', price: 35000 }, { outlet: 'Nganjuk', price: 35000 }, { outlet: 'Surabaya', price: 40000 }], isActive: false },
  { serviceId: '5', name: 'Setrika Reguler', type: 'Setrika', unit: 'Kg', duration: '1 Hari', prices: [{ outlet: 'Gresik', price: 5000 }, { outlet: 'Nganjuk', price: 5500 }, { outlet: 'Surabaya', price: 6000 }], isActive: true },
  { serviceId: '6', name: 'Setrika Express', type: 'Setrika', unit: 'Kg', duration: '6 Jam', prices: [{ outlet: 'Gresik', price: 9000 }, { outlet: 'Nganjuk', price: 10000 }, { outlet: 'Surabaya', price: 11000 }], isActive: true },
  { serviceId: '7', name: 'Dry Clean Jas', type: 'Dry Clean', unit: 'Pcs', duration: '3 Hari', prices: [{ outlet: 'Gresik', price: 45000 }, { outlet: 'Nganjuk', price: 48000 }, { outlet: 'Surabaya', price: 50000 }], isActive: true },
]

const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)

const ServiceList = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [rows, setRows] = useState(initialRows)
  const [serviceTypes, setServiceTypes] = useState([])
  const [serviceTypesLoading, setServiceTypesLoading] = useState(true)
  const [serviceTypesError, setServiceTypesError] = useState('')
  const [activeType, setActiveType] = useState(location.state?.activeType || 'Semua')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusInput, setStatusInput] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [detailService, setDetailService] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    let active = true
    getDeduped('/service-types?isActive=1&per_page=100')
      .then(({ data: payload }) => {
        if (!active) return
        const types = payload.data || []
        setServiceTypes(types)
        if (activeType !== 'Semua' && !types.some((type) => type.name === activeType)) {
          setActiveType('Semua')
        }
      })
      .catch((error) => {
        if (active) setServiceTypesError(error.response?.data?.message || 'Gagal memuat jenis layanan.')
      })
      .finally(() => active && setServiceTypesLoading(false))

    return () => { active = false }
  }, [])

  const tabs = [{ name: 'Semua', icon: '▦' }, ...serviceTypes]
  const filteredRows = useMemo(() => rows.filter((row) => {
    const matchesType = activeType === 'Semua' || row.type === activeType
    const matchesSearch = !search || row.name.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = status === '' || String(Number(row.isActive)) === status
    return matchesType && matchesSearch && matchesStatus
  }), [rows, activeType, search, status])

  const pageSize = 10
  const pageRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)
  const pagination = { current_page: page, last_page: Math.max(1, Math.ceil(filteredRows.length / pageSize)), total: filteredRows.length }

  const applySearch = () => { setSearch(searchInput.trim()); setStatus(statusInput); setPage(1) }
  const resetSearch = () => { setSearchInput(''); setSearch(''); setStatusInput(''); setStatus(''); setPage(1) }

  const confirmDelete = () => {
    if (!deleteTarget) return
    setRows((current) => current.filter((row) => row.serviceId !== deleteTarget.serviceId))
    setNotice(`Layanan "${deleteTarget.name}" dihapus dari daftar contoh.`)
    setDeleteTarget(null)
    setPage(1)
  }

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (page - 1) * pageSize + index + 1 },
    { key: 'name', title: 'Nama Layanan', render: (row) => <div><div className="fw-semibold">{row.name}</div><small className="text-body-secondary">{row.type}</small></div> },
    { key: 'unit', title: 'Satuan', width: 90, render: (row) => row.unit },
    { key: 'duration', title: 'Estimasi', width: 110, render: (row) => row.duration },
    { key: 'status', title: 'Status', width: 100, render: (row) => <CBadge color={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Aktif' : 'Nonaktif'}</CBadge> },
    {
      key: 'actions',
      title: 'Aksi',
      width: 150,
      className: 'text-center',
      headerClassName: 'text-center',
      render: (row) => (
        <div className="table-actions d-inline-flex gap-2">
          <CButton color="info" variant="outline" size="sm" onClick={() => setDetailService(row)} title="Detail layanan" aria-label={`Detail ${row.name}`}>
            <CIcon icon={cilEye} />
          </CButton>
          <CButton color="primary" variant="outline" size="sm" onClick={() => navigate(`/services/form/${row.serviceId}`, { state: { service: row } })} title="Ubah layanan" aria-label={`Ubah ${row.name}`}>
            <CIcon icon={cilPencil} />
          </CButton>
          <CButton color="danger" variant="outline" size="sm" onClick={() => setDeleteTarget(row)} title="Hapus layanan" aria-label={`Hapus ${row.name}`}>
            <CIcon icon={cilTrash} />
          </CButton>
        </div>
      ),
    },
  ]

  return (
    <MasterPageLayout title="Master Layanan" className="role-list-page" notice={notice} error={serviceTypesError} onClearNotice={() => setNotice('')} onClearError={() => setServiceTypesError('')}>
      <div className="role-list-page">
        <CCard className="role-panel role-list-panel mb-4">
          <CCardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div><strong className="fs-5">Daftar Layanan</strong><div className="small text-body-secondary mt-1">Kelola layanan dan jenis layanan pada setiap outlet.</div></div>
            <CButton color="primary" size="sm" className="role-compact-button" onClick={() => navigate('/services/form', { state: { serviceType: activeType === 'Semua' ? '' : activeType } })}><CIcon icon={cilPlus} className="me-1" />Tambah Layanan</CButton>
          </CCardHeader>
          <CCardBody>
            <div className="mb-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <div className="fw-semibold">Kategori Layanan</div>
                <small className="text-body-secondary">Pilih kategori untuk memfilter layanan</small>
              </div>
              <div className="d-flex flex-nowrap gap-2 overflow-auto pb-2" role="group" aria-label="Filter jenis layanan">
                {tabs.map((type) => {
                  const selected = activeType === type.name
                  return (
                    <button
                      key={type.name}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => { setActiveType(type.name); setPage(1) }}
                      className={`btn d-inline-flex align-items-center gap-2 rounded-pill px-3 py-2 text-nowrap flex-shrink-0 ${selected ? 'btn-primary shadow-sm' : 'btn-light border text-body'}`}
                      style={{ transition: 'all 160ms ease', fontWeight: selected ? 600 : 500 }}
                    >
                      <span className="fs-6" aria-hidden="true">{type.icon || '🧺'}</span>
                      <span>{type.name}</span>
                    </button>
                  )
                })}
              </div>
              {serviceTypesLoading && <div className="d-flex align-items-center gap-2 small text-body-secondary mt-1"><CSpinner size="sm" />Memuat kategori layanan...</div>}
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
            <GlobalTable columns={columns} rows={pageRows} rowKey="serviceId" loading={false} emptyMessage="Data layanan belum tersedia." hover responsive className="role-table" />
            <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={pageSize} onPageChange={setPage} loading={false} />
          </CCardBody>
        </CCard>
      </div>

      <CModal visible={Boolean(detailService)} onClose={() => setDetailService(null)} alignment="center" size="lg">
        <CModalHeader>
          <CModalTitle>Detail Layanan</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {detailService && (
            <div className="d-flex flex-column gap-4">
              <CRow className="g-3">
                <CCol xs={12} md={6}>
                  <div className="small text-body-secondary mb-1">Nama Layanan</div>
                  <div className="fw-semibold">{detailService.name}</div>
                </CCol>
                <CCol xs={12} md={6}>
                  <div className="small text-body-secondary mb-1">Jenis Layanan</div>
                  <div className="fw-semibold">{detailService.type}</div>
                </CCol>
                <CCol xs={12} md={4}>
                  <div className="small text-body-secondary mb-1">Satuan</div>
                  <div className="fw-semibold">{detailService.unit}</div>
                </CCol>
                <CCol xs={12} md={4}>
                  <div className="small text-body-secondary mb-1">Estimasi Pengerjaan</div>
                  <div className="fw-semibold">{detailService.duration}</div>
                </CCol>
                <CCol xs={12} md={4}>
                  <div className="small text-body-secondary mb-1">Status</div>
                  <CBadge color={detailService.isActive ? 'success' : 'secondary'}>{detailService.isActive ? 'Aktif' : 'Nonaktif'}</CBadge>
                </CCol>
              </CRow>
              <div className="border-top pt-3">
                <div className="fw-semibold mb-2">Harga per Outlet</div>
                {detailService.prices?.length ? (
                  <div className="d-flex flex-column gap-2">
                    {detailService.prices.map((price) => (
                      <div key={price.outlet} className="d-flex justify-content-between align-items-center border rounded px-3 py-2">
                        <span>{price.outlet}</span>
                        <span className="fw-semibold">{formatRupiah(price.price)}</span>
                      </div>
                    ))}
                  </div>
                ) : <div className="text-body-secondary small">Belum ada informasi harga outlet.</div>}
              </div>
            </div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setDetailService(null)}>Tutup</CButton>
          {detailService && <CButton color="primary" onClick={() => { const row = detailService; setDetailService(null); navigate(`/services/form/${row.serviceId}`, { state: { service: row } }) }}><CIcon icon={cilPencil} className="me-1" />Ubah</CButton>}
        </CModalFooter>
      </CModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Layanan"
        message={deleteTarget ? `Yakin ingin menghapus layanan "${deleteTarget.name}"?` : ''}
        confirmText="Hapus"
        cancelText="Batal"
        color="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </MasterPageLayout>
  )
}

export default ServiceList
