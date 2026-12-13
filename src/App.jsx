import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import WatSimulator from './WatSimulator'
import SrtSimulator from './SrtSimulator'
import PpdtSimulator from './PpdtSimulator'
import InterviewAndFitness from './InterviewAndFitness'
import QuotesModule from './QuotesModule'

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')

  // Default to the new Command Dashboard
  const [activeTab, setActiveTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // false = Olive Dark Theme (Toggle OFF), true = Olive Light Theme (Toggle ON)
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

  // Live Progress & Status Metrics from Supabase
  const [progressStats, setProgressStats] = useState({
    watCount: 0,
    srtCount: 0,
    ppdtCount: 0,
    fitnessCount: 0,
    latestRun: 'Not logged'
  })

  // 1. Check auth session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // 2. Load saved PIQ & Progress metrics on login or tab switch
  useEffect(() => {
    if (session) {
      fetchPiq()
      fetchProgressStats()
    }
  }, [session, activeTab])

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

  async function fetchProgressStats() {
    const { data } = await supabase
      .from('test_attempts')
      .select('test_type, responses, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    if (data) {
      const watCount = data.filter((d) => d.test_type === 'WAT').length
      const srtCount = data.filter((d) => d.test_type === 'SRT').length
      const ppdtCount = data.filter((d) => d.test_type === 'PPDT').length
      const fitnessLogs = data.filter((d) => d.test_type === 'FITNESS')
      const latestRun = fitnessLogs[0]?.responses?.[0]?.run_2_4km || 'Not logged'

      setProgressStats({
        watCount,
        srtCount,
        ppdtCount,
        fitnessCount: fitnessLogs.length,
        latestRun
      })
    }
  }

  // 3. Auth Handlers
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

  // 4. Save Digital PIQ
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

  // Calculated Readiness Metrics for Dashboard
  const piqFields = [piq.full_name, piq.target_entry, piq.education, piq.hobbies, piq.achievements]
  const filledPiqCount = piqFields.filter((f) => f && f.trim().length > 0).length
  const piqPercent = Math.round((filledPiqCount / piqFields.length) * 100)
  const totalPsychDrills = progressStats.watCount + progressStats.srtCount + progressStats.ppdtCount
  const overallReadiness = Math.min(
    100,
    Math.round(piqPercent * 0.4 + Math.min(totalPsychDrills * 10, 40) + Math.min(progressStats.fitnessCount * 10, 20))
  )

  const cadetTitle = piq.full_name?.trim()
    ? `CADET ${piq.full_name.trim().toUpperCase()}`
    : 'ASPIRANT'

  // =========================================================
  // SCREEN 1: Glassmorphic Welcome / Login Screen (Leafora Style)
  // =========================================================
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 relative flex items-center justify-center p-4 overflow-hidden">
        {/* Background Parade Image with Olive Vignette */}
        <img
          src="/discipline-wins.jpg"
          alt="Discipline Wins Always"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d120d]/80 via-[#0d120d]/75 to-[#0d120d]" />

        {/* Frosted Glass Auth Card */}
        <div className="relative z-10 w-full max-w-md bg-slate-900/85 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto mb-3 font-bold tracking-wider">
              CF
            </div>
            <h1 className="text-3xl font-bold tracking-wide text-slate-100">CadetForge</h1>
            <p className="text-xs text-emerald-400 uppercase tracking-widest mt-1">
              Discipline Wins Always
            </p>
            <p className="text-xs text-slate-400 mt-2">
              Indian Army SSB Psychological, Interview &amp; Physical Readiness
            </p>
          </div>

          <form className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                Cadet Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aspirant@example.com"
                className="w-full bg-slate-950/90 border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full bg-slate-950/90 border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                onClick={handleLogin}
                className="w-full cf-pill-btn font-semibold py-3 rounded-full text-sm transition flex items-center justify-center gap-2 shadow-md hover:opacity-95"
              >
                <span>Enter Command</span>
                <span>→</span>
              </button>
              <button
                onClick={handleSignUp}
                className="w-full bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-medium py-2.5 rounded-full text-xs border border-slate-700 transition"
              >
                New Aspirant? Create Account
              </button>
            </div>
            {authMessage && <p className="text-xs text-emerald-400 text-center pt-2">{authMessage}</p>}
          </form>
        </div>
      </div>
    )
  }

  // Navigation items for the Side Panel
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', tag: 'HOME', icon: '⌂' },
    { id: 'piq', label: 'Digital PIQ', tag: `${piqPercent}%`, icon: '◈' },
    { id: 'wat', label: 'WAT Simulator', tag: `${progressStats.watCount}`, icon: '✎' },
    { id: 'srt', label: 'SRT Simulator', tag: `${progressStats.srtCount}`, icon: '⚡' },
    { id: 'ppdt', label: 'PP&DT / TAT', tag: `${progressStats.ppdtCount}`, icon: '▣' },
    { id: 'interview', label: 'Interview & Fitness', tag: `${progressStats.fitnessCount}`, icon: '★' },
    { id: 'quotes', label: 'Motivational Quotes', tag: 'PARKED', icon: '❝' }
  ]

  function selectTab(id) {
    setActiveTab(id)
    setSidebarOpen(false)
  }

  // =========================================================
  // SCREEN 2: Side-Panel Dashboard & SSB Modules
  // =========================================================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
        />
      )}

      {/* =====================================================
          LEFT SIDE PANEL NAVIGATION
          ===================================================== */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-slate-900 border-r border-slate-800 flex flex-col justify-between p-5 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="flex items-center justify-between pb-5 mb-5 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow">
                CF
              </div>
              <div>
                <h1 className="text-base font-bold tracking-wider text-emerald-400">CADETFORGE</h1>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">
                  {piq.target_entry || 'SSB Command'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white text-sm px-2 py-1"
            >
              ✕
            </button>
          </div>

          {/* Side Panel Nav Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-sm opacity-90">{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-black/20 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {item.tag}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom Controls in Side Panel: Theme Switch + Sign Out */}
        <div className="pt-5 border-t border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => setIsLight((prev) => !prev)}
            className="w-full flex items-center justify-between bg-slate-950 border border-slate-800 px-3.5 py-2.5 rounded-xl text-xs text-slate-300 hover:border-slate-700 transition"
          >
            <span>{isLight ? 'Light Olive' : 'Dark Olive'}</span>
            <span
              className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                isLight ? 'bg-emerald-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`cf-toggle-knob w-4 h-4 rounded-full shadow transform transition-transform ${
                  isLight ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] text-slate-400 truncate max-w-[145px]">
              {session.user.email}
            </span>
            <button
              onClick={handleLogout}
              className="text-xs text-rose-400 hover:underline font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* =====================================================
          MAIN WORKSPACE AREA
          ===================================================== */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-5xl mx-auto">
        {/* Top Mobile Bar + Cadet Greeting */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-sm text-slate-200"
              aria-label="Open Navigation"
            >
              ☰
            </button>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-emerald-400 font-semibold">
                {piq.target_entry} • Readiness Status: {overallReadiness >= 70 ? 'Combat Ready' : 'In Training'}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
                HELLO, {cadetTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-full text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">Overall Progress:</span>
            <strong className="text-emerald-400">{overallReadiness}%</strong>
          </div>
        </header>

        {/* =====================================================
            TAB 0: COMMAND DASHBOARD (Hero Card + Progress + Modules)
            ===================================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Hero Banner Card (Leafora Layout + "Discipline wins Always" Image) */}
            <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-lg">
              <div className="md:col-span-7 space-y-4 z-10">
                <span className="inline-block text-[10px] uppercase tracking-widest font-semibold px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-emerald-400">
                  Daily Officer Standard
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Discipline Wins <span className="text-emerald-400">Always.</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Consistency in your daily WAT, SRT, PP&amp;DT, and morning physicals builds the Officer Like Qualities (OLQs) assessors look for across all 5 days of SSB.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    onClick={() => setActiveTab('wat')}
                    className="cf-pill-btn px-5 py-2.5 rounded-full text-xs font-semibold transition flex items-center gap-2 shadow hover:opacity-90"
                  >
                    <span>Start Daily Drill</span>
                    <span>→</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('piq')}
                    className="bg-slate-950 hover:bg-slate-800 border border-slate-800 px-4 py-2.5 rounded-full text-xs font-medium text-slate-200 transition"
                  >
                    Update PIQ ({piqPercent}%)
                  </button>
                </div>
              </div>

              {/* Right-hand Hero Visual: "Discipline wins Always" */}
              <div className="md:col-span-5">
                <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 aspect-[4/3] shadow-inner">
                  <img
                    src="/discipline-wins.jpg"
                    alt="Discipline wins Always"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                    <span className="text-[11px] font-semibold tracking-wider uppercase text-white/90">
                      Academy Parade Standard
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Cadet Progress & Status Telemetry Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">PIQ Dossier</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">{piqPercent}%</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {piqPercent === 100 ? 'Ready for IO' : `${5 - filledPiqCount} fields pending`}
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Psych Drills</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">{totalPsychDrills}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {progressStats.watCount} WAT • {progressStats.srtCount} SRT • {progressStats.ppdtCount} PP&amp;DT
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Physical Logs</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">{progressStats.fitnessCount}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  2.4km: {progressStats.latestRun}
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Cadet Status</p>
                <p className="text-lg font-bold text-emerald-400 mt-1.5">
                  {totalPsychDrills >= 5 ? 'Recommended Pace' : 'Building Base'}
                </p>
                <div className="w-full bg-slate-950 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full rounded-full transition-all"
                    style={{ width: `${overallReadiness}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Quick-Launch Training Modules Grid */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Training Modules
                </h3>
                <span className="text-xs text-slate-400">Select a station</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <button
                  onClick={() => setActiveTab('wat')}
                  className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl p-5 transition group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">WAT</span>
                    <span className="text-xs text-slate-400 group-hover:translate-x-1 transition">→</span>
                  </div>
                  <p className="text-sm font-semibold">Word Association Test</p>
                  <p className="text-xs text-slate-400 mt-1">15-second rapid response drill</p>
                </button>

                <button
                  onClick={() => setActiveTab('srt')}
                  className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl p-5 transition group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">SRT</span>
                    <span className="text-xs text-slate-400 group-hover:translate-x-1 transition">→</span>
                  </div>
                  <p className="text-sm font-semibold">Situation Reaction Test</p>
                  <p className="text-xs text-slate-400 mt-1">15 real-life officer dilemmas</p>
                </button>

                <button
                  onClick={() => setActiveTab('ppdt')}
                  className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl p-5 transition group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">PP&amp;DT</span>
                    <span className="text-xs text-slate-400 group-hover:translate-x-1 transition">→</span>
                  </div>
                  <p className="text-sm font-semibold">Picture Perception &amp; TAT</p>
                  <p className="text-xs text-slate-400 mt-1">30s observation + 4m story</p>
                </button>

                <button
                  onClick={() => setActiveTab('interview')}
                  className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl p-5 transition group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">IO &amp; GTO</span>
                    <span className="text-xs text-slate-400 group-hover:translate-x-1 transition">→</span>
                  </div>
                  <p className="text-sm font-semibold">Interview &amp; Fitness</p>
                  <p className="text-xs text-slate-400 mt-1">PIQ question bank &amp; run tracker</p>
                </button>

                <button
                  onClick={() => setActiveTab('quotes')}
                  className="text-left bg-slate-900 hover:bg-slate-800 border border-dashed border-slate-700 rounded-2xl p-5 transition group sm:col-span-2 lg:col-span-2"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-950 text-emerald-400">
                      Parked Module
                    </span>
                    <span className="text-xs text-slate-400 group-hover:translate-x-1 transition">Open →</span>
                  </div>
                  <p className="text-sm font-semibold">Motivational Quotes &amp; War Cries</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Reserved space for your personal officer motivation quotes.
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================
            TAB 1: DIGITAL PIQ
            ===================================================== */}
        {activeTab === 'piq' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold mb-1">Digital PIQ (Personal Information Questionnaire)</h2>
            <p className="text-xs text-slate-400 mb-6">
              Saving your Full Name updates your greeting on the Dashboard automatically.
            </p>

            <form onSubmit={handleSavePiq} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={piq.full_name}
                    onChange={(e) => setPiq({ ...piq, full_name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Target Entry</label>
                  <select
                    value={piq.target_entry}
                    onChange={(e) => setPiq({ ...piq, target_entry: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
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
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Hobbies &amp; Interests</label>
                <input
                  type="text"
                  placeholder="e.g., Running, Coding, Defence Affairs"
                  value={piq.hobbies}
                  onChange={(e) => setPiq({ ...piq, hobbies: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Achievements / Positions of Responsibility</label>
                <textarea
                  rows="3"
                  placeholder="e.g., Hackathon Team Lead, Sports Captain, NCC..."
                  value={piq.achievements}
                  onChange={(e) => setPiq({ ...piq, achievements: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-xl text-sm transition"
                >
                  Save PIQ
                </button>
                {status && <span className="text-xs text-emerald-400">{status}</span>}
              </div>
            </form>
          </div>
        )}

        {/* =====================================================
            OTHER SIMULATOR TABS
            ===================================================== */}
        {activeTab === 'wat' && <WatSimulator userId={session.user.id} />}
        {activeTab === 'srt' && <SrtSimulator userId={session.user.id} />}
        {activeTab === 'ppdt' && <PpdtSimulator userId={session.user.id} />}
        {activeTab === 'interview' && <InterviewAndFitness userId={session.user.id} piq={piq} />}
        {activeTab === 'quotes' && <QuotesModule />}
      </main>
    </div>
  )
}