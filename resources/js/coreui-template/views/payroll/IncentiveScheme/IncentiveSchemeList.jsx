import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CButton, CCard, CCardBody, CCardHeader, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus } from '@coreui/icons'
import { eye } from '../../../assets/icons/eye'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import GlobalTable from '../../../components/data/GlobalTable'
import GlobalPagination from '../../../components/data/GlobalPagination'
import { getCached } from '../../../../services/api'

const IncentiveSchemeList = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const showDetail = async row => {
    setDetail({ serviceName: row.service_name, periods: [] })
    setDetailError('')
    setDetailLoading(true)
    try {
      const { data } = await getCached('/incentive-schemes/' + row.incentiveSchemeId)
      setDetail(data.data || null)
    } catch (e) {
      setDetailError(e.response?.data?.message || 'Gagal memuat detail tarif insentif.')
    } finally {
      setDetailLoading(false)
    }
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '10' })
      const { data } = await getCached(`/incentive-schemes?${params}`)
      setRows(data.data || [])
      setPagination({ current_page: data.current_page || 1, last_page: data.last_page || 1, total: data.total || 0 })
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Gagal memuat master insentif.')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location, navigate])

  const columns = [
    { key: 'number', title: 'No.', width: 60, render: (_row, index) => (pagination.current_page - 1) * 10 + index + 1 },
    { key: 'service', title: 'Layanan', render: row => <span className="fw-semibold">{row.service_name || '-'}</span> },
    { key: 'periods', title: 'Periode Tarif', width: 140, render: row => `${row.period_count || 0} periode` },
    { key: 'details', title: 'Jumlah Tarif Tahapan', width: 180, render: row => `${row.details_count || 0} tarif` },
    { key: 'actions', title: 'Aksi', width: 150, className: 'text-center', headerClassName: 'text-center', render: row => <div className="table-actions d-inline-flex gap-2"><CButton color="info" variant="outline" size="sm" title="Lihat detail tarif" aria-label="Lihat detail tarif" onClick={() => showDetail(row)}><CIcon icon={eye} /></CButton><CButton color="primary" variant="outline" size="sm" title="Ubah tarif layanan" aria-label="Ubah tarif layanan" onClick={() => navigate('/incentive-schemes/form/' + row.incentiveSchemeId)}><CIcon icon={cilPencil} /></CButton></div> },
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
            <GlobalTable columns={columns} rows={rows} rowKey="incentiveSchemeId" loading={loading} emptyMessage="Tarif insentif belum tersedia." hover responsive className="role-table" />
            <GlobalPagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} perPage={10} onPageChange={setPage} loading={loading} />
          </CCardBody>
        </CCard>
      </div>
      <CModal visible={Boolean(detail)} onClose={() => setDetail(null)} size="lg" alignment="center">
        <CModalHeader><CModalTitle>Detail Tarif Insentif</CModalTitle></CModalHeader>
        <CModalBody>
          {detailLoading ? <div className="d-flex align-items-center gap-2 py-4"><CSpinner size="sm" />Memuat detail tarif...</div> : detailError ? <div className="text-danger">{detailError}</div> : detail && (
            <>
              <div className="mb-3"><div className="small text-body-secondary">Layanan</div><div className="fw-semibold">{detail.serviceName || detail.service_name || '-'}</div><div className="small text-body-secondary">Satuan: {detail.unitName || '-'} ({detail.unitSymbol || '-'})</div></div>
              {(detail.periods || []).length ? detail.periods.map((period, index) => (
                <div key={period.incentivePeriodId} className="border rounded p-3 mb-3">
                  <div className="d-flex flex-wrap justify-content-between gap-2 mb-2"><strong>Periode {index + 1}</strong><span className="small text-body-secondary">{period.startDate || '-'} s.d. {period.endDate || 'Tidak dibatasi'}</span></div>
                  <div className="table-responsive"><table className="table table-sm align-middle mb-0"><thead><tr><th>Tahapan Proses</th><th className="text-end">Nominal Insentif</th><th>Satuan</th></tr></thead><tbody>
                    {(period.rates || []).map(rate => <tr key={rate.incentivePeriodDetailId || rate.processStageId}><td>{rate.processStageName || '-'}</td><td className="text-end">Rp {Math.trunc(Number(rate.amount || 0)).toLocaleString('id-ID')}</td><td>{detail.unitSymbol || '-'}</td></tr>)}
                  </tbody></table></div>
                </div>
              )) : <div className="text-body-secondary">Belum ada periode tarif.</div>}
            </>
          )}
        </CModalBody>
        <CModalFooter><CButton color="secondary" variant="outline" onClick={() => setDetail(null)}>Tutup</CButton>{detail && <CButton color="primary" onClick={() => navigate('/incentive-schemes/form/' + detail.incentiveSchemeId)}>Ubah Tarif</CButton>}</CModalFooter>
      </CModal>
    </MasterPageLayout>
  )
}

export default IncentiveSchemeList
