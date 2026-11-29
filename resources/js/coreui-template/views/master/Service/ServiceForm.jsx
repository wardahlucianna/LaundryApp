import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CCol, CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner } from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient, { getDeduped } from '../../../../services/api'

const initialValues = { name: '', serviceTypeId: '', unitId: '', duration: '1', durationUnit: 'Hari', prices: {}, processStageIds: [], isActive: true }
const formatRupiah = (value) => value === '' || value === undefined ? '' : new Intl.NumberFormat('id-ID').format(Number(value))

const ServiceForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState(initialValues)
  const [serviceTypes, setServiceTypes] = useState([])
  const [outlets, setOutlets] = useState([])
  const [units, setUnits] = useState([])
  const [processStages, setProcessStages] = useState([])
  const [masterLoading, setMasterLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      setMasterLoading(true)
      try {
        const [typeResponse, outletResponse, unitResponse, stageResponse, serviceResponse] = await Promise.all([
          getDeduped('/service-types?isActive=1&per_page=100'),
          getDeduped('/outlets?per_page=100'),
          getDeduped('/units?isActive=1&per_page=100'),
          getDeduped('/process-stages?per_page=100'),
          id ? apiClient.get(`/services/${id}`) : Promise.resolve(null),
        ])
        if (!active) return
        const types = typeResponse.data?.data || []
        const outletRows = outletResponse.data?.data || []
        const unitRows = unitResponse.data?.data || []
        const stageRows = stageResponse.data?.data || []
        const service = serviceResponse?.data?.data || null
        setServiceTypes(types)
        setOutlets(outletRows)
        setUnits(unitRows)
        setProcessStages(stageRows)

        const priceMap = {}
        ;(service?.prices || []).forEach((price) => { priceMap[price.outletId] = String(price.price) })
        const selectedType = service?.serviceTypeId || types.find((type) => type.name === location.state?.serviceType)?.serviceTypeId || ''
        setValues({
          name: service?.name || '',
          serviceTypeId: selectedType,
          unitId: service?.unitId || '',
          duration: String(service?.duration || 1),
          durationUnit: service?.durationUnit || 'Hari',
          prices: Object.fromEntries(outletRows.map((outlet) => [outlet.outletId, priceMap[outlet.outletId] || ''])),
          processStageIds: (service?.processStages || []).map((stage) => stage.processStageId),
          isActive: service ? Boolean(service.isActive) : true,
        })
        setError('')
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || 'Gagal memuat data master atau detail layanan.')
      } finally {
        if (active) setMasterLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id, location.state?.serviceType])

  const change = (key) => (event) => setValues((current) => ({
    ...current,
    [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  }))

  const changePrice = (outletId, value) => setValues((current) => ({
    ...current,
    prices: { ...current.prices, [outletId]: value.replace(/[^0-9]/g, '') },
  }))

  const toggleProcessStage = (stageId) => setValues((current) => ({
    ...current,
    processStageIds: current.processStageIds.includes(stageId)
      ? current.processStageIds.filter((id) => id !== stageId)
      : [...current.processStageIds, stageId],
  }))

  const moveProcessStage = (index, direction) => setValues((current) => {
    const next = [...current.processStageIds]
    const target = index + direction
    if (target < 0 || target >= next.length) return current
    ;[next[index], next[target]] = [next[target], next[index]]
    return { ...current, processStageIds: next }
  })

  const save = async (event) => {
    event.preventDefault()
    if (!values.serviceTypeId) { setError('Silakan pilih jenis layanan terlebih dahulu.'); return }
    if (!values.unitId) { setError('Silakan pilih satuan layanan.'); return }
    const activeOutlets = outlets.filter((outlet) => outlet.isActive)
    if (!activeOutlets.length) { setError('Belum ada outlet aktif pada Master Outlet.'); return }
    if (activeOutlets.some((outlet) => !values.prices[outlet.outletId] || Number(values.prices[outlet.outletId]) <= 0)) {
      setError('Harga untuk setiap outlet aktif wajib diisi.')
      return
    }

    const payload = {
      name: values.name.trim(),
      serviceTypeId: values.serviceTypeId,
      unitId: values.unitId,
      duration: Number(values.duration),
      durationUnit: values.durationUnit,
      isActive: Boolean(values.isActive),
      prices: activeOutlets.map((outlet) => ({ outletId: outlet.outletId, price: Number(values.prices[outlet.outletId]) })),
      processStageIds: values.processStageIds,
    }

    setSaving(true)
    setError('')
    try {
      if (id) await apiClient.put(`/services/${id}`, payload)
      else await apiClient.post('/services', payload)
      navigate('/services', { state: { notice: `Layanan berhasil ${id ? 'diperbarui' : 'ditambahkan'}.`, activeType: serviceTypes.find((type) => type.serviceTypeId === values.serviceTypeId)?.name || 'Semua' } })
    } catch (saveError) {
      const validationErrors = saveError.response?.data?.errors
      const firstValidationError = validationErrors ? Object.values(validationErrors).flat()[0] : null
      setError(firstValidationError || saveError.response?.data?.message || 'Gagal menyimpan layanan.')
    } finally {
      setSaving(false)
    }
  }

  const visibleOutlets = outlets.filter((outlet) => outlet.isActive || values.prices[outlet.outletId])

  return (
    <MasterPageLayout title={id ? 'Ubah Layanan' : 'Tambah Layanan'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}><strong className="fs-5">{id ? 'Ubah Layanan' : 'Tambah Layanan'}</strong></CCardHeader>
        <CCardBody className="p-4">
          {masterLoading ? <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" />Memuat data master dan layanan...</div> : (
            <CForm onSubmit={save}>
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Layanan</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <CFormSelect label={<span>Jenis Layanan <span className="text-danger">*</span></span>} value={values.serviceTypeId} onChange={change('serviceTypeId')} options={[{ label: 'Pilih jenis layanan', value: '' }, ...serviceTypes.map((type) => ({ label: `${type.icon || '🧺'} ${type.name}`, value: type.serviceTypeId }))]} required />
                    {!serviceTypes.length && <div className="form-text text-warning">Belum ada jenis layanan aktif pada Master Jenis Layanan.</div>}
                  </CCol>
                  <CCol xs={12} md={6}><CFormInput label={<span>Nama Layanan <span className="text-danger">*</span></span>} placeholder="Masukkan nama layanan" value={values.name} onChange={change('name')} maxLength={120} required /></CCol>
                  <CCol xs={12} md={6}>
                    <CFormSelect label={<span>Satuan <span className="text-danger">*</span></span>} value={values.unitId} onChange={change('unitId')} options={[{ label: 'Pilih satuan', value: '' }, ...units.map((unit) => ({ label: `${unit.name} (${unit.symbol})`, value: unit.unitId }))]} required />
                    {!units.length && <div className="form-text text-warning">Belum ada satuan aktif pada Master Satuan.</div>}
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Estimasi Pengerjaan <span className="text-danger">*</span></label>
                    <div className="d-flex gap-2"><CFormInput type="number" min="1" max="3650" placeholder="Contoh: 2" value={values.duration} onChange={change('duration')} required /><CFormSelect value={values.durationUnit} onChange={change('durationUnit')} style={{ maxWidth: 150 }} options={[{ label: 'Jam', value: 'Jam' }, { label: 'Hari', value: 'Hari' }]} /></div>
                  </CCol>
                </CRow>
              </div>
              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div><div className="fw-semibold">Tahapan Proses</div><div className="small text-body-secondary">Pilih tahapan yang digunakan layanan ini, lalu atur urutannya. Tahapan dikelola melalui Master Tahapan Proses.</div></div>
                  <CButton color="secondary" size="sm" variant="outline" type="button" onClick={() => navigate('/process-stages')}>Kelola Tahapan</CButton>
                </div>
                {processStages.length ? (
                  <div className="d-flex flex-column gap-2">
                    {processStages.map((stage) => {
                      const selectedIndex = values.processStageIds.indexOf(stage.processStageId)
                      const selected = selectedIndex >= 0
                      return (
                        <div key={stage.processStageId} className="border rounded p-3 d-flex align-items-center gap-3">
                          <input className="form-check-input mt-0" type="checkbox" checked={selected} disabled={!stage.isActive && !selected} onChange={() => toggleProcessStage(stage.processStageId)} id={`stage-${stage.processStageId}`} />
                          <label htmlFor={`stage-${stage.processStageId}`} className="flex-grow-1 mb-0">
                            <span className="fw-semibold">{stage.name}</span>{!stage.isActive && <span className="badge bg-secondary ms-2">Nonaktif</span>}
                            {stage.description && <span className="d-block small text-body-secondary">{stage.description}</span>}
                          </label>
                          {selected && <div className="d-flex align-items-center gap-1">
                            <span className="badge bg-primary me-1">{selectedIndex + 1}</span>
                            <CButton size="sm" color="secondary" variant="outline" type="button" disabled={selectedIndex === 0} onClick={() => moveProcessStage(selectedIndex, -1)} aria-label={`Naikkan ${stage.name}`}>↑</CButton>
                            <CButton size="sm" color="secondary" variant="outline" type="button" disabled={selectedIndex === values.processStageIds.length - 1} onClick={() => moveProcessStage(selectedIndex, 1)} aria-label={`Turunkan ${stage.name}`}>↓</CButton>
                          </div>}
                        </div>
                      )
                    })}
                  </div>
                ) : <CAlert color="warning" className="mb-0">Belum ada tahapan proses aktif. Tambahkan melalui Master Tahapan Proses.</CAlert>}
                <div className="small text-body-secondary mt-2">{values.processStageIds.length} tahapan dipilih. Urutan ini akan digunakan sebagai alur proses layanan.</div>
              </div>
              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"><div><div className="fw-semibold">Harga per Outlet</div><div className="small text-body-secondary">Outlet diambil dari Master Outlet. Harga outlet aktif wajib diisi.</div></div><span className="small text-body-secondary">Harga dapat berbeda antar outlet</span></div>
                {visibleOutlets.length ? <CRow className="g-3">{visibleOutlets.map((outlet) => (
                  <CCol xs={12} md={6} key={outlet.outletId}>
                    <div className="border rounded p-3 h-100">
                      <label className="form-label fw-semibold" htmlFor={`price-${outlet.outletId}`}>{outlet.name}{!outlet.isActive && <span className="text-body-secondary fw-normal"> (Nonaktif)</span>}</label>
                      <div className="input-group"><span className="input-group-text">Rp</span><CFormInput id={`price-${outlet.outletId}`} type="text" inputMode="numeric" placeholder="Masukkan harga" value={formatRupiah(values.prices[outlet.outletId] ?? '')} onChange={(event) => changePrice(outlet.outletId, event.target.value)} required={Boolean(outlet.isActive)} aria-label={`Harga ${outlet.name}`} /></div>
                    </div>
                  </CCol>
                ))}</CRow> : <CAlert color="warning" className="mb-0">Belum ada outlet. Tambahkan outlet melalui Master Outlet terlebih dahulu.</CAlert>}
              </div>
              <div className="border-top pt-4"><CRow className="g-3"><CCol xs={12} md={6}><div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100"><div className="role-status-copy"><div className="fw-semibold mb-1">Status</div><div className="role-status-note">Layanan aktif dapat digunakan dalam transaksi.</div></div><CFormSwitch className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`} label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={change('isActive')} /></div></CCol></CRow></div>
              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top"><CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/services')}>Batal</CButton><CButton color="primary" size="sm" type="submit" disabled={saving || !serviceTypes.length || !units.length || !outlets.some((outlet) => outlet.isActive)}>{saving ? 'Menyimpan...' : 'Simpan'}</CButton></div>
            </CForm>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default ServiceForm
