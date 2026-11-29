import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CCol, CForm, CFormInput, CFormSelect, CFormSwitch, CRow, CSpinner } from '@coreui/react'
import MasterPageLayout from '../../../components/layout/MasterPageLayout'
import { getDeduped } from '../../../../services/api'

const units = ['Kg', 'Pcs', 'Pasang', 'Lusin']

const mockServices = {
  '1': { name: 'Cuci Reguler', type: 'Cuci', unit: 'Kg', duration: '2', durationUnit: 'Hari', prices: [{ outlet: 'Gresik', price: 7000 }, { outlet: 'Nganjuk', price: 8000 }, { outlet: 'Surabaya', price: 9000 }], isActive: true },
  '2': { name: 'Cuci Express', type: 'Cuci', unit: 'Kg', duration: '1', durationUnit: 'Hari', prices: [{ outlet: 'Gresik', price: 12000 }, { outlet: 'Nganjuk', price: 13000 }, { outlet: 'Surabaya', price: 14000 }], isActive: true },
  '5': { name: 'Setrika Reguler', type: 'Setrika', unit: 'Kg', duration: '1', durationUnit: 'Hari', prices: [{ outlet: 'Gresik', price: 5000 }, { outlet: 'Nganjuk', price: 5500 }, { outlet: 'Surabaya', price: 6000 }], isActive: true },
  '7': { name: 'Dry Clean Jas', type: 'Dry Clean', unit: 'Pcs', duration: '3', durationUnit: 'Hari', prices: [{ outlet: 'Gresik', price: 45000 }, { outlet: 'Nganjuk', price: 48000 }, { outlet: 'Surabaya', price: 50000 }], isActive: true },
}

const initialValues = { name: '', serviceTypeId: '', unit: '', duration: '', durationUnit: 'Hari', prices: {}, isActive: true }
const formatRupiah = (value) => value === '' || value === undefined ? '' : new Intl.NumberFormat('id-ID').format(Number(value))

const ServiceForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const existing = useMemo(() => id ? (location.state?.service || mockServices[id]) : null, [id, location.state])
  const [values, setValues] = useState(() => existing ? {
    ...initialValues,
    ...existing,
    serviceTypeId: '',
    duration: String(existing.duration || '').split(' ')[0],
    durationUnit: String(existing.duration || '').split(' ')[1] || existing.durationUnit || 'Hari',
    prices: {},
  } : { ...initialValues })
  const [serviceTypes, setServiceTypes] = useState([])
  const [outlets, setOutlets] = useState([])
  const [masterLoading, setMasterLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    setMasterLoading(true)
    Promise.all([
      getDeduped('/service-types?isActive=1&per_page=100'),
      getDeduped('/outlets?isActive=1&per_page=100'),
    ])
      .then(([serviceTypeResponse, outletResponse]) => {
        if (!active) return
        const types = serviceTypeResponse.data?.data || []
        const outletRows = outletResponse.data?.data || []
        setServiceTypes(types)
        setOutlets(outletRows)

        const selectedType = types.find((type) =>
          type.serviceTypeId === existing?.serviceTypeId || type.name === existing?.type || type.name === location.state?.serviceType
        )
        const initialPrices = {}
        outletRows.forEach((outlet, index) => {
          const matchedPrice = (existing?.prices || []).find((price) =>
            typeof price === 'object' && price.outlet === outlet.name
          )
          const fallbackPrice = (existing?.prices || [])[index]
          const price = matchedPrice || (typeof fallbackPrice === 'number' || typeof fallbackPrice === 'string' ? fallbackPrice : null)
          initialPrices[outlet.outletId] = price?.price !== undefined ? String(price.price) : price !== null ? String(price) : ''
        })

        setValues((current) => ({
          ...current,
          serviceTypeId: selectedType?.serviceTypeId || '',
          prices: initialPrices,
        }))
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || 'Gagal memuat master jenis layanan dan outlet.')
      })
      .finally(() => active && setMasterLoading(false))

    return () => { active = false }
  }, [existing, location.state?.serviceType])

  const change = (key) => (event) => setValues((current) => ({
    ...current,
    [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  }))

  const changePrice = (outletId, value) => setValues((current) => ({
    ...current,
    prices: { ...current.prices, [outletId]: value.replace(/[^0-9]/g, '') },
  }))

  const save = (event) => {
    event.preventDefault()
    if (!values.serviceTypeId) { setError('Silakan pilih jenis layanan terlebih dahulu.'); return }
    if (!outlets.length) { setError('Belum ada outlet aktif pada Master Outlet.'); return }
    if (outlets.some((outlet) => !values.prices[outlet.outletId] || Number(values.prices[outlet.outletId]) <= 0)) {
      setError('Harga untuk setiap outlet aktif wajib diisi.')
      return
    }
    setSaving(true)
    setError('')
    const selectedType = serviceTypes.find((type) => type.serviceTypeId === values.serviceTypeId)
    navigate('/services', {
      state: {
        notice: 'Contoh tampilan: data layanan berhasil disimpan. Integrasi penyimpanan API belum diaktifkan.',
        activeType: selectedType?.name || 'Semua',
      },
    })
  }

  return (
    <MasterPageLayout title={id ? 'Ubah Layanan' : 'Tambah Layanan'} className="role-form-page" error={error} onClearError={() => setError('')}>
      <CCard className="role-panel role-form-card mb-4">
        <CCardHeader className="d-flex align-items-center py-3" style={{ backgroundColor: 'var(--cui-tertiary-bg)', borderBottom: '1px solid var(--cui-border-color)' }}>
          <strong className="fs-5">{id ? 'Ubah Layanan' : 'Tambah Layanan'}</strong>
        </CCardHeader>
        <CCardBody className="p-4">
          {masterLoading ? (
            <div className="d-flex align-items-center gap-2 py-3 text-body-secondary"><CSpinner size="sm" />Memuat master jenis layanan dan outlet...</div>
          ) : (
            <CForm onSubmit={save}>
              <div className="mb-4">
                <div className="fw-semibold mb-3">Informasi Layanan</div>
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <CFormSelect
                      label={<span>Jenis Layanan <span className="text-danger">*</span></span>}
                      value={values.serviceTypeId}
                      onChange={change('serviceTypeId')}
                      options={[
                        { label: 'Pilih jenis layanan', value: '' },
                        ...serviceTypes.map((type) => ({ label: `${type.icon || '🧺'} ${type.name}`, value: type.serviceTypeId })),
                      ]}
                      required
                    />
                    {!serviceTypes.length && <div className="form-text text-warning">Belum ada jenis layanan aktif pada Master Jenis Layanan.</div>}
                  </CCol>
                  <CCol xs={12} md={6}>
                    <CFormInput label={<span>Nama Layanan <span className="text-danger">*</span></span>} placeholder="Masukkan nama layanan" value={values.name} onChange={change('name')} maxLength={120} required />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <CFormSelect label={<span>Satuan <span className="text-danger">*</span></span>} value={values.unit} onChange={change('unit')} options={[{ label: 'Pilih satuan', value: '' }, ...units.map((unit) => ({ label: unit, value: unit }))]} required />
                  </CCol>
                  <CCol xs={12} md={6}>
                    <label className="form-label">Estimasi Pengerjaan <span className="text-danger">*</span></label>
                    <div className="d-flex gap-2">
                      <CFormInput type="number" min="1" placeholder="Contoh: 2" value={values.duration} onChange={change('duration')} required />
                      <CFormSelect value={values.durationUnit} onChange={change('durationUnit')} style={{ maxWidth: 150 }} options={[{ label: 'Jam', value: 'Jam' }, { label: 'Hari', value: 'Hari' }]} />
                    </div>
                  </CCol>
                </CRow>
              </div>
              <div className="border-top pt-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div><div className="fw-semibold">Harga per Outlet</div><div className="small text-body-secondary">Outlet diambil otomatis dari Master Outlet yang aktif.</div></div>
                  <span className="small text-body-secondary">Harga dapat berbeda antar outlet</span>
                </div>
                {outlets.length ? (
                  <CRow className="g-3">
                    {outlets.map((outlet) => (
                      <CCol xs={12} md={6} key={outlet.outletId}>
                        <div className="border rounded p-3 h-100">
                          <label className="form-label fw-semibold" htmlFor={`price-${outlet.outletId}`}>{outlet.name}</label>
                          <div className="input-group">
                            <span className="input-group-text">Rp</span>
                            <CFormInput
                              id={`price-${outlet.outletId}`}
                              type="text"
                              inputMode="numeric"
                              placeholder="Masukkan harga"
                              value={formatRupiah(values.prices[outlet.outletId] ?? '')}
                              onChange={(event) => changePrice(outlet.outletId, event.target.value)}
                              required
                              aria-label={`Harga ${outlet.name}`}
                            />
                          </div>
                        </div>
                      </CCol>
                    ))}
                  </CRow>
                ) : (
                  <CAlert color="warning" className="mb-0">Belum ada outlet aktif. Tambahkan atau aktifkan outlet melalui Master Outlet terlebih dahulu.</CAlert>
                )}
              </div>
              <div className="border-top pt-4">
                <CRow className="g-3">
                  <CCol xs={12} md={6}>
                    <div className="role-status-box d-flex align-items-center justify-content-between rounded p-3 h-100">
                      <div className="role-status-copy"><div className="fw-semibold mb-1">Status</div><div className="role-status-note">Layanan aktif dapat digunakan dalam transaksi.</div></div>
                      <CFormSwitch className={`role-status-switch ${values.isActive ? 'is-active' : 'is-inactive'}`} label={values.isActive ? 'Aktif' : 'Nonaktif'} checked={Boolean(values.isActive)} onChange={change('isActive')} />
                    </div>
                  </CCol>
                </CRow>
              </div>
              {error && <CAlert color="danger" className="mt-3">{error}</CAlert>}
              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <CButton color="secondary" size="sm" variant="outline" type="button" disabled={saving} onClick={() => navigate('/services')}>Batal</CButton>
                <CButton color="primary" size="sm" type="submit" disabled={saving || !serviceTypes.length || !outlets.length}>Simpan</CButton>
              </div>
            </CForm>
          )}
        </CCardBody>
      </CCard>
    </MasterPageLayout>
  )
}

export default ServiceForm
