import { useState, useEffect, useCallback, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { fetchSalesforceToken, submitFundingData, submitToBackupApi } from '../store/apiSlice'
import { uploadSignatureToS3 } from '../lib/s3Upload'
import SignatureCanvas from 'react-signature-canvas'
import logo from '@/assets/eaze-logo.png'

const FIELDS = [
  'firstName', 'lastName', 'companyName', 'companyURL', 'cellPhone', 'email',
  'companyAddress', 'city', 'country', 'state', 'zip', 'yearsInBusiness',
  'salesAgents', 'referredBy', 'totalSales2024', 'avgMonthlySales', 'incorporatedState',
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

export default function FundingSignupForm() {
  const dispatch = useDispatch()
  const sigCanvas = useRef(null)
  const [form, setForm] = useState({
    firstName: '', lastName: '', companyName: '', companyURL: '', cellPhone: '',
    email: '', companyAddress: '', city: '', country: 'United States', state: 'ALABAMA',
    zip: '', yearsInBusiness: '', salesAgents: '', referredBy: '',
    totalSales2024: '', avgMonthlySales: '', incorporatedState: '',
  })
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

  const handleChange = (e) => {
    const { id, value } = e.target
    setForm((prev) => ({ ...prev, [id]: value }))
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }))
  }

  const handlePhoneInput = (e) => {
    const digits = e.target.value.replace(/\D/g, '').substring(0, 10)
    let formatted = ''
    if (digits.length > 6) {
      formatted = `(${digits.substring(0, 3)}) ${digits.substring(3, 6)}-${digits.substring(6)}`
    } else if (digits.length > 3) {
      formatted = `(${digits.substring(0, 3)}) ${digits.substring(3)}`
    } else if (digits.length > 0) {
      formatted = `(${digits}`
    }
    setForm((prev) => ({ ...prev, cellPhone: formatted }))
    if (errors.cellPhone) setErrors((prev) => ({ ...prev, cellPhone: '' }))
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

  const validate = () => {
    const newErrors = {}
    FIELDS.forEach((id) => {
      if (!form[id].trim()) newErrors[id] = true
    })
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = true
    if (form.companyURL) {
      let url = form.companyURL
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url
      try { new URL(url) } catch { newErrors.companyURL = true }
    }
    if (form.cellPhone && !/^\(\d{3}\) \d{3}-\d{4}$/.test(form.cellPhone)) newErrors.cellPhone = true

    if (sigCanvas.current && sigCanvas.current.isEmpty()) {
      newErrors.signature = true
    }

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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)

    try {
      const cleanForm = Object.fromEntries(
        Object.entries(form).map(([key, val]) => [
          key,
          typeof val === 'string' ? val.replace(/^[\$,]\s*|,/g, '').trim() : val,
        ])
      )

      let signatureUrl = '';
      if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
        const base64Data = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
        signatureUrl = await uploadSignatureToS3(base64Data);
      }

      const payload = {
        ...cleanForm,
        accountId: form.accountId || '0015w00002PoGAnAAN',
        type: 'FundingIntake',
        signatureData: signatureUrl,
        agreementDate: new Date().toISOString().split('T')[0],
      }

      let submitted = false

      // Try primary API
      try {
        const tokenResult = await dispatch(fetchSalesforceToken())
        if (fetchSalesforceToken.fulfilled.match(tokenResult)) {
          const result = await dispatch(submitFundingData(payload))
          if (submitFundingData.fulfilled.match(result)) {
            submitted = true
          }
        }
      } catch (_) {
        // Primary failed, will try backup
      }

      // Fallback to backup API if primary failed
      if (!submitted) {
        const backupResult = await dispatch(submitToBackupApi(payload))
        if (!submitToBackupApi.fulfilled.match(backupResult)) {
          throw new Error(backupResult.payload || 'Submission failed on both APIs.')
        }
      }

      setToast({ type: 'success', message: 'Application submitted successfully!' })
      setForm({
        firstName: '', lastName: '', companyName: '', companyURL: '', cellPhone: '',
        email: '', companyAddress: '', city: '', country: 'United States', state: 'ALABAMA',
        zip: '', yearsInBusiness: '', salesAgents: '', referredBy: '',
        totalSales2024: '', avgMonthlySales: '', incorporatedState: '',
      })
      if (sigCanvas.current) {
        sigCanvas.current.clear();
      }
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
          {opts.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input
          type={opts.type || 'text'}
          id={id}
          value={form[id]}
          onChange={opts.phone ? handlePhoneInput : handleChange}
          onBlur={opts.currency ? () => handleCurrencyBlur(id) : undefined}
          placeholder={opts.placeholder || ''}
          min={opts.min}
          className={inputClass(id)}
        />
      )}
      {errors[id] && <span className="text-xs text-destructive mt-1">This field is required.</span>}
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-background ai-bg-grid">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8 flex h-16 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="AI Funding Solutions" className="h-14 w-auto" />
          </div>
        </div>
      </header>

      <main className="flex-1 py-16 sm:py-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <span className="ai-eyebrow">
                <span className="ai-live-dot" aria-hidden="true"></span>
                Funding Application
              </span>
              <h1 className="ai-heading mt-5 text-[34px] leading-[1.08] text-foreground sm:text-[44px]">
                The agentic software that{' '}
                <span className="text-primary">qualifies</span>,{' '}
                <span className="text-primary">routes</span>, and{' '}
                <span className="text-primary">funds</span>{' '}
                your leads.
              </h1>
              <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted-foreground">
                We optimize raw lead processing into fully funded deals through autonomous systems.
                Risk-aligned partnerships focused squarely on bottom-line results —{' '}
                <span className="text-foreground font-semibold">we only make money when you do.</span>
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  'AI-powered lead qualification and routing',
                  'End-to-end funding automation',
                  'Transparent, risk-aligned partnership',
                ].map((text) => (
                  <li key={text} className="flex items-start gap-3 text-[15px] text-muted-foreground">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7"></path>
                      </svg>
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-[14px] text-muted-foreground">
                Questions? <a href="mailto:support@eazeconsulting.com" className="font-semibold text-primary no-underline">support@eazeconsulting.com</a>
              </p>
            </div>

            <div className="ai-card p-6 sm:p-8">
              <form onSubmit={handleSubmit} noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderField('firstName', 'First Name', true, { placeholder: 'First Name' })}
                  {renderField('lastName', 'Last Name', true, { placeholder: 'Last Name' })}
                  {renderField('companyName', 'Company Name', true, { placeholder: 'Company Name' })}
                  {renderField('companyURL', 'Company URL', true, { type: 'url', placeholder: 'https://company.com' })}
                  {renderField('cellPhone', 'Cell Phone', true, { phone: true, placeholder: '(xxx) xxx-xxxx' })}
                  {renderField('email', 'Email', true, { type: 'email', placeholder: 'you@company.com' })}
                </div>

                <div className="mt-5">
                  {renderField('companyAddress', 'Company Address', true, { placeholder: 'Street address' })}
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {renderField('city', 'City', true, { placeholder: 'City' })}
                  {renderField('country', 'Country', true)}
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-3">
                  {renderField('state', 'State', true, { type: 'select', options: US_STATES })}
                  {renderField('zip', 'Zip Code', true, { placeholder: 'Zip' })}
                  {renderField('incorporatedState', 'Incorporated In', true, { type: 'select', options: US_STATES })}
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-3">
                  {renderField('yearsInBusiness', 'Years in Business', true, { placeholder: '0' })}
                  {renderField('salesAgents', 'Sales Agents', true, { type: 'number', placeholder: '0', min: 0 })}
                  {renderField('referredBy', 'Referred By', true, { placeholder: 'Name' })}
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {renderField('totalSales2024', 'Total Sales from Last Tax Year', true, { currency: true, placeholder: '$ 0.00' })}
                  {renderField('avgMonthlySales', 'Averages Monthly Sales', true, { currency: true, placeholder: '$ 0.00' })}
                </div>

                <div className="mt-5">
                  <label className="ai-label">
                    Signature <span className="text-destructive ml-0.5">*</span>
                  </label>
                  <div className={`mt-1 border-2 rounded-xl bg-card overflow-hidden ${errors.signature ? 'border-destructive ring-2 ring-destructive/20' : 'border-border'}`}>
                    <SignatureCanvas
                      ref={sigCanvas}
                      canvasProps={{ className: 'w-full h-40', style: { width: '100%', height: '100%' } }}
                      onBegin={() => setErrors((prev) => ({ ...prev, signature: false }))}
                    />
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    {errors.signature ? (
                      <span className="text-xs text-destructive">Signature is required.</span>
                    ) : <span />}
                    <button
                      type="button"
                      onClick={() => sigCanvas.current && sigCanvas.current.clear()}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Clear Signature
                    </button>
                  </div>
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="ai-btn-primary mt-6 w-full sm:w-auto"
                >
                  {submitting && (
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {submitting ? 'Submitting...' : 'Submit Application'}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6"></path>
                  </svg>
                </button>

                <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground/70">
                  By submitting, you agree to our{' '}
                  <a href="#" className="text-primary no-underline">Privacy Policy</a> and{' '}
                  <a href="#" className="text-primary no-underline">Terms of Service</a>.
                  We'll only use your details to contact you about your application.
                </p>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8 py-6">
          <div className="flex items-center justify-center">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground/50 uppercase">
              Powered by Eazepay + Aurean AI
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
