export default function LoadingScreen({ text = 'Đang tải...' }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_30%,#3a1454_0%,#150823_55%,#080311_100%)]">
      {/* moon */}
      <div className="absolute right-[12%] top-[12%] h-40 w-40 rounded-full bg-[radial-gradient(circle_at_35%_35%,#ffe9ff,#e3aaff_45%,#a25bff_75%,transparent_78%)] opacity-80 blur-[1px]" />
      <div className="absolute right-[12%] top-[12%] h-40 w-40 animate-pulse-glow rounded-full bg-fuchsia-400/20 blur-3xl" />

      {/* petals */}
      {[...Array(14)].map((_, i) => (
        <span
          key={i}
          className="absolute h-2 w-2 rounded-[60%_40%_55%_45%] bg-gradient-to-br from-pink-200 to-fuchsia-500 opacity-70"
          style={{
            left: `${(i * 7.3) % 100}%`,
            animation: `fall ${7 + (i % 5)}s linear ${i * 0.55}s infinite`,
            filter: 'blur(0.3px)',
          }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center px-8 text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-[2rem] border border-fuchsia-300/40 bg-gradient-to-br from-fuchsia-500/30 to-purple-700/40 shadow-[0_0_60px_-6px_rgba(232,120,255,0.75)] backdrop-blur-xl">
          <span className="text-5xl">🌙</span>
        </div>
        <h1 className="font-display text-4xl font-black tracking-tight">
          <span className="bg-gradient-to-r from-fuchsia-300 via-pink-200 to-violet-300 bg-clip-text text-transparent neon-text">
            HỒNG NGUYỆT
          </span>
          <span className="ml-2 bg-gradient-to-r from-amber-200 to-orange-400 bg-clip-text text-transparent">4D</span>
        </h1>
        <p className="mt-2 text-xs uppercase tracking-[0.45em] text-fuchsia-200/60">Thế Giới Anime Mở</p>

        <div className="mt-10 w-64">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-fuchsia-400 to-pink-300"
              style={{ animation: 'loadbar 1.5s ease-in-out infinite' }}
            />
          </div>
          <p className="mt-3 text-xs text-fuchsia-100/60">{text}</p>
        </div>
      </div>

      <style>{`
        @keyframes fall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0 }
          10% { opacity: .8 }
          100% { transform: translateY(110vh) rotate(520deg); opacity: 0 }
        }
        @keyframes loadbar {
          0% { transform: translateX(-100%) }
          100% { transform: translateX(200%) }
        }
      `}</style>
    </div>
  )
}
