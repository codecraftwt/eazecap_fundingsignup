import { Routes, Route } from 'react-router-dom'
import FundingSignupForm from './components/FundingSignupForm'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<FundingSignupForm />} />
    </Routes>
  )
}
