import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput, CFormSelect, CRow } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilSearch, cilReload, cilBan } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import ConfirmModal from '../../../components/ConfirmModal'
import apiClient, { getDeduped } from '../../../../services/api'

const IncentiveSchemeList = () => {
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
  const [target, setTarget] = useState(null)
  const [deactivating, setDeactivating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '10' })
      if (search) params.set('search', search)
      if (status !== '') params.set('isActive', status)
      const { data } = await getDeduped(`/incentive-schemes?${params}`)
      setRows(data.data || [])
      setPagination({ current_page: data.current_page || 1, last_page: data.last_page || 1, total: data.total || 0 })
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Gagal memuat master insentif.')
    } finally {
      setLoading(false)
    }
  }, [page, search, status])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location, navigate])

  const applySearch = () => {
    const nextSearch = searchInput.trim()
    if (nextSearch === search && statusInput === status && page === 1) {
      load()
      return
    }
    setPage(1)
    setSearch(nextSearch)
    setStatus(statusInput)
  }

  const resetSearch = () => {
    setSearchInput('')
    setStatusInput('')
    setSearch('')
    setStatus('')
    setPage(1)
    if (!search && !status && page === 1) load()
  }

  const deactivate = async () => {
    if (!target) return
    setDeactivating(true)
    try {
      await apiClient.delete(`/incentive-schemes/${target.incentiveSchemeId}`)
      setTarget(null)
      setNotice('Skema insentif berhasil dinonaktifkan. Riwayat tarif tetap disimpan.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menonaktifkan master insentif.')
    } finally {
      setDeactivating(false)
    }
  }

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (pagination.current_page - 1) * 10 + index + 1 },
    { key: 'name', title: 'Nama Master Insentif', render: row => <span className="fw-semibold">{row.name}</span> },
    { key: 'details', title: 'Jumlah Tarif', width: 130, render: row => `${row.details_count || 0} tarif` },
    { key: 'status', title: 'Status', width: 120, render: row => <CBadge color={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Aktif' : 'Nonaktif'}</CBadge> },
    { key: 'actions', title: 'Aksi', width: 120, className: 'text-center', headerClassName: 'text-center', render: row => <div className="table-actions d-inline-flex gap-2">
      <CButton color="primary" variant="outline" size="sm" title="Ubah master insentif" aria-label={`Ubah ${row.name}`} onClick={() => navigate(`/incentive-schemes/form/${row.incentiveSchemeId}`)}><CIcon icon={cilPencil} /></CButton>
      <CButton color="danger" variant="outline" size="sm" title="Nonaktifkan master" aria-label={`Nonaktifkan ${row.name}`} disabled={!row.isActive} onClick={() => setTarget(row)}><CIcon icon={cilBan} /></CButton>
    </div> },
  ]

  return (
    <MasterPageLayout title="Master Insentif" className="role-list-page" notice={notice} error={error} onClearNotice={() => setNotice('')} onClearError={() => setError('')}>
      <div className="role-list-page">
        <CCard className="role-panel role-list-panel mb-4">
          <CCardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <strong className="fs-5">Daftar Master Insentif</strong>
            <CButton color="primary" size="sm" className="role-compact-button" onClick={() => navigate('/incentive-schemes/form')}><CIcon icon={cilPlus} className="me-1" />Tambah Master Insentif</CButton>
          </CCardHeader>
          <CCardBody>
            <CRow className="mb-3"><CCol xs={12}>
              <div className="d-flex flex-column gap-2 w-100">
                <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 w-100">
                  <CFormInput className="flex-grow-1 w-auto" placeholder="Cari nama master insentif" value={searchInput} onChange={e => setSearchInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), applySearch())} />
                  <CFormSelect style={{ maxWidth: 160 }} value={statusInput} onChange={e => setStatusInput(e.target.value)} options={[{ label: 'Semua Status', value: '' }, { label: 'Aktif', value: '1' }, { label: 'Nonaktif', value: '0' }]} />
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2 pb-3 border-bottom">
                  <CButton color="primary" size="sm" className="role-search-button role-compact-button" onClick={applySearch}><CIcon icon={cilSearch} className="me-1" />Cari</CButton>
                  <CButton color="secondary" variant="outline" size="sm" className="role-reset-button role-compact-button" onClick={resetSearch}><CIcon icon={cilReload} className="me-1" />Reset</CButton>
                </div>
              </div>
            </CCol></CRow>
            <GlobalTable columns={columns} rows={rows} rowKey="incentiveSchemeId" loading={loading} emptyMessage="Data master insentif belum tersedia." hover responsive className="role-table" />
            <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={10} onPageChange={setPage} loading={loading} />
          </CCardBody>
        </CCard>
      </div>
      <ConfirmModal visible={Boolean(target)} title="Konfirmasi Nonaktifkan Skema" message={target ? `Yakin ingin menonaktifkan master insentif "${target.name}"? Riwayat tarif tetap disimpan.` : ''} confirmText="Nonaktifkan" cancelText="Batal" color="danger" loading={deactivating} onConfirm={deactivate} onCancel={() => setTarget(null)} />
    </MasterPageLayout>
  )
}

export default IncentiveSchemeList
