import React, { useCallback, useEffect, useState } from 'react'
import {
  CBadge, CButton, CCard, CCardBody, CCardHeader, CCol, CForm,
  CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner, CTable,
  CTableBody, CTableDataCell, CTableHead, CTableHeaderCell, CTableRow,
} from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient from '../../../../services/api'

const emptyRate = () => ({ serviceTypeId: '', processStageId: '', calculationUnit: 'Kg', amount: '', startDate: new Date().toISOString().slice(0, 10), endDate: '' })
const emptyForm = () => ({ name: '', isActive: true, details: [emptyRate()] })

const IncentiveSchemePage = () => {
  const [rows, setRows] = useState([])
  const [options, setOptions] = useState({ serviceTypes: [], processStages: [] })
  const [form, setForm] = useState(emptyForm())
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, opts] = await Promise.all([
        apiClient.get('/incentive-schemes?per_page=100'),
        apiClient.get('/incentive-schemes/form-options'),
      ])
      setRows(list.data.data || [])
      setOptions({ serviceTypes: opts.data.serviceTypes || [], processStages: opts.data.processStages || [] })
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat Master Insentif.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const changeRate = (index, key, value) => setForm(current => ({
    ...current,
    details: current.details.map((rate, i) => i === index ? { ...rate, [key]: value } : rate),
  }))

  const edit = async (id) => {
    setError('')
    try {
      const { data } = await apiClient.get(`/incentive-schemes/${id}`)
      const scheme = data.data
      setEditingId(id)
      setForm({
        name: scheme.name,
        isActive: scheme.isActive,
        details: (scheme.details || []).map(rate => ({
          serviceTypeId: rate.serviceTypeId,
          processStageId: rate.processStageId,
          calculationUnit: rate.calculationUnit,
          amount: rate.amount,
          startDate: rate.startDate,
          endDate: rate.endDate || '',
        })),
      })
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat detail skema.')
    }
  }

  const reset = () => { setEditingId(null); setForm(emptyForm()); setError('') }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: form.name.trim(),
        isActive: Boolean(form.isActive),
        details: form.details.map(rate => ({ ...rate, amount: Number(rate.amount), endDate: rate.endDate || null })),
      }
      await apiClient({ method: editingId ? 'put' : 'post', url: editingId ? `/incentive-schemes/${editingId}` : '/incentive-schemes', data: payload })
      setNotice(editingId ? 'Skema insentif berhasil diperbarui.' : 'Skema insentif berhasil ditambahkan.')
      reset()
      await load()
    } catch (e) {
      const validation = e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : ''
      setError(validation || e.response?.data?.message || 'Gagal menyimpan skema insentif.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (row) => {
    if (!window.confirm(`Nonaktifkan skema "${row.name}"? Riwayat tarif tetap disimpan.`)) return
    try {
      await apiClient.delete(`/incentive-schemes/${row.incentiveSchemeId}`)
      setNotice('Skema insentif berhasil dinonaktifkan.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menonaktifkan skema insentif.')
    }
  }

  return (
    <MasterPageLayout title="Master Insentif" className="role-list-page" notice={notice} error={error} onClearNotice={() => setNotice('')} onClearError={() => setError('')}>
      <CCard className="role-panel mb-4">
        <CCardHeader><strong className="fs-5">{editingId ? 'Ubah Skema Insentif' : 'Tambah Skema Insentif'}</strong></CCardHeader>
        <CCardBody>
          <CForm onSubmit={save}>
            <CRow className="g-3 mb-3">
              <CCol xs={12} md={6}>
                <CFormInput label="Nama Skema *" value={form.name} onChange={e => setForm(v => ({ ...v, name: e.target.value }))} maxLength={120} required disabled={saving} placeholder="Contoh: Operator Reguler" />
              </CCol>
              <CCol xs={12} md={6}>
                <div className="rounded border p-3 h-100 d-flex justify-content-between align-items-center">
                  <div><div className="fw-semibold">Status Skema</div><small className="text-body-secondary">Skema nonaktif tidak tersedia untuk penetapan baru.</small></div>
                  <CFormSwitch checked={form.isActive} onChange={e => setForm(v => ({ ...v, isActive: e.target.checked }))} label={form.isActive ? 'Aktif' : 'Nonaktif'} disabled={saving} />
                </div>
              </CCol>
            </CRow>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div><strong>Tarif Insentif</strong><div className="small text-body-secondary">Atur tarif berdasarkan jenis layanan dan tahapan proses. Kiloan menggunakan Kg, satuan menggunakan Piece.</div></div>
              <CButton size="sm" color="primary" variant="outline" type="button" onClick={() => setForm(v => ({ ...v, details: [...v.details, emptyRate()] }))}>Tambah Tarif</CButton>
            </div>
            {form.details.map((rate, index) => (
              <CCard key={index} className="mb-3 border">
                <CCardBody>
                  <CRow className="g-3 align-items-end">
                    <CCol xs={12} md={3}>
                      <CFormSelect label="Jenis Layanan *" value={rate.serviceTypeId} onChange={e => changeRate(index, 'serviceTypeId', e.target.value)} options={[{ label: 'Pilih jenis layanan', value: '' }, ...options.serviceTypes.map(x => ({ label: x.name, value: x.serviceTypeId }))]} required />
                    </CCol>
                    <CCol xs={12} md={3}>
                      <CFormSelect label="Tahapan Proses *" value={rate.processStageId} onChange={e => changeRate(index, 'processStageId', e.target.value)} options={[{ label: 'Pilih tahapan', value: '' }, ...options.processStages.map(x => ({ label: x.name, value: x.processStageId }))]} required />
                    </CCol>
                    <CCol xs={6} md={2}>
                      <CFormSelect label="Satuan Hitung *" value={rate.calculationUnit} onChange={e => changeRate(index, 'calculationUnit', e.target.value)} options={[{ label: 'Kg', value: 'Kg' }, { label: 'Piece', value: 'Piece' }]} />
                    </CCol>
                    <CCol xs={6} md={2}>
                      <CFormInput type="number" min="0" step="0.01" label="Tarif (Rp) *" value={rate.amount} onChange={e => changeRate(index, 'amount', e.target.value)} required />
                    </CCol>
                    <CCol xs={12} md={2} className="d-flex justify-content-end">
                      <CButton color="danger" variant="outline" size="sm" disabled={form.details.length === 1} onClick={() => setForm(v => ({ ...v, details: v.details.filter((_, i) => i !== index) }))}>Hapus Baris</CButton>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <CFormInput type="date" label="Mulai Berlaku *" value={rate.startDate} onChange={e => changeRate(index, 'startDate', e.target.value)} required />
                    </CCol>
                    <CCol xs={12} md={6}>
                      <CFormInput type="date" label="Akhir Berlaku (opsional)" value={rate.endDate} min={rate.startDate} onChange={e => changeRate(index, 'endDate', e.target.value)} />
                    </CCol>
                  </CRow>
                </CCardBody>
              </CCard>
            ))}
            <div className="d-flex justify-content-end gap-2 pt-3 border-top">
              {editingId && <CButton color="secondary" variant="outline" size="sm" type="button" onClick={reset} disabled={saving}>Batal Ubah</CButton>}
              <CButton color="primary" size="sm" type="submit" disabled={saving}>{saving ? <><CSpinner size="sm" className="me-2" />Menyimpan...</> : 'Simpan Skema'}</CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>
      <CCard className="role-panel mb-4">
        <CCardHeader><strong className="fs-5">Daftar Skema Insentif</strong></CCardHeader>
        <CCardBody>
          {loading ? <div className="py-3"><CSpinner size="sm" className="me-2" />Memuat data...</div> : (
            <CTable hover responsive align="middle">
              <CTableHead><CTableRow><CTableHeaderCell>Nama Skema</CTableHeaderCell><CTableHeaderCell>Jumlah Tarif</CTableHeaderCell><CTableHeaderCell>Status</CTableHeaderCell><CTableHeaderCell className="text-center">Aksi</CTableHeaderCell></CTableRow></CTableHead>
              <CTableBody>
                {rows.length ? rows.map(row => <CTableRow key={row.incentiveSchemeId}>
                  <CTableDataCell className="fw-semibold">{row.name}</CTableDataCell>
                  <CTableDataCell>{row.details_count} tarif</CTableDataCell>
                  <CTableDataCell><CBadge color={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Aktif' : 'Nonaktif'}</CBadge></CTableDataCell>
                  <CTableDataCell className="text-center"><div className="d-inline-flex gap-2"><CButton size="sm" color="primary" variant="outline" onClick={() => edit(row.incentiveSchemeId)}>Ubah</CButton><CButton size="sm" color="danger" variant="outline" onClick={() => remove(row)}>Nonaktifkan</CButton></div></CTableDataCell>
                </CTableRow>) : <CTableRow><CTableDataCell colSpan={4} className="text-center text-body-secondary py-4">Belum ada skema insentif.</CTableDataCell></CTableRow>}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default IncentiveSchemePage
