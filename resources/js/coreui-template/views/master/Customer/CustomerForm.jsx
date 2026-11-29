import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CCol, CForm, CFormInput, CFormSwitch, CRow, CSpinner } from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const initialValues = { name: '', phone: '', email: '', address: '', isActive: true }

const CustomerForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
  const [pointTransactions, setPointTransactions] = useState([])
  const [rewards, setRewards] = useState([])
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) { setLoading(false); return }
    const controller = new AbortController()
    apiClient.get(`/customers/${id}`, { signal: controller.signal })
      .then(({ data: payload }) => {
        const customer = payload.data || {}
        setValues({ ...initialValues, ...customer })
        setPointTransactions(payload.pointTransactions || [])
        setRewards(payload.rewards || [])
      })
      .catch(e => { if (e.code !== 'ERR_CANCELED') setError(e.response?.data?.message || 'Gagal memuat pelanggan.') })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [id])

  const change = key => event => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues(current => ({ ...current, [key]: value }))
  }

  const save = async event => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      await apiClient({ url: id ? `/customers/${id}` : '/customers', method: id ? 'put' : 'post', data: values })
      navigate('/customers', { state: { notice: id ? 'Pelanggan berhasil diperbarui.' : 'Pelanggan berhasil ditambahkan.' } })
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan pelanggan.')
    } finally { setSaving(false) }
  }

  return <MasterPageLayout title={id ? 'Ubah Pelanggan' : 'Tambah Pelanggan'} className="role-form-page" error={error} onClearError={() => setError('')}>
    <CCard className="role-panel role-form-card mb-4">
      <CCardHeader className="d-flex align-items-center py-3" style={{
            backgroundColor: '#EAF1F8',
            borderBottom: '1px solid #D4DFEC',
            color: '#192F4D',
          }}><strong className="fs-5">{id ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}</strong></CCardHeader>
      <CCardBody>
        {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" />Memuat data pelanggan...</div> : <CForm onSubmit={save}>
          {error && <CAlert color="danger">{error}</CAlert>}
          {id && <CRow className="g-3 mb-3">
            <CCol xs={12} md={6}><CFormInput label="Kode Pelanggan" value={values.customerCode || ''} disabled /></CCol>
            <CCol xs={12} md={6}><CFormInput label="Saldo Poin" value={`${Number(values.pointBalance || 0).toLocaleString('id-ID')} poin`} disabled /></CCol>
          </CRow>}
          <CRow className="g-3">
            <CCol xs={12} md={6}><CFormInput label={<span>Nama Pelanggan <span className="text-danger">*</span></span>} value={values.name} onChange={change('name')} maxLength={150} required disabled={saving} /></CCol>
            <CCol xs={12} md={6}><CFormInput label="Nomor WhatsApp" type="tel" value={values.phone || ''} onChange={change('phone')} maxLength={30} disabled={saving} /></CCol>
            <CCol xs={12} md={6}><CFormInput label="Email" type="email" value={values.email || ''} onChange={change('email')} maxLength={150} disabled={saving} /></CCol>
            <CCol xs={12}><label className="form-label" htmlFor="customer-address">Alamat</label><textarea id="customer-address" className="form-control" rows={3} value={values.address || ''} onChange={change('address')} maxLength={2000} disabled={saving} /></CCol>
          </CRow>
          <hr className="my-4" />
          <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3">
            <div><div className="fw-semibold mb-1">Status</div><div className="role-status-note">Pelanggan nonaktif tidak dapat dipilih untuk transaksi baru.</div></div>
            <CFormSwitch className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`} label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={change('isActive')} disabled={saving} />
          </div>
          {id && <div className="mt-4">
            <h6 className="mb-3">Riwayat Poin Terakhir</h6>
            {pointTransactions.length ? <div className="table-responsive"><table className="table table-sm align-middle"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Poin</th><th>Saldo</th><th>Keterangan</th></tr></thead><tbody>{pointTransactions.map(item => <tr key={item.customerPointTransactionId}><td>{item.createdAt ? new Date(item.createdAt).toLocaleString('id-ID') : '—'}</td><td>{item.type}</td><td>{Number(item.points).toLocaleString('id-ID')}</td><td>{Number(item.balanceAfter).toLocaleString('id-ID')}</td><td>{item.description || '—'}</td></tr>)}</tbody></table></div> : <div className="text-body-secondary small">Belum ada riwayat poin.</div>}
            <h6 className="mt-4 mb-3">Reward Pelanggan</h6>
            {rewards.length ? <div className="table-responsive"><table className="table table-sm align-middle"><thead><tr><th>Tanggal</th><th>Potongan</th><th>Poin</th><th>Status</th></tr></thead><tbody>{rewards.map(item => <tr key={item.customerRewardId}><td>{item.earnedAt ? new Date(item.earnedAt).toLocaleDateString('id-ID') : '—'}</td><td>Rp {Number(item.discountAmount).toLocaleString('id-ID')}</td><td>{Number(item.pointsCost).toLocaleString('id-ID')}</td><td>{item.status}</td></tr>)}</tbody></table></div> : <div className="text-body-secondary small">Belum ada reward.</div>}
          </div>}
          <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/customers')}>Batal</CButton>
            <CButton color="primary" size="sm" type="submit" disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan'}</CButton>
          </div>
        </CForm>}
      </CCardBody>
    </CCard>
  </MasterPageLayout>
}
export default CustomerForm