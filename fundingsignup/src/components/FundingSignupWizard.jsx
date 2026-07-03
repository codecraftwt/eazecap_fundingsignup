import { useState, useEffect, useCallback, useRef } from 'react'
import { useDispatch } from 'react-redux'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { offset } from '@floating-ui/react'
import { fetchSalesforceToken, submitFundingData } from '../store/apiSlice'

const STEP1_REQUIRED = [
  'companyName', 'federalTaxEIN', 'organizationType', 'dateOfIncorporation', 'publiclyTraded',
  'companyAddress', 'city', 'state', 'zip', 'businessPhone',
  'numberOfLocations', 'companyURL', 'merchantEmail', 'merchantType',
  'guaranteedApprovalProgram', 'yearsInBusiness', 'salesAgents', 'referredBy',
  'incorporatedState', 'totalSales2024', 'avgMonthlySales',
  'estimatedAnnualSales', 'estimatedAnnualFinanceVolume', 'averageCostOfProductService',
  'declaredBankruptcy',
]

const STEP3_REQUIRED = [
  'contactName', 'contactTitle', 'contactPhone', 'contactEmail',
]

const STEP4_REQUIRED = [
  'depositoryBankName', 'depositoryBankLocation', 'routingNumber', 'accountNumber',
]

const US_STATES = [
  'ALABAMA', 'ALASKA', 'ARIZONA', 'ARKANSAS', 'CALIFORNIA', 'COLORADO', 'CONNECTICUT',
  'DELAWARE', 'FLORIDA', 'GEORGIA', 'HAWAII', 'IDAHO', 'ILLINOIS', 'INDIANA', 'IOWA',
  'KANSAS', 'KENTUCKY', 'LOUISIANA', 'MAINE', 'MARYLAND', 'MASSACHUSETTS', 'MICHIGAN',
  'MINNESOTA', 'MISSISSIPPI', 'MISSOURI', 'MONTANA', 'NEBRASKA', 'NEVADA',
  'NEW HAMPSHIRE', 'NEW JERSEY', 'NEW MEXICO', 'NEW YORK', 'NORTH CAROLINA',
  'NORTH DAKOTA', 'OHIO', 'OKLAHOMA', 'OREGON', 'PENNSYLVANIA', 'RHODE ISLAND',
  'SOUTH CAROLINA', 'SOUTH DAKOTA', 'TENNESSEE', 'TEXAS', 'UTAH', 'VERMONT',
  'VIRGINIA', 'WASHINGTON', 'WEST VIRGINIA', 'WISCONSIN', 'WYOMING',
]

const MERCHANT_TYPES = [
  'Retail', 'Restaurant / Food Service', 'E-commerce', 'Healthcare',
  'Professional Services', 'Wholesale / Distribution', 'Manufacturing',
  'Transportation / Logistics', 'Construction', 'Real Estate',
  'Hospitality / Travel', 'Entertainment', 'Education', 'Nonprofit',
  'Technology / SaaS', 'Financial Services', 'Other',
]

const ORG_TYPES = ['Sole Proprietor', 'Limited Liability Company', 'Corp', 'Partnership']

const PRINCIPAL_POSITIONS = [
  'Owner', 'President', 'CEO', 'CFO', 'COO', 'Vice President', 'Director',
  'Manager', 'Partner', 'Member', 'Secretary', 'Treasurer', 'Other',
]

const OWNERSHIP_MONTHS = (() => {
  const months = []
  for (let i = 1; i <= 12; i++) months.push(i)
  months.push(18, 24, 30, 36, 42, 48, 54, 60, 72, 84, 96, 108, 120, 180, 240, 300, 360)
  return months
})()

export default function FundingSignupWizard() {
  const dispatch = useDispatch()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    companyName: '', companyURL: '', companyAddress: '', city: '', country: 'United States',
    state: 'ALABAMA', zip: '', yearsInBusiness: '', salesAgents: '', referredBy: '',
    totalSales2024: '', avgMonthlySales: '', incorporatedState: '',
    federalTaxEIN: '', organizationType: '', dba: '', dateOfIncorporation: '',
    publiclyTraded: '', businessPhone: '', businessFax: '', numberOfLocations: '',
    merchantEmail: '', merchantType: '', guaranteedApprovalProgram: '',
    estimatedAnnualSales: '', estimatedAnnualFinanceVolume: '',
    averageCostOfProductService: '', declaredBankruptcy: '', bankruptcyWhen: '',
    principal1FirstName: '', principal1LastName: '', principal1DOB: '', principal1SSN: '',
    principal1Position: '', ownershipPercent: '', lengthOfOwnership: '',
    principal1HomeAddress: '', principal1City: '', principal1State: '', principal1Zip: '',
    principalPersonalPhone: '', principal1Email: '', additionalOwners: '',
    principal2FirstName: '', principal2LastName: '', principal2DOB: '', principal2SSN: '',
    principal2Position: '', ownershipPercent2: '', lengthOfOwnership2: '',
    principal2HomeAddress: '', principal2City: '', principal2State: '', principal2Zip: '',
    principal2PersonalPhone: '', principal2Email: '',
    contactName: '', contactTitle: '', contactPhone: '', contactEmail: '', portalEmail: '',
    depositoryBankName: '', depositoryBankLocation: '', routingNumber: '', accountNumber: '',
  })
  const [voidedCheckFile, setVoidedCheckFile] = useState(null)
  const [agreements, setAgreements] = useState({
    enrollmentAgreement: false,
    dealerAgreement: false,
    creditAuthorization: false,
    consumerReportLift: false,
  })
  const [agreementDate, setAgreementDate] = useState('')
  const [signatureData, setSignatureData] = useState(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const canvasRef = useRef(null)
  const [errors, setErrors] = useState({})
  const [captchaA, setCaptchaA] = useState(0)
  const [captchaB, setCaptchaB] = useState(0)
  const [captchaAnswer, setCaptchaAnswer] = useState('')
  const [captchaError, setCaptchaError] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState(null)

  const generateCaptcha = useCallback(() => {
    setCaptchaA(Math.floor(Math.random() * 10) + 1)
    setCaptchaB(Math.floor(Math.random() * 10) + 1)
    setCaptchaAnswer('')
    setCaptchaError(false)
  }, [])

  useEffect(() => {
    generateCaptcha()
  }, [generateCaptcha])

  const handleChange = (e, overrideValue) => {
    const id = overrideValue !== undefined ? e : e.target.id
    const value = overrideValue !== undefined ? overrideValue : e.target.value
    setForm((prev) => ({ ...prev, [id]: value }))
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }))
  }

  const handleRadioChange = (id, value) => {
    setForm((prev) => ({ ...prev, [id]: value }))
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }))
  }

  const handlePhoneInput = (id, value) => {
    const digits = value.replace(/\D/g, '').substring(0, 10)
    let formatted = ''
    if (digits.length > 6) {
      formatted = `(${digits.substring(0, 3)}) ${digits.substring(3, 6)}-${digits.substring(6)}`
    } else if (digits.length > 3) {
      formatted = `(${digits.substring(0, 3)}) ${digits.substring(3)}`
    } else if (digits.length > 0) {
      formatted = `(${digits}`
    }
    setForm((prev) => ({ ...prev, [id]: formatted }))
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }))
  }

  const handleCurrencyBlur = (id) => {
    const raw = form[id].replace(/[^0-9.]/g, '')
    if (!raw) return
    const num = parseFloat(raw)
    if (!isNaN(num)) {
      setForm((prev) => ({
        ...prev,
        [id]: `$ ${num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
      }))
    }
  }

  const validateStep1 = () => {
    const newErrors = {}
    STEP1_REQUIRED.forEach((id) => {
      const val = form[id]
      if (!val || (typeof val === 'string' && !val.trim())) {
        newErrors[id] = 'This field is required.'
      }
    })
    if (form.federalTaxEIN && !/^\d{2}-\d{7}$/.test(form.federalTaxEIN)) newErrors.federalTaxEIN = 'Enter a valid EIN (XX-XXXXXXX).'
    if (form.businessPhone && !/^\(\d{3}\) \d{3}-\d{4}$/.test(form.businessPhone)) newErrors.businessPhone = 'Enter a valid phone number.'
    if (form.merchantEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.merchantEmail)) newErrors.merchantEmail = 'Enter a valid email address.'
    if (form.companyURL) {
      let url = form.companyURL
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url
      try { new URL(url) } catch { newErrors.companyURL = 'Enter a valid URL.' }
    }
    if (form.dateOfIncorporation) {
      const d = new Date(form.dateOfIncorporation)
      if (isNaN(d.getTime())) newErrors.dateOfIncorporation = 'Enter a valid date.'
    }
    if (form.declaredBankruptcy === 'Yes' && !form.bankruptcyWhen.trim()) {
      newErrors.bankruptcyWhen = 'Please provide details.'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep2 = () => {
    const newErrors = {}
    const p1Fields = ['principal1FirstName', 'principal1LastName', 'principal1DOB', 'principal1SSN',
      'principal1Position', 'ownershipPercent', 'lengthOfOwnership',
      'principal1HomeAddress', 'principal1City', 'principal1State', 'principal1Zip',
      'principalPersonalPhone', 'principal1Email', 'additionalOwners']
    p1Fields.forEach((id) => {
      const val = form[id]
      if (!val || (typeof val === 'string' && !val.trim())) {
        newErrors[id] = 'This field is required.'
      }
    })
    if (form.principal1SSN && !/^\d{3}-\d{2}-\d{4}$/.test(form.principal1SSN)) newErrors.principal1SSN = 'Enter a valid SSN (XXX-XX-XXXX).'
    if (form.principalPersonalPhone && !/^\(\d{3}\) \d{3}-\d{4}$/.test(form.principalPersonalPhone)) newErrors.principalPersonalPhone = 'Enter a valid phone number.'
    if (form.principal1Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.principal1Email)) newErrors.principal1Email = 'Enter a valid email address.'
    if (form.principal1DOB) {
      const d = new Date(form.principal1DOB)
      if (isNaN(d.getTime())) newErrors.principal1DOB = 'This field is required.'
    }
    const pct = parseFloat(form.ownershipPercent)
    if (form.ownershipPercent && (isNaN(pct) || pct <= 0 || pct > 100)) newErrors.ownershipPercent = 'Enter a percentage greater than 0%.'

    if (form.additionalOwners === 'Yes') {
      const p2Fields = ['principal2FirstName', 'principal2LastName', 'principal2DOB', 'principal2SSN',
        'principal2Position', 'ownershipPercent2', 'lengthOfOwnership2',
        'principal2HomeAddress', 'principal2City', 'principal2State', 'principal2Zip',
        'principal2PersonalPhone', 'principal2Email']
      p2Fields.forEach((id) => {
        const val = form[id]
        if (!val || (typeof val === 'string' && !val.trim())) {
          newErrors[id] = 'This field is required.'
        }
      })
      if (form.principal2SSN && !/^\d{3}-\d{2}-\d{4}$/.test(form.principal2SSN)) newErrors.principal2SSN = 'Enter a valid SSN (XXX-XX-XXXX).'
      if (form.principal2PersonalPhone && !/^\(\d{3}\) \d{3}-\d{4}$/.test(form.principal2PersonalPhone)) newErrors.principal2PersonalPhone = 'Enter a valid phone number.'
      if (form.principal2Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.principal2Email)) newErrors.principal2Email = 'Enter a valid email address.'
      if (form.principal2DOB) {
        const d = new Date(form.principal2DOB)
        if (isNaN(d.getTime())) newErrors.principal2DOB = 'This field is required.'
      }
      const pct2 = parseFloat(form.ownershipPercent2)
      if (form.ownershipPercent2 && (isNaN(pct2) || pct2 <= 0 || pct2 > 100)) newErrors.ownershipPercent2 = 'Enter a percentage greater than 0%.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep3 = () => {
    const newErrors = {}
    STEP3_REQUIRED.forEach((id) => {
      const val = form[id]
      if (!val || (typeof val === 'string' && !val.trim())) {
        newErrors[id] = 'This field is required.'
      }
    })
    if (form.contactPhone && !/^\(\d{3}\) \d{3}-\d{4}$/.test(form.contactPhone)) newErrors.contactPhone = 'Enter a valid phone number.'
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) newErrors.contactEmail = 'Enter a valid email address.'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep4 = () => {
    const newErrors = {}
    STEP4_REQUIRED.forEach((id) => {
      const val = form[id]
      if (!val || (typeof val === 'string' && !val.trim())) {
        newErrors[id] = 'This field is required.'
      }
    })
    if (form.routingNumber && !/^\d{9}$/.test(form.routingNumber.replace(/\D/g, ''))) newErrors.routingNumber = 'Enter a valid 9-digit routing number.'
    if (!voidedCheckFile) newErrors.voidedCheck = 'Please upload a voided check or bank ACH form.'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep5 = () => {
    const newErrors = {}
    if (!agreements.enrollmentAgreement) newErrors.enrollmentAgreement = 'You must agree to the Enrollment Application.'
    if (!agreements.dealerAgreement) newErrors.dealerAgreement = 'You must agree to the Dealer Agreement.'
    if (!agreements.creditAuthorization) newErrors.creditAuthorization = 'You must acknowledge the Credit Authorization.'
    if (!agreementDate) newErrors.agreementDate = 'This field is required.'
    if (!signatureData) newErrors.signature = 'Please provide your signature.'
    setErrors(newErrors)

    const userAnswer = parseInt(captchaAnswer.trim(), 10)
    const correctAnswer = captchaA + captchaB
    if (isNaN(userAnswer) || userAnswer !== correctAnswer) {
      setCaptchaError(true)
      return false
    }
    setCaptchaError(false)

    return Object.keys(newErrors).length === 0
  }

  const handleNext1 = (e) => {
    e.preventDefault()
    if (!validateStep1()) return
    setStep(2)
  }

  const handleNext2 = (e) => {
    e.preventDefault()
    if (!validateStep2()) return
    setStep(3)
  }

  const handleNext3 = (e) => {
    e.preventDefault()
    if (!validateStep3()) return
    setStep(4)
  }

  const handleNext4 = (e) => {
    e.preventDefault()
    if (!validateStep4()) return
    setStep(5)
  }

  const handleBack = (e) => {
    e.preventDefault()
    setStep((prev) => Math.max(1, prev - 1))
    setErrors({})
  }

  const startDrawing = (e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const x = ((e.clientX || e.touches[0].clientX) - rect.left) * scaleX
    const y = ((e.clientY || e.touches[0].clientY) - rect.top) * scaleY
    ctx.beginPath()
    ctx.moveTo(x, y)
    setIsDrawing(true)
  }

  const draw = (e) => {
    if (!isDrawing) return
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const x = ((e.clientX || e.touches[0].clientX) - rect.left) * scaleX
    const y = ((e.clientY || e.touches[0].clientY) - rect.top) * scaleY
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#fff'
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const stopDrawing = () => {
    if (!isDrawing) return
    setIsDrawing(false)
    const canvas = canvasRef.current
    if (canvas) setSignatureData(canvas.toDataURL())
  }

  const clearSignature = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setSignatureData(null)
  }

  const handlePreviewPdf = () => {
    setToast({ type: 'success', message: 'Preview PDF — feature coming soon.' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateStep5()) return
    setSubmitting(true)

    try {
      const cleanForm = Object.fromEntries(
        Object.entries(form).map(([key, val]) => [
          key,
          typeof val === 'string' ? val.replace(/^[\$,]\s*|,/g, '').trim() : val,
        ])
      )
      const payload = {
        ...cleanForm,
        accountId: form.accountId || '0015w00002PoGAnAAN',
        type: 'FundingIntake',
      }

      const tokenResult = await dispatch(fetchSalesforceToken())
      if (!fetchSalesforceToken.fulfilled.match(tokenResult)) {
        throw new Error('Authentication failed. Please try again.')
      }

      const result = await dispatch(submitFundingData(payload))
      if (!submitFundingData.fulfilled.match(result)) {
        throw new Error(result.payload || 'Submission failed. Please try again.')
      }

      setToast({ type: 'success', message: 'Application submitted successfully!' })
      setForm({
        companyName: '', companyURL: '', companyAddress: '', city: '', country: 'United States',
        state: 'ALABAMA', zip: '', yearsInBusiness: '', salesAgents: '', referredBy: '',
        totalSales2024: '', avgMonthlySales: '', incorporatedState: '',
        federalTaxEIN: '', organizationType: '', dba: '', dateOfIncorporation: '',
        publiclyTraded: '', businessPhone: '', businessFax: '', numberOfLocations: '',
        merchantEmail: '', merchantType: '', guaranteedApprovalProgram: '',
        estimatedAnnualSales: '', estimatedAnnualFinanceVolume: '',
        averageCostOfProductService: '', declaredBankruptcy: '', bankruptcyWhen: '',
        principal1FirstName: '', principal1LastName: '', principal1DOB: '', principal1SSN: '',
        principal1Position: '', ownershipPercent: '', lengthOfOwnership: '',
        principal1HomeAddress: '', principal1City: '', principal1State: '', principal1Zip: '',
        principalPersonalPhone: '', principal1Email: '', additionalOwners: '',
        principal2FirstName: '', principal2LastName: '', principal2DOB: '', principal2SSN: '',
        principal2Position: '', ownershipPercent2: '', lengthOfOwnership2: '',
        principal2HomeAddress: '', principal2City: '', principal2State: '', principal2Zip: '',
        principal2PersonalPhone: '', principal2Email: '',
        contactName: '', contactTitle: '', contactPhone: '', contactEmail: '', portalEmail: '',
        depositoryBankName: '', depositoryBankLocation: '', routingNumber: '', accountNumber: '',
      })
      setVoidedCheckFile(null)
      setAgreements({
        enrollmentAgreement: false,
        dealerAgreement: false,
        creditAuthorization: false,
        consumerReportLift: false,
      })
      setAgreementDate('')
      setSignatureData(null)
      setStep(1)
      generateCaptcha()
    } catch (err) {
      setToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const inputClass = (id) =>
    `ai-input ${errors[id] ? 'border-destructive ring-2 ring-destructive/20' : ''}`

  const renderField = (id, label, required, opts = {}) => (
    <div className="flex flex-col">
      <label htmlFor={id} className="ai-label">
        {label} {required && <span className="text-destructive ml-0.5">*</span>}
        {opts.optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {opts.type === 'select' ? (
        <select id={id} value={form[id]} onChange={handleChange} className={`${inputClass(id)} appearance-none`}>
          <option value="">Select {label}</option>
          {opts.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : opts.type === 'textarea' ? (
        <textarea
          id={id}
          value={form[id]}
          onChange={handleChange}
          placeholder={opts.placeholder || ''}
          rows={opts.rows || 3}
          className={`${inputClass(id)} resize-none`}
        />
      ) : (
        <input
          type={opts.type || 'text'}
          id={id}
          value={form[id]}
          onChange={opts.phone ? (e) => handlePhoneInput(id, e.target.value) : handleChange}
          onBlur={opts.currency ? () => handleCurrencyBlur(id) : undefined}
          placeholder={opts.placeholder || ''}
          min={opts.min}
          max={opts.max}
          className={inputClass(id)}
        />
      )}
      {errors[id] && (
        <span className="text-xs text-destructive mt-1">{errors[id]}</span>
      )}
    </div>
  )

  const toDate = (str) => {
    if (!str) return null
    const [y, m, d] = str.split('-')
    return new Date(+y, +m - 1, +d)
  }

  const formatDate = (date) => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const renderDatePicker = (id, label, required, dateValue, onChange) => (
    <div className="flex flex-col">
      <label htmlFor={id} className="ai-label">
        {label} {required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      <DatePicker
        id={id}
        selected={toDate(dateValue)}
        onChange={(date) => onChange(date ? formatDate(date) : '')}
        dateFormat="MM-dd-yyyy"
        placeholderText="MM-DD-YYYY"
        className={`ai-input ${errors[id] ? 'border-destructive' : ''}`}
        wrapperClassName="w-full"
        calendarClassName="ai-datepicker-calendar"
        showPopperArrow={false}
        popperPlacement="bottom-start"
        popperProps={{ middleware: [offset(4)] }}
      />
      {errors[id] && (
        <span className="text-xs text-destructive mt-1">{errors[id]}</span>
      )}
    </div>
  )

  const renderRadioGroup = (id, label, options, required) => (
    <div className="flex flex-col">
      <label className="ai-label">
        {label} {required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((opt) => (
          <label
            key={opt}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all duration-200 ${
              form[id] === opt
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-card text-foreground hover:border-primary/50'
            }`}
          >
            <input
              type="radio"
              name={id}
              value={opt}
              checked={form[id] === opt}
              onChange={() => handleRadioChange(id, opt)}
              className="sr-only"
            />
            <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 transition-all ${
              form[id] === opt ? 'border-primary' : 'border-muted-foreground'
            }`}>
              {form[id] === opt && <span className="h-2 w-2 rounded-full bg-primary" />}
            </span>
            {opt}
          </label>
        ))}
      </div>
      {errors[id] && <span className="text-xs text-destructive mt-1">This field is required.</span>}
    </div>
  )

  const renderEINInput = () => (
    <div className="flex flex-col">
      <label htmlFor="federalTaxEIN" className="ai-label">
        Federal Tax EIN <span className="text-destructive ml-0.5">*</span>
      </label>
      <div className="relative">
        <input
          type="text"
          id="federalTaxEIN"
          value={form.federalTaxEIN}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, '').substring(0, 9)
            let formatted = raw
            if (raw.length > 2) formatted = raw.substring(0, 2) + '-' + raw.substring(2)
            setForm((prev) => ({ ...prev, federalTaxEIN: formatted }))
            if (errors.federalTaxEIN) setErrors((prev) => ({ ...prev, federalTaxEIN: '' }))
          }}
          placeholder="XX-XXXXXXX"
          className={inputClass('federalTaxEIN')}
        />
      </div>
      {errors.federalTaxEIN && (
        <span className="text-xs text-destructive mt-1">
          {errors.federalTaxEIN === true ? 'This field is required.' : 'Enter a valid EIN (XX-XXXXXXX).'}
        </span>
      )}
    </div>
  )

  const renderSSNInput = (prefix, label) => {
    const id = prefix + 'SSN'
    return (
      <div className="flex flex-col">
        <label htmlFor={id} className="ai-label">
          {label} <span className="text-destructive ml-0.5">*</span>
        </label>
        <div className="relative">
          <input
            type="text"
            id={id}
            value={form[id]}
            onChange={(e) => {
              const raw = e.target.value.replace(/\D/g, '').substring(0, 9)
              let formatted = raw
              if (raw.length > 3) formatted = raw.substring(0, 3) + '-' + raw.substring(3)
              if (raw.length > 5) formatted = raw.substring(0, 3) + '-' + raw.substring(3, 5) + '-' + raw.substring(5)
              setForm((prev) => ({ ...prev, [id]: formatted }))
              if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }))
            }}
            placeholder="XXX-XX-XXXX"
            className={inputClass(id)}
          />
        </div>
        <p className="text-[11px] text-muted-foreground/80 mt-1">
          If this is not provided, Onboarding Cannot Proceed.
        </p>
        {errors[id] && (
          <span className="text-xs text-destructive mt-1">
            {errors[id] === true ? 'This field is required.' : 'Enter a valid SSN (XXX-XX-XXXX).'}
          </span>
        )}
      </div>
    )
  }

  const stepIndicator = () => (
    <div className="flex items-start justify-center gap-1.5 sm:gap-2 lg:gap-3 mb-6 sm:mb-8 overflow-x-auto pb-1">
      <div className={`flex flex-col items-center gap-0.5 sm:gap-1 shrink-0 ${step === 1 ? 'text-primary' : 'text-muted-foreground'}`}>
        <span className={`grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-[11px] sm:text-sm font-bold border-2 transition-all ${
          step === 1 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
        }`}>1</span>
        <span className="text-[9px] sm:text-[10px] font-semibold leading-tight text-center whitespace-nowrap hidden sm:inline">Business</span>
      </div>
      <div className={`mt-[13px] sm:mt-4 h-px w-5 sm:w-8 lg:w-10 transition-all shrink-0 ${step >= 2 ? 'bg-primary' : 'bg-border'}`} />
      <div className={`flex flex-col items-center gap-0.5 sm:gap-1 shrink-0 ${step === 2 ? 'text-primary' : 'text-muted-foreground'}`}>
        <span className={`grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-[11px] sm:text-sm font-bold border-2 transition-all ${
          step >= 2 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
        }`}>2</span>
        <span className="text-[9px] sm:text-[10px] font-semibold leading-tight text-center whitespace-nowrap hidden sm:inline">Principal</span>
      </div>
      <div className={`mt-[13px] sm:mt-4 h-px w-5 sm:w-8 lg:w-10 transition-all shrink-0 ${step >= 3 ? 'bg-primary' : 'bg-border'}`} />
      <div className={`flex flex-col items-center gap-0.5 sm:gap-1 shrink-0 ${step === 3 ? 'text-primary' : 'text-muted-foreground'}`}>
        <span className={`grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-[11px] sm:text-sm font-bold border-2 transition-all ${
          step >= 3 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
        }`}>3</span>
        <span className="text-[9px] sm:text-[10px] font-semibold leading-tight text-center whitespace-nowrap hidden sm:inline">Contact</span>
      </div>
      <div className={`mt-[13px] sm:mt-4 h-px w-5 sm:w-8 lg:w-10 transition-all shrink-0 ${step >= 4 ? 'bg-primary' : 'bg-border'}`} />
      <div className={`flex flex-col items-center gap-0.5 sm:gap-1 shrink-0 ${step === 4 ? 'text-primary' : 'text-muted-foreground'}`}>
        <span className={`grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-[11px] sm:text-sm font-bold border-2 transition-all ${
          step >= 4 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
        }`}>4</span>
        <span className="text-[9px] sm:text-[10px] font-semibold leading-tight text-center whitespace-nowrap hidden sm:inline">Banking</span>
      </div>
      <div className={`mt-[13px] sm:mt-4 h-px w-5 sm:w-8 lg:w-10 transition-all shrink-0 ${step >= 5 ? 'bg-primary' : 'bg-border'}`} />
      <div className={`flex flex-col items-center gap-0.5 sm:gap-1 shrink-0 ${step === 5 ? 'text-primary' : 'text-muted-foreground'}`}>
        <span className={`grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-[11px] sm:text-sm font-bold border-2 transition-all ${
          step === 5 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
        }`}>5</span>
        <span className="text-[9px] sm:text-[10px] font-semibold leading-tight text-center whitespace-nowrap hidden sm:inline">Signing</span>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-background ai-bg-grid">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1300px] px-5 sm:px-8 flex h-16 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span style={{ fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif", lineHeight: 'normal' }}>
              <span className="text-white text-[21px] font-medium">AI Funding </span>
              <span className="text-[21px] font-medium" style={{ color: 'rgb(96, 165, 250)' }}>Solutions</span>
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 py-16 sm:py-24">
        <div className="mx-auto w-full max-w-[1300px] px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[45%_55%] lg:gap-16">
            <div>
              <span className="ai-eyebrow">
                <span className="ai-live-dot" aria-hidden="true"></span>
                {step === 1 ? 'Business Details' : step === 2 ? 'Principal Details' : step === 3 ? 'Contact Details' : step === 4 ? 'Banking Details' : 'Merchant Agreements'}
              </span>
              <h1 className="ai-heading mt-5 text-[26px] leading-[1.08] text-foreground sm:text-[34px] lg:text-[44px]">
                {step === 1 ? (
                  <>Tell us about your <span className="text-primary">business</span>.</>
                ) : step === 2 ? (
                  <>Principal <span className="text-primary">owner</span> information.</>
                ) : step === 3 ? (
                  <>Company <span className="text-primary">contact</span> for financing.</>
                ) : step === 4 ? (
                  <>Banking <span className="text-primary">information</span>.</>
                ) : (
                  <>Merchant <span className="text-primary">agreements</span>.</>
                )}
              </h1>
              <p className="mt-5 text-[16px] leading-relaxed text-muted-foreground">
                {step === 1
                  ? 'Please provide your detailed business information below. All required fields must be completed before proceeding.'
                  : step === 2
                  ? 'Provide principal owner details to complete your application. This information must be filled correctly or enrollment cannot be processed.'
                  : step === 3
                  ? 'Provide company contact information for financing.'
                  : step === 4
                  ? 'Provide your banking details for funding disbursement.'
                  : 'Review and sign the merchant agreements to complete your application.'}
              </p>
              <p className="mt-8 text-[14px] text-muted-foreground">
                Questions? <a href="mailto:support@eazeconsulting.com" className="font-semibold text-primary no-underline">support@eazeconsulting.com</a>
              </p>
            </div>

            <div>
              {stepIndicator()}

              <div className="ai-card p-6 sm:p-8">
              <form onSubmit={step === 1 ? handleNext1 : step === 2 ? handleNext2 : step === 3 ? handleNext3 : step === 4 ? handleNext4 : handleSubmit} noValidate>

              {step === 1 && (
                <>
                  <div className="mb-7">
                    <h2 className="text-lg font-bold text-foreground">Business Information</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Please provide your detailed business information below.
                    </p>
                  </div>

                  <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-400">
                    <span className="font-semibold">Note:</span> All required fields must be completed before proceeding to the next step.
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {renderField('companyName', 'Name of Business', true, { placeholder: 'Legal business name' })}
                    {renderEINInput()}
                  </div>

                  <div className="mt-5">
                    {renderRadioGroup('organizationType', 'Organization Type', ORG_TYPES, true)}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('dba', 'DBA', false, { placeholder: 'Doing Business As', optional: true })}
                    {renderDatePicker('dateOfIncorporation', 'Date of Incorporation (Secretary of State)', true, form.dateOfIncorporation, (val) => handleChange('dateOfIncorporation', val))}
                  </div>

                  <div className="mt-5">
                    {renderRadioGroup('publiclyTraded', 'Publicly Traded?', ['Yes', 'No'], true)}
                  </div>

                  <div className="mt-6 border-t border-border pt-6">
                    <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wide">Business Address</h3>
                    <div className="space-y-5">
                      {renderField('companyAddress', 'Mailing Address', true, { placeholder: 'Street address' })}
                      <div className="grid gap-5 sm:grid-cols-3">
                        {renderField('city', 'City', true, { placeholder: 'City' })}
                        {renderField('state', 'State', true, { type: 'select', options: US_STATES })}
                        {renderField('zip', 'Zip', true, { placeholder: 'Zip code' })}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('businessPhone', 'Business Phone', true, { phone: true, placeholder: '(xxx) xxx-xxxx' })}
                    {renderField('businessFax', 'Business Fax', false, { phone: true, placeholder: '(xxx) xxx-xxxx', optional: true })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('numberOfLocations', 'Number of Locations', true, { type: 'number', placeholder: '1', min: 1 })}
                    {renderField('companyURL', 'Business Website', true, { type: 'url', placeholder: 'https://company.com' })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('merchantEmail', 'Merchant Email', true, { type: 'email', placeholder: 'you@company.com' })}
                    {renderField('merchantType', 'Merchant Type', true, { type: 'select', options: MERCHANT_TYPES })}
                  </div>

                  <div className="mt-5">
                    {renderRadioGroup('guaranteedApprovalProgram', 'Are you interested in the Guaranteed Approval Program?', ['Yes', 'No'], true)}
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    {renderField('estimatedAnnualSales', 'Estimated Annual Sales', true, { currency: true, placeholder: '$ 0.00' })}
                    {renderField('estimatedAnnualFinanceVolume', 'Estimated Annual Finance Volume (Projected with us)', true, { currency: true, placeholder: '$ 0.00' })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('averageCostOfProductService', 'Average Cost of Product/Service', true, { currency: true, placeholder: '$ 0.00' })}
                    {renderField('yearsInBusiness', 'Years in Business', true, { placeholder: '0' })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('salesAgents', 'Sales Agents', true, { type: 'number', placeholder: '0', min: 0 })}
                    {renderField('referredBy', 'Referred By', true, { placeholder: 'Name or company' })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('totalSales2024', 'Total Sales from Last Tax Year', true, { currency: true, placeholder: '$ 0.00' })}
                    {renderField('avgMonthlySales', 'Average Monthly Sales', true, { currency: true, placeholder: '$ 0.00' })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('incorporatedState', 'Incorporated In', true, { type: 'select', options: US_STATES })}
                  </div>

                  <div className="mt-6 border-t border-border pt-6">
                    {renderRadioGroup('declaredBankruptcy', 'Has the Company Ever Declared Bankruptcy?', ['Yes', 'No'], true)}
                    {form.declaredBankruptcy === 'Yes' && (
                      <div className="mt-4 sm:w-1/2">
                        {renderField('bankruptcyWhen', 'When?', true, { placeholder: 'Please provide details (date, case #, etc.)' })}
                      </div>
                    )}
                  </div>

                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button type="submit" className="ai-btn-primary">
                      Next Step
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 6l6 6-6 6"></path>
                      </svg>
                    </button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    <span className="font-semibold">Important:</span> This information must be filled correctly or enrollment cannot be processed.
                  </div>

                  <div className="mb-7">
                    <h2 className="text-lg font-bold text-foreground">PRINCIPAL INFORMATION</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Provide the primary owner/principal details for this business.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {renderField('principal1FirstName', 'Principal 1 First Name', true, { placeholder: 'First Name' })}
                    {renderField('principal1LastName', 'Principal 1 Last Name', true, { placeholder: 'Last Name' })}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderDatePicker('principal1DOB', 'Principal 1 Date of Birth (DOB)', true, form.principal1DOB, (val) => handleChange('principal1DOB', val))}
                    {renderSSNInput('principal1', 'Principal 1 Social Security Number (SSN)')}
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('principal1Position', 'Principal 1 Position', true, { type: 'select', options: PRINCIPAL_POSITIONS })}
                    {renderField('ownershipPercent', 'Ownership %', true, { type: 'number', placeholder: 'e.g. 23', min: 1, max: 100 })}
                  </div>

                  <div className="mt-5">
                    {renderField('lengthOfOwnership', 'Length of Ownership', true, { type: 'select', options: OWNERSHIP_MONTHS.map((m) => String(m) + (m === 1 ? ' month' : ' months')) })}
                  </div>

                  <div className="mt-6 border-t border-border pt-6">
                    <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wide">Principal 1 Home Address</h3>
                    <p className="text-xs text-muted-foreground mb-4">Must be the residential address of Principal 1.</p>
                    <div className="space-y-5">
                      {renderField('principal1HomeAddress', 'Home Address', true, { placeholder: 'Street address' })}
                      <div className="grid gap-5 sm:grid-cols-3">
                        {renderField('principal1City', 'City', true, { placeholder: 'City' })}
                        {renderField('principal1State', 'State', true, { type: 'select', options: US_STATES })}
                        {renderField('principal1Zip', 'Zip', true, { placeholder: 'Zip code' })}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {renderField('principalPersonalPhone', 'Principal Personal Phone', true, { phone: true, placeholder: '(xxx) xxx-xxxx' })}
                    {renderField('principal1Email', 'Principal 1 E-mail', true, { type: 'email', placeholder: 'principal@email.com' })}
                  </div>

                  <div className="mt-6 border-t border-border pt-6">
                    {renderRadioGroup('additionalOwners', 'Additional Owner(s)?', ['Yes', 'No'], true)}

                    {form.additionalOwners === 'Yes' && (
                      <>
                        <div className="mt-6 border-t border-border pt-6">
                          <h3 className="text-base font-bold text-foreground mb-4">Principal 2 Information</h3>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                          {renderField('principal2FirstName', 'Principal 2 First Name', true, { placeholder: 'First Name' })}
                          {renderField('principal2LastName', 'Principal 2 Last Name', true, { placeholder: 'Last Name' })}
                        </div>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          {renderDatePicker('principal2DOB', 'Principal 2 Date of Birth (DOB)', true, form.principal2DOB, (val) => handleChange('principal2DOB', val))}
                          {renderSSNInput('principal2', 'Principal 2 Social Security Number (SSN)')}
                        </div>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          {renderField('principal2Position', 'Principal 2 Position', true, { type: 'select', options: PRINCIPAL_POSITIONS })}
                          {renderField('ownershipPercent2', 'Ownership %', true, { type: 'number', placeholder: 'e.g. 23', min: 1, max: 100 })}
                        </div>

                        <div className="mt-5">
                          {renderField('lengthOfOwnership2', 'Length of Ownership', true, { type: 'select', options: OWNERSHIP_MONTHS.map((m) => String(m) + (m === 1 ? ' month' : ' months')) })}
                        </div>

                        <div className="mt-6 border-t border-border pt-6">
                          <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wide">Principal 2 Home Address</h3>
                          <p className="text-xs text-muted-foreground mb-4">Must be the residential address of Principal 2.</p>
                          <div className="space-y-5">
                            {renderField('principal2HomeAddress', 'Home Address', true, { placeholder: 'Street address' })}
                            <div className="grid gap-5 sm:grid-cols-3">
                              {renderField('principal2City', 'City', true, { placeholder: 'City' })}
                              {renderField('principal2State', 'State', true, { type: 'select', options: US_STATES })}
                              {renderField('principal2Zip', 'Zip', true, { placeholder: 'Zip code' })}
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          {renderField('principal2PersonalPhone', 'Principal 2 Personal Phone', true, { phone: true, placeholder: '(xxx) xxx-xxxx' })}
                          {renderField('principal2Email', 'Principal 2 E-mail', true, { type: 'email', placeholder: 'email@address.com' })}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="ai-btn-secondary"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M11 18l-6-6 6-6"></path>
                      </svg>
                      Back
                    </button>
                    <button type="submit" className="ai-btn-primary">
                      Next Step
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 6l6 6-6 6"></path>
                      </svg>
                    </button>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="mb-7">
                    <h2 className="text-lg font-bold text-foreground">COMPANY CONTACT FOR FINANCING</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Provide the contact person for this funding application.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {renderField('contactName', 'Contact Name', true, { placeholder: 'Full name' })}
                    {renderField('contactTitle', 'Contact Title', true, { placeholder: 'e.g. CEO, CFO' })}
                    {renderField('contactPhone', 'Contact Phone', true, { phone: true, placeholder: '(xxx) xxx-xxxx' })}
                    {renderField('contactEmail', 'Contact Email', true, { type: 'email', placeholder: 'contact@company.com' })}
                  </div>

                  <div className="mt-5">
                    {renderField('portalEmail', 'Portal Email', false, { type: 'email', placeholder: 'portal@company.com', optional: true })}
                    <p className="text-[11px] text-muted-foreground/80 mt-1">
                      This email will be utilized for the following login credentials - Final Payout out. CONTACT'S EMAIL ABOVE will be used.
                    </p>
                  </div>

                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="ai-btn-secondary"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M11 18l-6-6 6-6"></path>
                      </svg>
                      Back
                    </button>
                    <button type="submit" className="ai-btn-primary">
                      Next Step
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 6l6 6-6 6"></path>
                      </svg>
                    </button>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <div className="mb-7">
                    <h2 className="text-lg font-bold text-foreground">BANKING INFORMATION</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Provide your banking details for funding disbursement.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {renderField('depositoryBankName', 'Depository Bank Name', true, { placeholder: 'Bank name' })}
                    {renderField('depositoryBankLocation', 'Depository Bank Location', true, { placeholder: 'City, State' })}
                    {renderField('routingNumber', 'Routing / Transit Number', true, { placeholder: '9-digit routing number' })}
                    {renderField('accountNumber', 'Account Number', true, { placeholder: 'Account number' })}
                  </div>

                  <p className="mt-2 text-[11px] text-muted-foreground/70">
                    Routing number and account number must match the voided check or bank ACH form.
                  </p>

                  <div className="mt-6 border-t border-border pt-6">
                    <label className="ai-label mb-3 block">
                      Upload Voided Check or Bank-Issued ACH Form <span className="text-destructive">*</span>
                    </label>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault()
                        const file = e.dataTransfer.files[0]
                        if (file) setVoidedCheckFile(file)
                      }}
                      className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 sm:p-8 cursor-pointer transition-all ${
                        errors.voidedCheck
                          ? 'border-destructive bg-destructive/5'
                          : voidedCheckFile
                            ? 'border-success bg-success/5'
                            : 'border-border bg-card hover:border-primary/50 hover:bg-accent/30'
                      }`}
                    >
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.gif"
                        onChange={(e) => {
                          if (e.target.files[0]) setVoidedCheckFile(e.target.files[0])
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      {voidedCheckFile ? (
                        <div className="flex flex-col items-center gap-2">
                          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6L9 17l-5-5" />
                          </svg>
                          <span className="text-sm font-semibold text-success">{voidedCheckFile.name}</span>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setVoidedCheckFile(null) }}
                            className="text-xs text-muted-foreground underline hover:text-destructive"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="12" y1="18" x2="12" y2="12" />
                            <line x1="9" y1="15" x2="15" y2="15" />
                          </svg>
                          <span className="text-sm font-medium text-muted-foreground">
                            Drag & drop file or <span className="text-primary underline">Browse Files</span>
                          </span>
                          <span className="text-[11px] text-muted-foreground/60">
                            Accepted: PDF, PNG, JPG, GIF
                          </span>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-[11px] text-muted-foreground/70">
                      VOIDED CHECK OR BANK ISSUED ACH FORM ONLY. Incomplete or mismatched info may delay onboarding.
                    </p>
                  </div>

                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="ai-btn-secondary"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M11 18l-6-6 6-6"></path>
                      </svg>
                      Back
                    </button>
                    <button type="submit" className="ai-btn-primary">
                      Next Step
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 6l6 6-6 6"></path>
                      </svg>
                    </button>
                  </div>
                </>
              )}

              {step === 5 && (
                <>
                  <div className="mb-7">
                    <h2 className="text-lg font-bold text-foreground">MERCHANT AGREEMENTS</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Review and sign the merchant agreements to complete your application.
                    </p>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <label className={`flex items-start gap-3 p-3 sm:p-4 rounded-xl border-2 transition-all cursor-pointer ${
                      errors.enrollmentAgreement
                        ? 'border-destructive bg-destructive/5'
                        : agreements.enrollmentAgreement
                          ? 'border-success bg-success/5'
                          : 'border-border bg-card hover:border-primary/50'
                    }`}>
                      <input
                        type="checkbox"
                        checked={agreements.enrollmentAgreement}
                        onChange={(e) => setAgreements((prev) => ({ ...prev, enrollmentAgreement: e.target.checked }))}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                      />
                      <span className="text-sm text-foreground">
                        I agree to Magwitch's Enrollment Application. <span className="text-destructive">*</span>
                      </span>
                    </label>

                    <label className={`flex items-start gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                      errors.dealerAgreement
                        ? 'border-destructive bg-destructive/5'
                        : agreements.dealerAgreement
                          ? 'border-success bg-success/5'
                          : 'border-border bg-card hover:border-primary/50'
                    }`}>
                      <input
                        type="checkbox"
                        checked={agreements.dealerAgreement}
                        onChange={(e) => setAgreements((prev) => ({ ...prev, dealerAgreement: e.target.checked }))}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                      />
                      <span className="text-sm text-foreground">
                        I agree to Magwitch's Dealer Agreement. <span className="text-destructive">*</span>
                      </span>
                    </label>
                  </div>

                  <div className={`mt-6 rounded-xl border-2 p-4 sm:p-5 transition-all ${
                    errors.creditAuthorization
                      ? 'border-destructive bg-destructive/5'
                      : agreements.creditAuthorization
                        ? 'border-success bg-success/5'
                        : 'border-border bg-card'
                  }`}>
                    <h3 className="text-sm font-bold text-foreground mb-3 uppercase tracking-wide">Credit Authorization</h3>
                    <div className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground space-y-3">
                      <p>
                        I authorize Magwitch LLC and its affiliates to obtain consumer reports and/or investigate my creditworthiness,
                        employment, and other information about me. I understand that this authorization applies to any and all
                        transactions I may apply for and that Magwitch LLC may share this information with its affiliates, partners,
                        and service providers for the purpose of processing this application and servicing any resulting funding.
                      </p>
                      <p>
                        I certify that all information provided in this application is true and complete to the best of my knowledge.
                        I understand that false statements may result in termination of the application and legal action.
                        I consent to the use of electronic signatures and records for this transaction.
                      </p>
                    </div>
                    <label className={`mt-4 flex items-start gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                      errors.creditAuthorization
                        ? 'border-destructive/50 bg-destructive/5'
                        : agreements.creditAuthorization
                          ? 'border-success/50 bg-success/5'
                          : 'border-border bg-background hover:border-primary/50'
                    }`}>
                      <input
                        type="checkbox"
                        checked={agreements.creditAuthorization}
                        onChange={(e) => setAgreements((prev) => ({ ...prev, creditAuthorization: e.target.checked }))}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                      />
                      <span className="text-sm text-foreground">
                        I Acknowledge and Agree to the above Credit Authorization. <span className="text-destructive">*</span>
                      </span>
                    </label>
                  </div>

                  <label className={`mt-4 sm:mt-6 flex items-start gap-3 p-3 sm:p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    errors.consumerReportLift
                      ? 'border-destructive bg-destructive/5'
                      : agreements.consumerReportLift
                        ? 'border-success bg-success/5'
                        : 'border-border bg-card hover:border-primary/50'
                  }`}>
                    <input
                      type="checkbox"
                      checked={agreements.consumerReportLift}
                      onChange={(e) => setAgreements((prev) => ({ ...prev, consumerReportLift: e.target.checked }))}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                    />
                    <span className="text-sm text-foreground">
                      If Consumer Report Account is frozen, request a temporary lift immediately after submission for 24 hours.
                    </span>
                  </label>

                  <div className="mt-6 flex flex-col">
                    {renderDatePicker('agreementDate', "Today's Date", true, agreementDate, setAgreementDate)}
                  </div>

                  <div className={`mt-6 rounded-xl border-2 p-4 sm:p-5 transition-all ${
                    errors.signature
                      ? 'border-destructive bg-destructive/5'
                      : signatureData
                        ? 'border-success bg-success/5'
                        : 'border-border bg-card'
                  }`}>
                    <h3 className="text-sm font-bold text-foreground mb-1 uppercase tracking-wide">Signature</h3>
                    <p className="text-xs text-muted-foreground mb-4">
                      By providing your signature below you acknowledge that you have read the Merchant Agreement and agree to be bound by its terms and conditions.
                    </p>
                    <div className="relative max-w-full">
                      <canvas
                        ref={canvasRef}
                        width={600}
                        height={180}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full max-w-full h-[180px] rounded-xl bg-[#1a1a2e] border border-border cursor-crosshair touch-none"
                      />
                      {!signatureData && (
                        <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs text-muted-foreground/50 pointer-events-none select-none">
                          Sign above
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="mt-3 text-xs text-muted-foreground underline hover:text-destructive transition-colors"
                    >
                      Clear Signature
                    </button>
                    <p className="mt-2 text-[11px] text-muted-foreground/70">
                      This signature must match exactly the applicant name provided above.
                    </p>
                  </div>

                  <div className="mt-7 border-t border-border pt-6">
                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-[15px] font-semibold text-foreground whitespace-nowrap select-none">
                          {captchaA} + {captchaB} =
                        </span>
                        <input
                          type="text"
                          value={captchaAnswer}
                          onChange={(e) => { setCaptchaAnswer(e.target.value); setCaptchaError(false) }}
                          className={`w-20 h-11 text-center text-lg font-bold rounded-xl border-2 outline-none transition-all duration-200 ${
                            captchaError
                              ? 'border-destructive bg-destructive/10'
                              : 'border-border bg-card focus:border-primary focus:ring-2 focus:ring-primary/20'
                          }`}
                          maxLength={4}
                          placeholder="?"
                        />
                        <button
                          type="button"
                          onClick={generateCaptcha}
                          className="ai-btn-secondary text-xs px-3 py-2"
                        >
                          ↻ Refresh
                        </button>
                      </div>
                      {captchaError && (
                        <p className="text-destructive font-medium text-sm">Incorrect answer. Please try again.</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="ai-btn-secondary"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M11 18l-6-6 6-6"></path>
                      </svg>
                      Back
                    </button>
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={handlePreviewPdf}
                        className="ai-btn-secondary w-full sm:w-auto"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                          <polyline points="10 9 9 9 8 9" />
                        </svg>
                        Preview PDF
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="ai-btn-primary w-full sm:w-auto !bg-[#16a34a] hover:!bg-[#15803d] !shadow-lg !shadow-success/20"
                      >
                        {submitting && (
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                        )}
                        {submitting ? 'Submitting...' : 'Submit'}
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h14M13 6l6 6-6 6"></path>
                        </svg>
                      </button>
                    </div>
                  </div>

                  <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground/70 text-center sm:text-left">
                    By submitting, you agree to our{' '}
                    <a href="#" className="text-primary no-underline">Privacy Policy</a> and{' '}
                    <a href="#" className="text-primary no-underline">Terms of Service</a>.
                    We'll only use your details to contact you about your application.
                  </p>
                </>
              )}

              </form>
            </div>
          </div>
        </div>
      </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto w-full max-w-[1300px] px-5 sm:px-8 py-6">
          <div className="flex items-center justify-center">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground/50 uppercase">
              Powered by AI Funding Solutions
            </p>
          </div>
        </div>
      </footer>

      {toast && (
        <div
          className={`fixed top-6 right-6 z-[9999] px-5 py-3.5 rounded-xl text-sm font-semibold text-white shadow-lg transition-all duration-300 animate-slide-up ${
            toast.type === 'success' ? 'bg-success' : 'bg-destructive'
          }`}
        >
          {toast.type === 'success' && '✓ '}{toast.message}
        </div>
      )}
    </div>
  )
}