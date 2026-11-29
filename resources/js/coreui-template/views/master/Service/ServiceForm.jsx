import React, { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CCol, CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner } from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import apiClient, { getDeduped } from '../../../../services/api'

const initialValues = { name: '', serviceTypeId: '', unitId: '', hasMinimumOrder: true, minimumOrder: '1', duration: '1', durationUnit: 'Hari', prices: {}, processStageIds: [], isActive: true }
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
  const [serviceTypeDropdownOpen, setServiceTypeDropdownOpen] = useState(false)
  const [serviceTypeSearch, setServiceTypeSearch] = useState('')
  const [unitDropdownOpen, setUnitDropdownOpen] = useState(false)
  const [unitSearch, setUnitSearch] = useState('')
  const serviceTypeDropdownRef = useRef(null)
  const unitDropdownRef = useRef(null)
  const [masterLoading, setMasterLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!serviceTypeDropdownOpen && !unitDropdownOpen) return undefined

    const handleOutsideClick = (event) => {
      if (!serviceTypeDropdownRef.current?.contains(event.target)) {
        setServiceTypeDropdownOpen(false)
        setServiceTypeSearch('')
      }
      if (!unitDropdownRef.current?.contains(event.target)) {
        setUnitDropdownOpen(false)
        setUnitSearch('')
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setServiceTypeDropdownOpen(false)
        setServiceTypeSearch('')
        setUnitDropdownOpen(false)
        setUnitSearch('')
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [serviceTypeDropdownOpen, unitDropdownOpen])

  useEffect(() => {
    let active = true
    const load = async () => {
      setMasterLoading(true)
      try {
        const [typesResponse, unitsResponse, outletsResponse, stagesResponse, serviceResponse] = await Promise.all([
          getDeduped('/service-types/options'),
          getDeduped('/units/options'),
          getDeduped('/outlets/options'),
          getDeduped('/process-stages/options'),
          id ? apiClient.get(`/services/${id}`) : Promise.resolve(null),
        ])
        if (!active) return
        const types = typesResponse.data?.data || []
        const unitRows = unitsResponse.data?.data || []
        const outletRows = outletsResponse.data?.data || []
        const stageRows = stagesResponse.data?.data || []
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
          hasMinimumOrder: service ? Boolean(service.hasMinimumOrder ?? true) : true,
          minimumOrder: String(service?.minimumOrder ?? 1),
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

  const filteredServiceTypes = serviceTypes.filter((type) =>
    String(type.name || '').toLocaleLowerCase().includes(serviceTypeSearch.trim().toLocaleLowerCase()),
  )

  const filteredUnits = units.filter((unit) =>
    `${unit.name || ''} ${unit.symbol || ''}`.toLocaleLowerCase().includes(unitSearch.trim().toLocaleLowerCase()),
  )

  const selectServiceType = (serviceTypeId) => {
    setValues((current) => ({ ...current, serviceTypeId }))
    setServiceTypeDropdownOpen(false)
    setServiceTypeSearch('')
  }

  const selectUnit = (unitId) => {
    setValues((current) => ({ ...current, unitId }))
    setUnitDropdownOpen(false)
    setUnitSearch('')
  }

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
    if (values.hasMinimumOrder && (!values.minimumOrder || !Number.isInteger(Number(values.minimumOrder)) || Number(values.minimumOrder) < 1)) { setError('Minimal order harus berupa bilangan bulat minimal 1.'); return }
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
      hasMinimumOrder: Boolean(values.hasMinimumOrder),
      minimumOrder: values.hasMinimumOrder ? parseInt(values.minimumOrder, 10) : 1,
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
                    <label className="form-label">Jenis Layanan <span className="text-danger">*</span></label>
                    <div className="position-relative" ref={serviceTypeDropdownRef}>
                      <CButton
                        type="button"
                        color="secondary"
                        variant="outline"
                        className="d-flex align-items-center justify-content-between w-100 text-start"
                        aria-label="Pilih jenis layanan"
                        aria-expanded={serviceTypeDropdownOpen}
                        disabled={masterLoading || saving}
                        onClick={() => {
                          setServiceTypeDropdownOpen((open) => !open)
                          setUnitDropdownOpen(false)
                          setUnitSearch('')
                          setServiceTypeSearch('')
                        }}
                      >
                        <span className={values.serviceTypeId ? '' : 'text-body-secondary'}>
                          {(() => {
                            const selected = serviceTypes.find((type) => type.serviceTypeId === values.serviceTypeId)
                            return selected ? `${selected.icon || '🧺'} ${selected.name}` : 'Pilih Jenis Layanan'
                          })()}
                        </span>
                        <span className="text-body-secondary">▾</span>
                      </CButton>
                      {serviceTypeDropdownOpen && (
                        <div className="position-absolute start-0 end-0 mt-1 p-2 bg-body border rounded shadow" style={{ zIndex: 1050, maxHeight: '280px', overflowY: 'auto' }} role="listbox" aria-label="Pilihan jenis layanan">
                          <CFormInput type="search" placeholder="Cari jenis layanan..." value={serviceTypeSearch} onChange={(event) => setServiceTypeSearch(event.target.value)} className="mb-2" autoFocus aria-label="Cari jenis layanan" />
                          {filteredServiceTypes.length ? filteredServiceTypes.map((type) => (
                            <CButton key={type.serviceTypeId} type="button" color={type.serviceTypeId === values.serviceTypeId ? 'primary' : 'secondary'} variant={type.serviceTypeId === values.serviceTypeId ? 'outline' : 'ghost'} className="d-block w-100 text-start mb-1" role="option" aria-selected={type.serviceTypeId === values.serviceTypeId} onClick={() => selectServiceType(type.serviceTypeId)}>
                              {type.icon || '🧺'} {type.name}
                            </CButton>
                          )) : <div className="small text-body-secondary p-2">Jenis layanan tidak ditemukan.</div>}
                        </div>
                      )}
                    </div>
                    <input type="hidden" name="serviceTypeId" value={values.serviceTypeId} />
                    {!serviceTypes.length && <div className="form-text text-warning">Belum ada jenis layanan aktif pada Master Jenis Layanan.</div>}
                  </CCol>
                  <CCol xs={12} md={6}><CFormInput label={<span>Nama Layanan <span className="text-danger">*</span></span>} placeholder="Masukkan nama layanan" value={values.name} onChange={change('name')} maxLength={120} required /></CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Satuan <span className="text-danger">*</span></label>
                    <div className="position-relative" ref={unitDropdownRef}>
                      <CButton
                        type="button"
                        color="secondary"
                        variant="outline"
                        className="d-flex align-items-center justify-content-between w-100 text-start"
                        aria-label="Pilih satuan"
                        aria-expanded={unitDropdownOpen}
                        disabled={masterLoading || saving}
                        onClick={() => {
                          setUnitDropdownOpen((open) => !open)
                          setServiceTypeDropdownOpen(false)
                          setServiceTypeSearch('')
                          setUnitSearch('')
                        }}
                      >
                        <span className={values.unitId ? '' : 'text-body-secondary'}>
                          {(() => {
                            const selected = units.find((unit) => unit.unitId === values.unitId)
                            return selected ? `${selected.name} (${selected.symbol})` : 'Pilih Satuan'
                          })()}
                        </span>
                        <span className="text-body-secondary">▾</span>
                      </CButton>
                      {unitDropdownOpen && (
                        <div className="position-absolute start-0 end-0 mt-1 p-2 bg-body border rounded shadow" style={{ zIndex: 1050, maxHeight: '280px', overflowY: 'auto' }} role="listbox" aria-label="Pilihan satuan">
                          <CFormInput type="search" placeholder="Cari satuan..." value={unitSearch} onChange={(event) => setUnitSearch(event.target.value)} className="mb-2" autoFocus aria-label="Cari satuan" />
                          {filteredUnits.length ? filteredUnits.map((unit) => (
                            <CButton key={unit.unitId} type="button" color={unit.unitId === values.unitId ? 'primary' : 'secondary'} variant={unit.unitId === values.unitId ? 'outline' : 'ghost'} className="d-block w-100 text-start mb-1" role="option" aria-selected={unit.unitId === values.unitId} onClick={() => selectUnit(unit.unitId)}>
                              {unit.name} ({unit.symbol})
                            </CButton>
                          )) : <div className="small text-body-secondary p-2">Satuan tidak ditemukan.</div>}
                        </div>
                      )}
                    </div>
                    <input type="hidden" name="unitId" value={values.unitId} />
                    {!units.length && <div className="form-text text-warning">Belum ada satuan aktif pada Master Satuan.</div>}
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Estimasi Pengerjaan <span className="text-danger">*</span></label>
                    <div className="d-flex gap-2"><CFormInput type="number" min="1" max="3650" placeholder="Contoh: 2" value={values.duration} onChange={change('duration')} required /><CFormSelect value={values.durationUnit} onChange={change('durationUnit')} style={{ maxWidth: 150 }} options={[{ label: 'Jam', value: 'Jam' }, { label: 'Hari', value: 'Hari' }]} /></div>
                  </CCol>
                  <CCol xs={12} md={6}>
                    <div className="form-check mb-2">
                      <input className="form-check-input" type="checkbox" id="hasMinimumOrder" checked={Boolean(values.hasMinimumOrder)} onChange={change('hasMinimumOrder')} disabled={saving} />
                      <label className="form-check-label fw-semibold" htmlFor="hasMinimumOrder">Terapkan Minimal Order</label>
                    </div>
                    {values.hasMinimumOrder && <>
                      <CFormInput
                        label={<span>Minimal Order <span className="text-danger">*</span></span>}
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Contoh: 3"
                        value={values.minimumOrder}
                        onChange={change('minimumOrder')}
                        required
                      />
                      <div className="form-text">Jumlah minimum pesanan dalam satuan layanan yang dipilih.</div>
                    </>}
                  </CCol>
                </CRow>
              </div>
              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div><div className="fw-semibold">Tahapan Proses</div><div className="small text-body-secondary">Pilih tahapan yang digunakan layanan ini, lalu atur urutannya. Tahapan dikelola melalui Master Tahapan Proses.</div></div>
                  <CButton color="secondary" size="sm" variant="outline" type="button" onClick={() => navigate('/process-stages')}>Kelola Tahapan</CButton>
                </div>
                {processStages.length ? (
                  <CRow className="g-3">
                    <CCol xs={12} md={6}>
                      <div className="border rounded p-3 h-100">
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                          <div className="fw-semibold">Urutan Tahapan Layanan</div>
                          <span className="badge bg-primary">{values.processStageIds.length} dipilih</span>
                        </div>
                        {values.processStageIds.length ? (
                          <div className="d-flex flex-column gap-2">
                            {values.processStageIds.map((stageId, index) => {
                              const stage = processStages.find((item) => item.processStageId === stageId)
                              if (!stage) return null
                              return (
                                <div key={stage.processStageId} className="border rounded p-2 d-flex align-items-center gap-2">
                                  <span className="badge bg-primary">{index + 1}</span>
                                  <div className="flex-grow-1 min-w-0">
                                    <div className="fw-semibold">{stage.name}{!stage.isActive && <span className="badge bg-secondary ms-2">Nonaktif</span>}</div>
                                    {stage.description && <div className="small text-body-secondary">{stage.description}</div>}
                                  </div>
                                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                                    <CButton size="sm" color="secondary" variant="outline" type="button" disabled={index === 0} onClick={() => moveProcessStage(index, -1)} aria-label={`Naikkan ${stage.name}`}>↑</CButton>
                                    <CButton size="sm" color="secondary" variant="outline" type="button" disabled={index === values.processStageIds.length - 1} onClick={() => moveProcessStage(index, 1)} aria-label={`Turunkan ${stage.name}`}>↓</CButton>
                                    <CButton size="sm" color="danger" variant="ghost" type="button" onClick={() => toggleProcessStage(stage.processStageId)} aria-label={`Hapus ${stage.name}`}>×</CButton>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ) : <div className="small text-body-secondary border rounded p-3">Belum ada tahapan yang dipilih.</div>}
                      </div>
                    </CCol>
                    <CCol xs={12} md={6}>
                      <div className="border rounded p-3 h-100">
                        <div className="fw-semibold mb-3">Tambahkan Tahapan</div>
                        {processStages.filter((stage) => !values.processStageIds.includes(stage.processStageId)).length ? (
                          <div className="d-flex flex-column gap-2">
                            {processStages.filter((stage) => !values.processStageIds.includes(stage.processStageId)).map((stage) => (
                              <label key={stage.processStageId} htmlFor={`stage-${stage.processStageId}`} className="border rounded p-2 d-flex align-items-center gap-2 mb-0">
                                <input className="form-check-input mt-0" type="checkbox" id={`stage-${stage.processStageId}`} checked={false} disabled={!stage.isActive || saving} onChange={() => toggleProcessStage(stage.processStageId)} />
                                <span className="flex-grow-1">
                                  <span className="fw-semibold">{stage.name}</span>{!stage.isActive && <span className="badge bg-secondary ms-2">Nonaktif</span>}
                                  {stage.description && <span className="d-block small text-body-secondary">{stage.description}</span>}
                                </span>
                                {!stage.isActive && <span className="small text-body-secondary">Nonaktif</span>}
                              </label>
                            ))}
                          </div>
                        ) : <div className="small text-body-secondary border rounded p-3">Semua tahapan sudah dipilih.</div>}
                      </div>
                    </CCol>
                  </CRow>
                ) : <CAlert color="warning" className="mb-0">Belum ada tahapan proses aktif. Tambahkan melalui Master Tahapan Proses.</CAlert>}
                <div className="small text-body-secondary mt-2">{values.processStageIds.length} tahapan dipilih. Urutan di atas berlaku khusus untuk layanan ini.</div>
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
