import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import logo from '@/assets/eaze-logo.png'

const API_URL = import.meta.env.VITE_SF_API_URL || 'https://eazeconsulting.my.salesforce.com/services/apexrest/salesforce/mainapplication/api/fundingdata'
const API_TOKEN_URL = import.meta.env.VITE_API_TOKEN_URL
const SF_CLIENT_ID = import.meta.env.VITE_SF_CLIENT_ID
const SF_CLIENT_SECRET = import.meta.env.VITE_SF_CLIENT_SECRET
const SF_INSTANCE = import.meta.env.VITE_API_URL || 'https://eazeconsulting.my.salesforce.com'

const FIELDS = [
  'firstName', 'lastName', 'companyName', 'companyURL', 'cellPhone', 'email',
  'companyAddress', 'city', 'country', 'state', 'zip', 'yearsInBusiness',
  'salesAgents', 'referredBy', 'totalSales2024', 'avgMonthlySales', 'incorporatedState',
]

export default function FundingSignupForm() {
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
  const [cookieAccepted, setCookieAccepted] = useState(false)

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

  const fetchToken = async () => {
    if (!API_TOKEN_URL || !SF_CLIENT_ID || !SF_CLIENT_SECRET) return null
    try {
      const res = await axios.post(`${API_TOKEN_URL}api/token`, {
        SF_INSTANCE: SF_INSTANCE,
        CLIENT_ID: SF_CLIENT_ID,
        CLIENT_SECRET: SF_CLIENT_SECRET,
      })
      return res.data.access_token
    } catch {
      return null
    }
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
      const payload = {
        ...cleanForm,
        accountId: form.accountId || '0015w00002PoGAnAAN',
        type: 'FundingIntake',
      }

      const headers = { 'Content-Type': 'application/json' }
      const token = await fetchToken()
      if (token) headers['Authorization'] = `Bearer ${token}`

      await axios.post(API_URL, payload, { headers })

      setToast({ type: 'success', message: 'Application submitted successfully!' })
      setForm({
        firstName: '', lastName: '', companyName: '', companyURL: '', cellPhone: '',
        email: '', companyAddress: '', city: '', country: 'United States', state: 'ALABAMA',
        zip: '', yearsInBusiness: '', salesAgents: '', referredBy: '',
        totalSales2024: '', avgMonthlySales: '', incorporatedState: '',
      })
      generateCaptcha()
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Submission failed. Please try again.'
      setToast({ type: 'error', message: msg })
    } finally {
      setSubmitting(false)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const renderField = (id, label, required, opts = {}) => {
    const hasError = errors[id]
    const baseClass = `w-full h-12 px-4 py-3 text-base rounded-xl border transition-all duration-200 bg-card
      ${hasError ? 'border-destructive ring-2 ring-destructive/10' : 'border-border'}
      focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none
      placeholder:text-muted-foreground/60`

    return (
      <div className="form-group flex flex-col flex-1">
        <label htmlFor={id} className="text-xs sm:text-sm font-semibold text-navy-800 mb-1.5">
          {label} {required && <span className="text-destructive ml-0.5">*</span>}
        </label>
        {opts.type === 'select' ? (
          <select id={id} value={form[id]} onChange={handleChange} className={`${baseClass} appearance-none`}>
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
            className={baseClass}
          />
        )}
        {hasError && <span className="text-xs text-destructive mt-1">This field is required.</span>}
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" style={{
      backgroundImage: `url("https://images.unsplash.com/photo-1696360088582-d77f026a410b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wyNzQ4Mjd8MHwxfHNlYXJjaHwyN3x8cGxhaW4lMjBkaXJ0eSUyMHdoaXRlJTIwYmFja2dyb3VuZHxlbnwwfHx8fDE3NTE1MjMwNTJ8MA&ixlib=rb-4.1.0&q=80&w=1080")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed',
    }}>
      {/* HEADER */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 px-6 sm:px-9 py-3 flex items-center">
        <img src={logo} alt="EAZE Consulting" className="h-10 w-auto" />
      </header>

      {/* MAIN */}
      <main className="flex-1 px-4 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-center mb-4" style={{
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            fontSize: '36px',
            lineHeight: '47px',
            color: 'rgb(0, 0, 53)',
          }}>
            Welcome to EAZE Consulting — We're Delighted to Have You Here!
          </h1>
          <p className="text-center max-w-2xl mx-auto mb-10" style={{
            fontFamily: 'Poppins-Regular, Poppins, sans-serif',
            fontWeight: 400,
            fontSize: '20px',
            lineHeight: '28px',
            color: 'rgb(0, 0, 53)',
          }}>
            Thank you for taking the next step with us. Please complete the brief application below to provide your
            company information so we can guide you through the next steps. We're committed to helping you move
            forward on the path to funding success.
          </p>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-white/20 shadow-2xl p-8 sm:p-12">

          <form onSubmit={handleSubmit} noValidate>
            {/* Row 1 */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-4">
              {renderField('firstName', 'First Name', true, { placeholder: 'First Name' })}
              {renderField('lastName', 'Last Name', true, { placeholder: 'Last Name' })}
            </div>

            {/* Row 2 */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-4">
              {renderField('companyName', 'Company Name', true, { placeholder: 'Company Name' })}
              {renderField('companyURL', 'Company URL', true, { type: 'url', placeholder: 'Company URL' })}
            </div>

            {/* Row 3 */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-4">
              {renderField('cellPhone', 'Cell Phone', true, { phone: true, placeholder: '(xxx) xxx-xxxx' })}
              {renderField('email', 'Email', true, { type: 'email', placeholder: 'Email' })}
            </div>

            {/* Row 4 */}
            <div className="mb-4">
              {renderField('companyAddress', 'Company Address', true, { placeholder: 'Company Address' })}
            </div>

            {/* Row 5 - Address */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-4">
              {renderField('city', 'City', true, { placeholder: 'City' })}
              {renderField('country', 'Country', true)}
            </div>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-4">
              {renderField('state', 'State', true)}
              {renderField('zip', 'Zip', true, { placeholder: 'Zip' })}
            </div>

            {/* Row 6 */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-4">
              {renderField('yearsInBusiness', 'How long have you been in business?', true, { placeholder: 'No of Years' })}
              {renderField('salesAgents', 'How many Sales Agents do you have?', true, { type: 'number', placeholder: 'No of Agents', min: 0 })}
              {renderField('referredBy', 'Who were you referred by?', true, { placeholder: 'Referred by' })}
            </div>

            {/* Row 7 */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 mb-6">
              {renderField('totalSales2024', 'What was your total sales for 2024?', true, { currency: true, placeholder: '$ 0.00' })}
              {renderField('avgMonthlySales', 'Average monthly sales volume in 2024?', true, { currency: true, placeholder: '$ 0.00' })}
              {renderField('incorporatedState', 'What state is your business incorporated in?', true, { placeholder: 'State' })}
            </div>

            {/* CAPTCHA */}
            <div className="border-t border-navy-100 pt-6 mt-2">
            <div className="flex justify-center mb-5">
              <div className="inline-flex items-center gap-4 border-2 border-navy-200/60 rounded-2xl px-6 py-4 bg-navy-50/80 shadow-sm">
                <span className="text-lg font-bold text-navy-800 whitespace-nowrap select-none">
                  {captchaA} + {captchaB} =
                </span>
                <input
                  type="text"
                  value={captchaAnswer}
                  onChange={(e) => { setCaptchaAnswer(e.target.value); setCaptchaError(false) }}
                  className={`w-20 h-11 text-center text-lg font-bold border-2 rounded-xl outline-none transition-all duration-200 ${
                    captchaError
                      ? 'border-destructive bg-red-50'
                      : 'border-navy-200 bg-white focus:border-primary focus:ring-2 focus:ring-primary/10'
                  }`}
                  maxLength={4}
                  placeholder="?"
                />
                <button
                  type="button"
                  onClick={generateCaptcha}
                  className="bg-navy-800 hover:bg-navy-700 text-white font-semibold text-sm rounded-xl px-5 py-2.5 transition-all duration-200 active:scale-95"
                >
                  ↻ Refresh
                </button>
              </div>
            </div>
            {captchaError && (
              <p className="text-center text-destructive font-medium text-sm -mt-3 mb-5">Incorrect answer. Please try again.</p>
            )}
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-14 bg-gradient-to-r from-navy-800 to-navy-700 text-white rounded-xl text-base font-bold tracking-wide cursor-pointer transition-all duration-200 hover:from-navy-700 hover:to-navy-600 hover:shadow-lg hover:shadow-navy-800/20 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:scale-100 flex items-center justify-center gap-3"
            >
              {submitting && (
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
        </div>
      </main>

      {/* COOKIE BANNER */}
      {!cookieAccepted && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-5 sm:px-7 py-3 flex flex-col sm:flex-row items-center justify-center gap-3 text-xs text-gray-600 z-50">
          <span>
            This website uses cookies to improve your experience. We'll assume you're ok with this, but you can
            opt-out if you wish. <a href="#" className="text-green-500 no-underline">Cookie settings</a>
          </span>
          <button
            onClick={() => setCookieAccepted(true)}
            className="bg-navy-800 text-white border-none rounded-lg px-4 py-2 text-xs font-bold cursor-pointer tracking-wide whitespace-nowrap"
          >
            ACCEPT
          </button>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[9999] px-5 py-3.5 rounded-xl text-sm font-semibold text-white shadow-lg transition-all duration-300 animate-slide-up ${
            toast.type === 'success' ? 'bg-green-700' : 'bg-destructive'
          }`}
        >
          {toast.type === 'success' && '✓ '}{toast.message}
        </div>
      )}
    </div>
  )
}
