import React, { useEffect, useState } from 'react'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CCol, CForm, CFormInput, CFormSwitch, CRow, CSpinner } from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const defaults = { earningAmount: 10000, pointsAwarded: 1, rewardThresholdPoints: 100, rewardDiscountAmount: 10000, isActive: false }

const PointRewardSettingsForm = () => {
  const [values, setValues] = useState(defaults)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    apiClient.get('/point-reward-settings', { signal: controller.signal })
      .then(({ data }) => { if (data.data) setValues({ ...defaults, ...data.data }) })
      .catch(e => { if (e.code !== 'ERR_CANCELED') setError(e.response?.data?.message || 'Gagal memuat pengaturan poin.') })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  const change = key => event => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues(current => ({ ...current, [key]: value }))
  }

  const save = async event => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try {
      const payload = { ...values, earningAmount: Number(values.earningAmount), pointsAwarded: Number(values.pointsAwarded), rewardThresholdPoints: Number(values.rewardThresholdPoints), rewardDiscountAmount: Number(values.rewardDiscountAmount) }
      const { data } = await apiClient.put('/point-reward-settings', payload)
      setValues({ ...defaults, ...data.data })
      setNotice('Pengaturan poin dan reward berhasil disimpan.')
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan pengaturan.')
    } finally { setSaving(false) }
  }

  return <MasterPageLayout title="Pengaturan Poin & Reward" className="role-form-page" error={error} notice={notice} onClearError={() => setError('')} onClearNotice={() => setNotice('')}>
    <CCard className="role-panel role-form-card mb-4">
      <CCardHeader className="d-flex align-items-center py-3" style={{
            backgroundColor: '#EAF1F8',
            borderBottom: '1px solid #D4DFEC',
            color: '#192F4D',
          }}><strong className="fs-5">Aturan Poin Pelanggan</strong></CCardHeader>
      <CCardBody>
        {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" />Memuat pengaturan...</div> : <CForm onSubmit={save}>
          <CAlert color="info" className="mb-4">Poin dihitung ketika transaksi dibuat. Transaksi yang menggunakan reward/poin untuk potongan tidak memperoleh poin baru. Jika saldo mencapai ambang reward, sistem menerbitkan maksimal satu reward untuk transaksi tersebut; sisa saldo tetap tersimpan.</CAlert>
          <CRow className="g-3">
            <CCol xs={12} md={6}><CFormInput label="Nilai transaksi untuk mendapatkan poin (Rp)" type="number" min="1" value={values.earningAmount} onChange={change('earningAmount')} required /></CCol>
            <CCol xs={12} md={6}><CFormInput label="Poin yang diperoleh" type="number" min="1" value={values.pointsAwarded} onChange={change('pointsAwarded')} required /></CCol>
            <CCol xs={12} md={6}><CFormInput label="Ambang poin untuk mendapatkan reward" type="number" min="1" value={values.rewardThresholdPoints} onChange={change('rewardThresholdPoints')} required /></CCol>
            <CCol xs={12} md={6}><CFormInput label="Nilai potongan reward (Rp)" type="number" min="1" value={values.rewardDiscountAmount} onChange={change('rewardDiscountAmount')} required /></CCol>
          </CRow>
          <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 mt-4">
            <div><div className="fw-semibold mb-1">Program Poin Aktif</div><div className="role-status-note">Jika dinonaktifkan, transaksi tidak menghasilkan poin atau reward baru.</div></div>
            <CFormSwitch className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`} label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={change('isActive')} />
          </div>
          <div className="d-flex justify-content-end mt-4 pt-3 border-top"><CButton color="primary" size="sm" type="submit" disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan Pengaturan'}</CButton></div>
        </CForm>}
      </CCardBody>
    </CCard>
  </MasterPageLayout>
}
export default PointRewardSettingsForm