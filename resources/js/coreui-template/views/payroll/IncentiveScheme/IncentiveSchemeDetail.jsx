import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilPencil } from '@coreui/icons'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import { getDeduped } from '../../../../services/api'

const getPeriodStatus = period => {
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  if (period.startDate <= today && (!period.endDate || period.endDate >= today)) return 'active'
  if (period.startDate > today) return 'upcoming'
  return 'ended'
}

const sortPeriods = periods => [...periods].sort((a, b) => {
  const priority = { active: 0, upcoming: 1, ended: 2 }
  const aStatus = getPeriodStatus(a)
  const bStatus = getPeriodStatus(b)
  if (priority[aStatus] !== priority[bStatus]) return priority[aStatus] - priority[bStatus]
  if (aStatus === 'ended') return String(b.endDate || b.startDate).localeCompare(String(a.endDate || a.startDate))
  return String(a.startDate).localeCompare(String(b.startDate))
})

const formatDate = value => {
  if (!value) return 'Tidak dibatasi'
  const [year, month, day] = String(value).split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}
const formatRupiah = value => Math.trunc(Number(value || 0)).toLocaleString('id-ID')

const IncentiveSchemeDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await getDeduped(`/incentive-schemes/${id}`)
        if (active) setDetail(response.data?.data || null)
      } catch (e) {
        if (active) setError(e.response?.data?.message || 'Gagal memuat detail tarif insentif.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id])

  const headingActions = (
    <>
      <CButton color="secondary" size="sm" variant="outline" onClick={() => navigate('/incentive-schemes')}>
        <CIcon icon={cilArrowLeft} className="me-1" />Kembali
      </CButton>
      {detail && (
        <CButton color="primary" size="sm" onClick={() => navigate(`/incentive-schemes/form/${detail.incentiveSchemeId}`)}>
          <CIcon icon={cilPencil} className="me-1" />Ubah Insentif
        </CButton>
      )}
    </>
  )

  return (
    <MasterPageLayout title="Detail Tarif Insentif" className="role-form-page" headingActions={headingActions} error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: '#EAF1F8', borderBottom: '1px solid #D4DFEC', color: '#192F4D' }}>
          <strong className="fs-5">Detail Tarif Insentif</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? (
            <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" />Memuat detail tarif insentif...</div>
          ) : detail ? (
            <>
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Layanan</div>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label">Nama Layanan</label>
                    <div className="form-control bg-white fw-semibold text-body d-flex align-items-center justify-content-center text-center" style={{ borderColor: '#C7D5E5', fontSize: '0.9rem' }}>{detail.serviceName || '-'}</div>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Satuan</label>
                    <div className="form-control bg-white fw-semibold text-body d-flex align-items-center justify-content-center text-center" style={{ borderColor: '#C7D5E5', fontSize: '0.9rem' }}>{detail.unitName || '-'} {detail.unitSymbol ? `(${detail.unitSymbol})` : ''}</div>
                  </div>
                </div>
              </div>
              <div className="border-top pt-4">
                <div className="fw-semibold mb-3">Daftar Periode Tarif</div>
                {(detail.periods || []).length ? sortPeriods(detail.periods).map((period, index) => (
                  <div key={period.incentivePeriodId} className="border rounded p-3 mb-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <strong>Periode Tarif {index + 1}</strong>
                        {getPeriodStatus(period) === 'active' && <span className="badge bg-success">Aktif</span>}
                        {getPeriodStatus(period) === 'upcoming' && <span className="badge bg-info text-dark">Akan Datang</span>}
                        {getPeriodStatus(period) === 'ended' && <span className="badge bg-secondary">Berakhir</span>}
                      </div>
                      <span className="small text-body-secondary">{formatDate(period.startDate)} s.d. {formatDate(period.endDate)}</span>
                    </div>
                    {(period.rates || []).length ? (
                      <div className="border rounded p-3">
                        <div className="fw-semibold mb-3">Rincian Tarif per Tahapan Proses</div>
                        <div className="d-flex flex-column gap-2">
                          {period.rates.map((rate, rateIndex) => (
                            <div key={rate.incentivePeriodDetailId || rate.processStageId} className="border rounded p-2 d-flex align-items-center gap-2">
                              <span className="badge bg-primary">{rateIndex + 1}</span>
                              <div className="flex-grow-1 min-w-0">
                                <div className="fw-semibold">{rate.processStageName || '-'}</div>
                                <div className="small text-body-secondary">Nominal insentif per {detail.unitSymbol || 'satuan'}</div>
                              </div>
                              <div className="text-end fw-semibold text-primary text-nowrap">Rp {formatRupiah(rate.amount)}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : <CAlert color="info" className="mb-0">Belum ada rincian tarif pada periode ini.</CAlert>}
                  </div>
                )) : <CAlert color="info" className="mb-0">Belum ada periode tarif.</CAlert>}
              </div>
            </>
          ) : <div className="text-center text-body-secondary py-4">Data tarif insentif tidak ditemukan.</div>}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default IncentiveSchemeDetail
