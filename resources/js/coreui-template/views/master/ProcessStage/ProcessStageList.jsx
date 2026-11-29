import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CFormInput, CFormSelect, CRow } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilSearch, cilReload, cilTrash } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import ConfirmModal from '../../../components/ConfirmModal'
import apiClient, { getDeduped } from '../../../../services/api'

const ProcessStageList = () => {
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
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [target, setTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const pageSize = 10

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: String(pageSize) })
      if (search) params.set('search', search)
      if (status !== '') params.set('isActive', status)
      const { data } = await getDeduped(`/process-stages?${params}`)
      setRows(data.data || [])
      setPagination({ current_page: data.current_page || 1, last_page: data.last_page || 1, total: data.total || 0 })
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat tahapan proses.')
    } finally {
      setLoading(false)
    }
  }, [page, search, status])

  useEffect(() => { load() }, [load])

  const applySearch = () => {
    const nextSearch = searchInput.trim()
    const nextStatus = statusInput
    if (nextSearch === search && nextStatus === status && page === 1) {
      load()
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
      load()
      return
    }
    setSearch('')
    setStatus('')
    setPage(1)
  }

  const confirmDelete = async () => {
    if (!target || deleting) return
    setDeleting(true)
    try {
      await apiClient.delete(`/process-stages/${target.processStageId}`)
      setTarget(null)
      setNotice('Tahapan proses berhasil dihapus.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menghapus tahapan proses.')
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (pagination.current_page - 1) * 10 + index + 1 },
    { key: 'code', title: 'Kode', width: 130, render: (row) => <span className="fw-semibold">{row.code}</span> },
    { key: 'name', title: 'Nama Tahapan', render: (row) => <div><div className="fw-semibold">{row.name}</div>{row.description && <small className="text-body-secondary">{row.description}</small>}</div> },
    { key: 'status', title: 'Status', width: 100, render: (row) => <CBadge color={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Aktif' : 'Nonaktif'}</CBadge> },
    { key: 'actions', title: 'Aksi', width: 110, className: 'text-center', headerClassName: 'text-center', render: (row) => <div className="table-actions d-inline-flex gap-2"><CButton color="primary" variant="outline" size="sm" onClick={() => navigate(`/process-stages/form/${row.processStageId}`)} title="Ubah tahapan"><CIcon icon={cilPencil} /></CButton><CButton color="danger" variant="outline" size="sm" onClick={() => setTarget(row)} title="Hapus tahapan"><CIcon icon={cilTrash} /></CButton></div> },
  ]

  return (
    <MasterPageLayout title="Master Tahapan Proses" className="role-list-page" notice={notice} error={error} onClearNotice={() => setNotice('')} onClearError={() => setError('')}>
      <CCard className="role-panel role-list-panel mb-4">
        <CCardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div><strong className="fs-5">Daftar Tahapan Proses</strong><div className="small text-body-secondary mt-1">Kelola tahapan yang dapat digunakan kembali pada berbagai layanan.</div></div>
          <CButton color="primary" size="sm" className="role-compact-button" onClick={() => navigate('/process-stages/form')}><CIcon icon={cilPlus} className="me-1" />Tambah Tahapan</CButton>
        </CCardHeader>
        <CCardBody>
          <CRow className="mb-3"><CCol xs={12}><div className="d-flex flex-column gap-2">
            <div className="d-flex flex-column flex-md-row gap-2"><CFormInput className="flex-grow-1 w-auto" placeholder="Cari kode atau nama tahapan" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), applySearch())} /><CFormSelect style={{ maxWidth: 160 }} value={statusInput} onChange={(e) => setStatusInput(e.target.value)} options={[{ label: 'Semua Status', value: '' }, { label: 'Aktif', value: '1' }, { label: 'Nonaktif', value: '0' }]} /></div>
            <div className="d-flex flex-wrap align-items-center gap-2 pb-3 border-bottom"><CButton color="primary" size="sm" className="role-search-button role-compact-button" onClick={applySearch}><CIcon icon={cilSearch} className="me-1" />Cari</CButton><CButton color="secondary" variant="outline" size="sm" className="role-reset-button role-compact-button" onClick={resetSearch}><CIcon icon={cilReload} className="me-1" />Reset</CButton><CButton color="secondary" variant="outline" size="sm" onClick={load} disabled={loading}><CIcon icon={cilReload} className="me-1" />Muat Ulang</CButton></div>
          </div></CCol></CRow>
          <GlobalTable columns={columns} rows={rows} rowKey="processStageId" loading={loading} emptyMessage="Tahapan proses belum tersedia." hover responsive className="role-table" />
          <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={pageSize} onPageChange={setPage} loading={loading} />
        </CCardBody>
      </CCard>
      <ConfirmModal visible={Boolean(target)} title="Konfirmasi Hapus Tahapan" message={target ? `Yakin ingin menghapus tahapan "${target.name}"?` : ''} confirmText={deleting ? 'Menghapus...' : 'Hapus'} cancelText="Batal" color="danger" onConfirm={confirmDelete} onCancel={() => !deleting && setTarget(null)} />
    </MasterPageLayout>
  )
}

export default ProcessStageList
