import { Routes, Route } from 'react-router-dom'
import FundingSignupForm from './components/FundingSignupForm'
import FundingSignupWizard from './components/FundingSignupWizard'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<FundingSignupForm />} />
      <Route path="/ai-funding" element={<FundingSignupWizard />} />
    </Routes>
  )
}
