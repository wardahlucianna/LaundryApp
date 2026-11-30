import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput, CFormSelect, CRow } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilSearch, cilReload, cilTrash } from '@coreui/icons'
import { eye } from '../../../assets/icons/eye'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import ConfirmModal from '../../../components/ConfirmModal'
import apiClient, { getCached } from '../../../../services/api'

const IncentiveSchemeList = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusInput, setStatusInput] = useState('')
  const [status, setStatus] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '10' })
      if (search) params.set('search', search)
      if (status) params.set('status', status)
      const { data } = await getCached(`/incentive-schemes?${params}`)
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

  const applyFilters = () => { setPage(1); setSearch(searchInput.trim()); setStatus(statusInput) }
  const resetFilters = () => { setSearchInput(''); setSearch(''); setStatusInput(''); setStatus(''); setPage(1) }

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await apiClient.delete(`/incentive-schemes/${deleteTarget.incentiveSchemeId}`)
      setNotice(`Tarif insentif untuk layanan "${deleteTarget.service_name}" berhasil dihapus.`)
      setDeleteTarget(null)
      if (page > 1 && rows.length === 1) setPage(current => current - 1)
      else await load()
    } catch (e) {
      setError(e.response?.data?.message || Object.values(e.response?.data?.errors || {}).flat().join(' ') || 'Gagal menghapus tarif insentif.')
    } finally { setDeleting(false) }
  }

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (pagination.current_page - 1) * 10 + index + 1 },
    { key: 'service', title: 'Layanan', render: row => <span className="fw-semibold">{row.service_name || '-'}</span> },
    { key: 'periods', title: 'Periode Tarif', width: 140, render: row => `${row.period_count || 0} periode` },
    { key: 'details', title: 'Jumlah Tarif Tahapan', width: 180, render: row => `${row.details_count || 0} tarif` },
    { key: 'actions', title: 'Aksi', width: 190, className: 'text-center', headerClassName: 'text-center', render: row => <div className="table-actions d-inline-flex gap-2"><CButton color="info" variant="outline" size="sm" title="Lihat detail tarif" aria-label="Lihat detail tarif" onClick={() => navigate(`/incentive-schemes/detail/${row.incentiveSchemeId}`)}><CIcon icon={eye} /></CButton><CButton color="primary" variant="outline" size="sm" title="Ubah tarif layanan" aria-label="Ubah tarif layanan" onClick={() => navigate('/incentive-schemes/form/' + row.incentiveSchemeId)}><CIcon icon={cilPencil} /></CButton><CButton color="danger" variant="outline" size="sm" title="Hapus tarif layanan" aria-label="Hapus tarif layanan" onClick={() => setDeleteTarget(row)}><CIcon icon={cilTrash} /></CButton></div> },
  ]

  return (
    <MasterPageLayout title="Master Insentif" className="role-list-page" notice={notice} error={error} onClearNotice={() => setNotice('')} onClearError={() => setError('')}>
      <div className="role-list-page">
        <CCard className="role-panel role-list-panel mb-4">
          <CCardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <strong className="fs-5">Daftar Tarif Insentif</strong>
            <CButton color="primary" size="sm" className="role-compact-button" onClick={() => navigate('/incentive-schemes/form')}><CIcon icon={cilPlus} className="me-1" />Tambah Insentif</CButton>
          </CCardHeader>
          <CCardBody>
            <CRow className="mb-3">
              <CCol xs={12}>
                <div className="d-flex flex-column gap-2 w-100">
                  <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 w-100">
                    <CFormInput className="flex-grow-1 w-auto" placeholder="Cari nama layanan" value={searchInput} onChange={e => setSearchInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), applyFilters())} />
                    <CFormSelect style={{ maxWidth: 160 }} value={statusInput} onChange={e => setStatusInput(e.target.value)} options={[{ label: 'Semua Status', value: '' }, { label: 'Aktif', value: 'active' }, { label: 'Tidak Aktif', value: 'inactive' }]} />
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-2 pb-3 border-bottom">
                    <CButton color="primary" size="sm" className="role-search-button role-compact-button" onClick={applyFilters}><CIcon icon={cilSearch} className="me-1" />Cari</CButton>
                    <CButton color="secondary" variant="outline" size="sm" className="role-reset-button role-compact-button" onClick={resetFilters}><CIcon icon={cilReload} className="me-1" />Reset</CButton>
                  </div>
                </div>
              </CCol>
            </CRow>
            <GlobalTable columns={columns} rows={rows} rowKey="incentiveSchemeId" loading={loading} emptyMessage="Tarif insentif belum tersedia." hover responsive className="role-table" />
            <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={10} onPageChange={setPage} loading={loading} />
          </CCardBody>
        </CCard>
      </div>
      <ConfirmModal visible={Boolean(deleteTarget)} title="Konfirmasi Hapus Tarif Insentif" message={deleteTarget ? `Yakin ingin menghapus seluruh pengaturan tarif insentif untuk layanan \"${deleteTarget.service_name}\" beserta semua periodenya?` : ''} confirmText={deleting ? 'Menghapus...' : 'Ya, Hapus'} cancelText="Tidak" color="danger" loading={deleting} onConfirm={confirmDelete} onCancel={() => !deleting && setDeleteTarget(null)} />
    </MasterPageLayout>
  )
}

export default IncentiveSchemeList
