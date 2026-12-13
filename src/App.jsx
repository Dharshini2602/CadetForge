import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import WatSimulator from './WatSimulator'
import SrtSimulator from './SrtSimulator'
import PpdtSimulator from './PpdtSimulator'
import InterviewAndFitness from './InterviewAndFitness'

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [activeTab, setActiveTab] = useState('piq')

  // false = Dark Theme (Toggle OFF), true = Light Theme (Toggle ON)
  const [isLight, setIsLight] = useState(
    () => localStorage.getItem('cf-theme') === 'light'
  )

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark')
    localStorage.setItem('cf-theme', isLight ? 'light' : 'dark')
  }, [isLight])

  // Digital PIQ state
  const [piq, setPiq] = useState({
    full_name: '',
    target_entry: 'CDS (OTA)',
    education: '',
    family_background: '',
    hobbies: '',
    achievements: ''
  })
  const [status, setStatus] = useState('')

  // 1. Check if a user is already logged in
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // 2. Load saved PIQ whenever the user logs in
  useEffect(() => {
    if (session) fetchPiq()
  }, [session])

  async function fetchPiq() {
    const { data } = await supabase
      .from('piq_forms')
      .select('*')
      .eq('user_id', session.user.id)
      .single()

    if (data) {
      setPiq({
        full_name: data.full_name || '',
        target_entry: data.target_entry || 'CDS (OTA)',
        education: data.education || '',
        family_background: data.family_background || '',
        hobbies: data.hobbies || '',
        achievements: data.achievements || ''
      })
    }
  }

  // 3. Handle Sign Up & Login
  async function handleSignUp(e) {
    e.preventDefault()
    setAuthMessage('Creating account...')
    const { error } = await supabase.auth.signUp({ email, password })
    setAuthMessage(error ? error.message : 'Account created! You are logged in.')
  }

  async function handleLogin(e) {
    e.preventDefault()
    setAuthMessage('Logging in...')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthMessage(error.message)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  // 4. Save Digital PIQ to Supabase
  async function handleSavePiq(e) {
    e.preventDefault()
    setStatus('Saving...')
    const { error } = await supabase.from('piq_forms').upsert(
      {
        user_id: session.user.id,
        ...piq,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id' }
    )

    setStatus(error ? `Error: ${error.message}` : 'PIQ saved to database!')
  }

  // SCREEN 1: Login / Sign Up
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-xl">
          <h1 className="text-2xl font-bold tracking-wide text-emerald-400">CADETFORGE</h1>
          <p className="text-sm text-slate-400 mt-1 mb-6">Indian Army SSB Preparation &amp; Readiness Suite</p>

          <form className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aspirant@example.com"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleLogin}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 rounded-lg text-sm transition"
              >
                Login
              </button>
              <button
                onClick={handleSignUp}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium py-2 rounded-lg text-sm transition"
              >
                Sign Up
              </button>
            </div>
            {authMessage && <p className="text-xs text-emerald-400 text-center pt-2">{authMessage}</p>}
          </form>
        </div>
      </div>
    )
  }

  // SCREEN 2: Logged-in Dashboard
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-3xl mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-8">
          <div>
            <h1 className="text-xl font-bold tracking-wide text-emerald-400">CADETFORGE</h1>
            <p className="text-xs text-slate-400">Logged in as {session.user.email}</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsLight((prev) => !prev)}
              className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-md text-xs text-slate-300 hover:border-slate-700 transition"
              title="Toggle between Dark Theme and Light Theme"
            >
              <span>{isLight ? 'Light Theme' : 'Dark Theme'}</span>
              <span
                className={`w-8 h-4 flex items-center rounded-full p-0.5 transition-colors ${
                  isLight ? 'bg-emerald-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`cf-toggle-knob w-3 h-3 rounded-full shadow transform transition-transform ${
                    isLight ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>

            <button
              onClick={handleLogout}
              className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md text-slate-300"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab('piq')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'piq'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Digital PIQ
          </button>
          <button
            onClick={() => setActiveTab('wat')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'wat'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            WAT Simulator
          </button>
          <button
            onClick={() => setActiveTab('srt')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'srt'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            SRT Simulator
          </button>
          <button
            onClick={() => setActiveTab('ppdt')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'ppdt'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            PP&amp;DT / TAT
          </button>
          <button
            onClick={() => setActiveTab('interview')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'interview'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Interview &amp; Fitness
          </button>
        </div>

        {/* Active Tab Content */}
        {activeTab === 'piq' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-1">Digital PIQ (Personal Information Questionnaire)</h2>
            <p className="text-xs text-slate-400 mb-6">
              Your PIQ is the foundation for your SSB Personal Interview and Psychological Tests.
            </p>

            <form onSubmit={handleSavePiq} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={piq.full_name}
                    onChange={(e) => setPiq({ ...piq, full_name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Target Entry</label>
                  <select
                    value={piq.target_entry}
                    onChange={(e) => setPiq({ ...piq, target_entry: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  >
                    <option>CDS (OTA)</option>
                    <option>CDS (IMA)</option>
                    <option>SSC Tech</option>
                    <option>NDA</option>
                    <option>NCC Special Entry</option>
                    <option>TGC</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Education &amp; Stream</label>
                <input
                  type="text"
                  placeholder="e.g., B.E. Computer Science, 2nd Year"
                  value={piq.education}
                  onChange={(e) => setPiq({ ...piq, education: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Hobbies &amp; Interests</label>
                <input
                  type="text"
                  placeholder="e.g., Running, Coding, Defence Affairs"
                  value={piq.hobbies}
                  onChange={(e) => setPiq({ ...piq, hobbies: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Achievements / Positions of Responsibility</label>
                <textarea
                  rows="3"
                  placeholder="e.g., Hackathon Team Lead, Sports Captain, NCC..."
                  value={piq.achievements}
                  onChange={(e) => setPiq({ ...piq, achievements: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm transition"
                >
                  Save PIQ
                </button>
                {status && <span className="text-xs text-emerald-400">{status}</span>}
              </div>
            </form>
          </div>
        )}

        {activeTab === 'wat' && <WatSimulator userId={session.user.id} />}
        {activeTab === 'srt' && <SrtSimulator userId={session.user.id} />}
        {activeTab === 'ppdt' && <PpdtSimulator userId={session.user.id} />}
        {activeTab === 'interview' && <InterviewAndFitness userId={session.user.id} piq={piq} />}
      </div>
    </div>
  )
}