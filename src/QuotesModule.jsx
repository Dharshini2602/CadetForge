export default function QuotesModule() {
  // Paste your motivational quotes inside this array later
  const CADET_QUOTES = []

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-6">
        <div>
          <span className="inline-block text-[10px] uppercase tracking-widest font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-emerald-400 mb-2">
            Module Parked • Ready for Content
          </span>
          <h2 className="text-xl font-bold">Cadet Motivation &amp; War Cries</h2>
          <p className="text-xs text-slate-400 mt-1">
            Daily mindset anchors, regimental mottos, and officer quotes for your SSB prep.
          </p>
        </div>
      </div>

      {CADET_QUOTES.length === 0 ? (
        <div className="bg-slate-950 border border-dashed border-slate-700 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-800 text-emerald-400 flex items-center justify-center mx-auto mb-3 text-lg font-bold">
            “”
          </div>
          <h3 className="text-sm font-semibold mb-1">Quotes Vault Parked</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            This module is wired into your side panel and dashboard. Share your list of quotes whenever you are ready, and we will populate them here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CADET_QUOTES.map((item, index) => (
            <div key={index} className="bg-slate-950 border border-slate-800 rounded-xl p-5">
              <p className="text-sm italic text-slate-200">"{item.quote}"</p>
              {item.author && (
                <p className="text-xs text-emerald-400 font-medium mt-2">— {item.author}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}