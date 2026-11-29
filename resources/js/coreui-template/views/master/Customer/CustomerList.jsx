import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput, CFormSelect, CRow } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilSearch, cilReload } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import apiClient, { getDeduped } from '../../../../services/api'

const CustomerList = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [rows, setRows] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusInput, setStatusInput] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '10' })
      if (search) params.set('search', search)
      if (status !== '') params.set('isActive', status)
      const { data } = await getDeduped(`/customers?${params}`)
      setRows(data.data || [])
      setPagination({ current_page: data.current_page || 1, last_page: data.last_page || 1, total: data.total || 0 })
    } catch (e) { setError(e.response?.data?.message || 'Gagal memuat pelanggan.') }
    finally { setLoading(false) }
  }, [page, search, status])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location, navigate])

  const applySearch = () => { setPage(1); setSearch(searchInput.trim()); setStatus(statusInput) }
  const resetSearch = () => { setSearchInput(''); setStatusInput(''); setSearch(''); setStatus(''); setPage(1) }

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (pagination.current_page - 1) * 10 + index + 1 },
    { key: 'customerCode', title: 'Kode Pelanggan', render: row => <span className="fw-semibold">{row.customerCode}</span> },
    { key: 'name', title: 'Nama Pelanggan', render: row => <div><div className="fw-semibold">{row.name}</div><small className="text-body-secondary">{row.email || '—'}</small></div> },
    { key: 'phone', title: 'No. WhatsApp', render: row => row.phone || '—' },
    { key: 'pointBalance', title: 'Saldo Poin', render: row => <span className="fw-semibold">{Number(row.pointBalance || 0).toLocaleString('id-ID')} poin</span> },
    { key: 'status', title: 'Status', render: row => <CBadge color={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Aktif' : 'Nonaktif'}</CBadge> },
    { key: 'actions', title: 'Aksi', width: 100, className: 'text-center', headerClassName: 'text-center', render: row => <CButton color="primary" variant="outline" size="sm" title="Ubah pelanggan" onClick={() => navigate(`/customers/form/${row.customerId}`)}><CIcon icon={cilPencil} /></CButton> },
  ]

  return <MasterPageLayout title="Manajemen Pelanggan" className="role-list-page" notice={notice} error={error} onClearNotice={() => setNotice('')} onClearError={() => setError('')}>
    <CCard className="role-panel role-list-panel mb-4">
      <CCardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <strong className="fs-5">Daftar Pelanggan</strong>
        <CButton color="primary" size="sm" className="role-compact-button" onClick={() => navigate('/customers/form')}><CIcon icon={cilPlus} className="me-1" />Tambah Pelanggan</CButton>
      </CCardHeader>
      <CCardBody>
        <CRow className="mb-3"><CCol xs={12}>
          <div className="d-flex flex-column gap-2 w-100">
            <div className="d-flex flex-column flex-md-row gap-2 w-100">
              <CFormInput className="flex-grow-1 w-auto" placeholder="Cari kode, nama, atau nomor WhatsApp" value={searchInput} onChange={e => setSearchInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), applySearch())} />
              <CFormSelect style={{ width: 160, maxWidth: 160 }} value={statusInput} onChange={e => setStatusInput(e.target.value)} options={[{ label: 'Semua Status', value: '' }, { label: 'Aktif', value: '1' }, { label: 'Nonaktif', value: '0' }]} />
            </div>
            <div className="d-flex gap-2 pb-3 border-bottom">
              <CButton color="primary" size="sm" className="role-search-button role-compact-button" onClick={applySearch}><CIcon icon={cilSearch} className="me-1" />Cari</CButton>
              <CButton color="secondary" variant="outline" size="sm" className="role-reset-button role-compact-button" onClick={resetSearch}><CIcon icon={cilReload} className="me-1" />Reset</CButton>
            </div>
          </div>
        </CCol></CRow>
        <GlobalTable columns={columns} rows={rows} rowKey="customerId" loading={loading} emptyMessage="Data pelanggan belum tersedia." hover responsive className="role-table" />
        <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={10} onPageChange={setPage} loading={loading} />
      </CCardBody>
    </CCard>
  </MasterPageLayout>
}
export default CustomerList