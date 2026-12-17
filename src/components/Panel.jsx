import { X } from 'lucide-react'

export default function Panel({ title, subtitle, icon: Icon, onClose, children, wide }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-end justify-center sm:items-center sm:justify-end sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={`glass-panel relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[86vh] sm:rounded-3xl ${
          wide ? 'sm:w-[min(1100px,96vw)]' : 'sm:w-[480px]'
        }`}
        style={{ animation: 'panelIn .28s cubic-bezier(.22,1,.36,1)' }}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          {Icon && (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500/40 to-purple-700/30 text-fuchsia-200">
              <Icon size={17} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-extrabold tracking-wide text-fuchsia-50">{title}</h2>
            {subtitle && <p className="truncate text-[11px] text-fuchsia-100/45">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-fuchsia-100/60 transition hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
      <style>{`@keyframes panelIn{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}`}</style>
    </div>
  )
}
