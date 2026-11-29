import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert, CButton, CCard, CCardBody, CCardHeader, CCol,
  CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const today = () => new Date().toISOString().slice(0, 10)
const initialValues = () => ({ name: '', description: '', isActive: true, details: [], rateGroups: [] })

const IncentiveSchemeForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(() => initialValues())
  const [options, setOptions] = useState({ services: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const load = async () => {
      setLoading(true)
      try {
        const requests = [apiClient.get('/services/incentive-options', { signal: controller.signal })]
        if (id) requests.push(apiClient.get(`/incentive-schemes/${id}`, { signal: controller.signal }))
        const results = await Promise.all(requests)
        if (!active) return
        const optionData = results[0].data
        setOptions({ services: optionData.data || [] })
        if (id) {
          const scheme = results[1].data.data || {}
          setValues({
            name: scheme.name || '',
            description: scheme.description || '',
            isActive: scheme.isActive ?? true,
            details: (scheme.details || []).map(rate => ({
              incentiveSchemeDetailId: rate.incentiveSchemeDetailId,
              serviceId: rate.serviceId || '',
              serviceName: rate.serviceName || '',
              serviceTypeName: rate.serviceTypeName || '',
              unitName: rate.unitName || '',
              unitSymbol: rate.unitSymbol || rate.calculationUnit || '',
              processStageId: rate.processStageId,
              processStageName: rate.processStageName || '',
              amount: rate.amount ?? '',
              startDate: rate.startDate || today(),
              endDate: rate.endDate || '',
              isNew: false,
            })),
            rateGroups: [],
          })
        } else {
          setValues(initialValues())
        }
      } catch (e) {
        if (!active || e.code === 'ERR_CANCELED') return
        const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
        setError(validation || e.response?.data?.message || 'Gagal memuat data master insentif.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false; controller.abort() }
  }, [id])

  const change = (key, value) => setValues(current => ({ ...initialValues(), ...current, [key]: value }))
  const addRateGroup = () => setValues(current => ({
    ...current,
    rateGroups: [...(current.rateGroups || []), { groupId: `${Date.now()}-${Math.random()}`, serviceId: '', startDate: today(), endDate: '', rates: [] }],
  }))
  const changeGroupService = (groupId, serviceId) => {
    const service = options.services.find(item => item.serviceId === serviceId)
    setValues(current => ({
      ...current,
      rateGroups: (current.rateGroups || []).map(group => group.groupId === groupId ? {
        ...group,
        serviceId,
        rates: (service?.processStages || []).map(stage => ({
          serviceId,
          processStageId: stage.processStageId,
          processStageName: stage.name,
          amount: '',
          startDate: group.startDate || today(),
          endDate: group.endDate || '',
          isNew: true,
        })),
      } : group),
    }))
  }
  const changeGroupField = (groupId, key, value) => setValues(current => ({
    ...current,
    rateGroups: (current.rateGroups || []).map(group => group.groupId === groupId ? {
      ...group,
      [key]: value,
      rates: group.rates.map(rate => ({ ...rate, [key]: value })),
    } : group),
  }))
  const changeGroupRate = (groupId, processStageId, amount) => setValues(current => ({
    ...current,
    rateGroups: current.rateGroups.map(group => group.groupId === groupId ? {
      ...group,
      rates: group.rates.map(rate => rate.processStageId === processStageId ? { ...rate, amount } : rate),
    } : group),
  }))
  const removeRateGroup = groupId => setValues(current => ({ ...current, rateGroups: current.rateGroups.filter(group => group.groupId !== groupId) }))

  const save = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        isActive: Boolean(values.isActive),
        details: [
          ...(values.details || []).filter(rate => Boolean(rate.serviceId)),
          ...(values.rateGroups || []).flatMap(group => group.rates || []),
        ].map(({ isNew, incentiveSchemeDetailId, serviceName, serviceTypeName, processStageName, unitName, unitSymbol, ...rate }) => ({ ...rate, amount: Number(rate.amount), endDate: rate.endDate || null })),
      }
      await apiClient({ url: id ? `/incentive-schemes/${id}` : '/incentive-schemes', method: id ? 'put' : 'post', data: payload })
      navigate('/incentive-schemes', { state: { notice: id ? 'Skema insentif berhasil diperbarui.' : 'Skema insentif berhasil ditambahkan.' } })
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan master insentif.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Master Insentif' : 'Tambah Master Insentif'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
          <strong className="fs-5">{id ? 'Ubah Master Insentif' : 'Tambah Master Insentif'}</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {loading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" /><span>Memuat data master insentif...</span></div> : (
            <CForm onSubmit={save}>
              {error && <CAlert color="danger">{error}</CAlert>}
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Master</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <CFormInput label={<span>Nama Master Insentif <span className="text-danger">*</span></span>} placeholder="Contoh: Insentif Operator Reguler" value={values.name} onChange={e => change('name', e.target.value)} maxLength={120} required disabled={saving} />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <CFormInput label="Keterangan (Opsional)" placeholder="Keterangan master insentif" value={values.description} onChange={e => change('description', e.target.value)} maxLength={500} disabled={saving} />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy"><div className="fw-semibold mb-1">Status</div><div className="role-status-note">Skema nonaktif tidak tersedia untuk penetapan baru.</div></div>
                      <CFormSwitch className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`} label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={e => change('isActive', e.target.checked)} disabled={saving} />
                    </div>
                  </CCol>
                </CRow>
              </div>
              <hr className="my-4" />
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <div className="fw-semibold">Tarif Insentif per Layanan</div>
                  <div className="small text-body-secondary">
                    Setiap periode layanan memiliki tarif untuk masing-masing tahapan proses. Layanan yang sama boleh ditambahkan kembali dengan tanggal mulai berlaku yang berbeda. Satuan otomatis mengikuti satuan layanan.
                  </div>
                </div>
                <CButton color="primary" variant="outline" size="sm" type="button" onClick={addRateGroup} disabled={saving}>Tambah Periode Tarif</CButton>
              </div>

              {(values.details || []).length > 0 && (
                <div className="mb-4">
                  <div className="small fw-semibold text-body-secondary mb-1">Riwayat Tarif Tersimpan</div>
                  <div className="small text-body-secondary mb-2">
                    Tarif yang sudah tersimpan bersifat permanen. Untuk mengubah nominal, tambahkan periode tarif baru.
                    Tarif dipilih berdasarkan tanggal tahapan proses diselesaikan oleh operator.
                  </div>
                  {(values.details || []).map((rate, index) => {
                    const todayDate = today()
                    const status = rate.startDate > todayDate
                      ? { label: 'Akan Berlaku', color: 'info' }
                      : (!rate.endDate || rate.endDate >= todayDate)
                        ? { label: 'Sedang Berlaku', color: 'success' }
                        : { label: 'Berakhir', color: 'secondary' }

                    return (
                      <CCard key={rate.incentiveSchemeDetailId || `history-${index}`} className="border mb-2">
                        <CCardBody className="py-2">
                          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <div>
                              <div className="fw-semibold">{rate.serviceName || rate.serviceTypeName || 'Layanan lama belum dipetakan'} — {rate.processStageName || 'Tahapan tidak ditemukan'}</div>
                              <div className="small text-body-secondary">
                                {rate.startDate || '-'} s.d. {rate.endDate || 'Tidak dibatasi'} · Satuan {rate.unitSymbol || rate.calculationUnit || '-'}
                              </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <strong>Rp {Number(rate.amount || 0).toLocaleString('id-ID')}</strong>
                              <span className={`badge bg-${status.color}`}>{status.label}</span>
                            </div>
                          </div>
                        </CCardBody>
                      </CCard>
                    )
                  })}
                </div>
              )}

              {(values.rateGroups || []).map((group, groupIndex) => {
                const service = options.services.find(item => item.serviceId === group.serviceId)
                return (
                  <CCard key={group.groupId} className="border mb-3">
                    <CCardHeader className="d-flex justify-content-between align-items-center py-2">
                      <div>
                        <strong className="small">{service ? service.name : `Periode Tarif ${groupIndex + 1}`}</strong>
                        <div className="small text-body-secondary">Satu periode berlaku untuk seluruh tahapan layanan ini</div>
                      </div>
                      <CButton color="danger" variant="ghost" size="sm" type="button" onClick={() => removeRateGroup(group.groupId)} disabled={saving}>Hapus</CButton>
                    </CCardHeader>
                    <CCardBody>
                      <CRow className="g-3 mb-3">
                        <CCol xs={12} md={6}>
                          <CFormSelect
                            label={<span>Pilih Layanan <span className="text-danger">*</span></span>}
                            value={group.serviceId}
                            onChange={e => changeGroupService(group.groupId, e.target.value)}
                            options={[{ label: 'Pilih layanan', value: '' }, ...options.services.map(item => ({ label: item.name, value: item.serviceId }))]}
                            required
                            disabled={saving}
                          />
                        </CCol>
                        <CCol xs={12} md={3}>
                          <CFormInput type="date" label={<span>Tanggal Mulai Berlaku <span className="text-danger">*</span></span>} value={group.startDate} onChange={e => changeGroupField(group.groupId, 'startDate', e.target.value)} required disabled={saving || !group.serviceId} />
                        </CCol>
                        <CCol xs={12} md={3}>
                          <CFormInput type="date" label="Akhir Berlaku (Opsional)" value={group.endDate} min={group.startDate} onChange={e => changeGroupField(group.groupId, 'endDate', e.target.value)} disabled={saving || !group.serviceId} />
                        </CCol>
                      </CRow>

                      {!group.serviceId ? (
                        <div className="small text-body-secondary py-2">Pilih layanan untuk menampilkan daftar tahapan proses.</div>
                      ) : group.rates.length === 0 ? (
                        <CAlert color="warning" className="mb-0">Layanan ini belum memiliki tahapan proses aktif.</CAlert>
                      ) : (
                        <>
                          <div className="small fw-semibold mb-2">Rincian Insentif per Tahapan</div>
                          <div className="table-responsive">
                            <table className="table table-sm align-middle mb-0">
                              <thead>
                                <tr>
                                  <th>Tahapan Proses</th>
                                  <th style={{ width: '150px' }}>Satuan</th>
                                  <th style={{ width: '260px' }}>Nominal Insentif (Rp)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.rates.map(rate => (
                                  <tr key={rate.processStageId}>
                                    <td className="fw-medium">{rate.processStageName}</td>
                                    <td>{service?.unit?.symbol || '-'}</td>
                                    <td>
                                      <CFormInput type="number" min="0" step="0.01" size="sm" placeholder="Masukkan nominal" value={rate.amount} onChange={e => changeGroupRate(group.groupId, rate.processStageId, e.target.value)} required disabled={saving} />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                    </CCardBody>
                  </CCard>
                )
              })}
              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/incentive-schemes')}>Batal</CButton>
                <CButton color="primary" size="sm" type="submit" disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan'}</CButton>
              </div>
            </CForm>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default IncentiveSchemeForm
