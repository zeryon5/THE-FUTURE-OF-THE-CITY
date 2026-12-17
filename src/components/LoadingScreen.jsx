export default function LoadingScreen({ text = 'Đang tải thế giới...' }) {
  return (
    <div className="tfc-loading fixed inset-0 z-[90] flex items-center justify-center overflow-hidden text-white">
      <div className="tfc-loading-stars" aria-hidden="true">
        {[...Array(34)].map((_, i) => (
          <i key={i} style={{ left: `${(i * 37.17) % 100}%`, top: `${(i * 19.31) % 100}%`, animationDelay: `${(i % 8) * -.7}s`, animationDuration: `${4 + (i % 5)}s` }} />
        ))}
      </div>
      <div className="tfc-loading-planet" aria-hidden="true" />
      <div className="tfc-loading-orbit" aria-hidden="true" />
      <div className="tfc-loading-city" aria-hidden="true">
        {[...Array(28)].map((_, i) => (
          <span key={i} style={{ '--h': `${38 + ((i * 17) % 92)}px`, '--w': `${17 + (i % 4) * 9}px` }}>
            {[...Array(8)].map((__, j) => <i key={j} />)}
          </span>
        ))}
      </div>
      <div className="tfc-loading-water" aria-hidden="true" />
      <div className="tfc-loading-content relative z-10 flex w-full flex-col items-center px-6 text-center">
        <div className="tfc-loading-emblem mb-6 flex items-center justify-center">☾</div>
        <p className="tfc-loading-kicker">WELCOME TO THE OPEN WORLD</p>
        <h1 className="tfc-loading-title">THE FUTURE <b>OF THE CITY</b></h1>
        <p className="tfc-loading-subtitle">A LIVING OPEN WORLD</p>
        <div className="tfc-loading-progress mt-14 w-[min(430px,72vw)]">
          <div><span /></div>
          <p>{text}</p>
        </div>
      </div>
      <style>{`
        .tfc-loading { isolation:isolate; background:radial-gradient(ellipse at 50% 25%,#42105f 0%,#19082f 46%,#070311 100%); }
        .tfc-loading-stars { position:absolute; inset:0; z-index:-1; overflow:hidden; }
        .tfc-loading-stars i { position:absolute; width:4px; height:4px; border-radius:50%; background:#f3a7ff; box-shadow:0 0 12px 3px #c64bff; animation:tfc-twinkle 5s ease-in-out infinite alternate; }
        .tfc-loading-planet { position:absolute; width:clamp(130px,18vw,270px); aspect-ratio:1; border-radius:50%; right:12%; top:12%; background:radial-gradient(circle at 32% 28%,#f6d9ff,#c783f5 45%,#8b42cf 76%,#3b145e); box-shadow:0 0 35px #d47bff,0 0 110px #8c27d7; opacity:.88; }
        .tfc-loading-orbit { position:absolute; width:clamp(190px,25vw,360px); aspect-ratio:1; top:9%; right:7%; border:1px solid rgba(233,153,255,.22); border-radius:50%; transform:rotate(-25deg) scaleY(.3); }
        .tfc-loading-content { transform:translateY(-2vh); }
        .tfc-loading-emblem { width:86px;height:86px;border-radius:27px;border:1px solid rgba(226,153,255,.5);background:linear-gradient(145deg,rgba(146,44,190,.45),rgba(65,20,104,.8));box-shadow:0 0 45px rgba(210,90,255,.55);color:#ffd72e;font-size:64px;line-height:1; }
        .tfc-loading-kicker { color:#e6b7ff;letter-spacing:.34em;font-size:10px;font-weight:700;margin-bottom:10px; }
        .tfc-loading-title { color:#f5d7ff;font-size:clamp(25px,5vw,58px);font-weight:1000;letter-spacing:-.04em;text-shadow:0 0 10px #d45cff,0 0 35px #a32cff; }
        .tfc-loading-title b { color:#ffd36b; }
        .tfc-loading-subtitle { margin-top:13px;color:#d9b8e8;font-size:clamp(10px,1.3vw,15px);letter-spacing:.48em; }
        .tfc-loading-progress > div { height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;box-shadow:inset 0 0 8px #090313; }
        .tfc-loading-progress > div span { display:block;width:34%;height:100%;border-radius:99px;background:linear-gradient(90deg,#b438ed,#ff8ce9,#ffd1fa);box-shadow:0 0 14px #e45dff;animation:tfc-load 2s ease-in-out infinite; }
        .tfc-loading-progress p { margin-top:14px;color:#d8c4e8;font-size:14px; }
        .tfc-loading-city { position:absolute;z-index:-1;bottom:7%;left:0;right:0;height:24%;display:flex;align-items:flex-end;justify-content:center;gap:4px;opacity:.88;filter:drop-shadow(0 0 12px #d52bff); }
        .tfc-loading-city span { width:var(--w);height:var(--h);border:1px solid rgba(221,135,255,.45);background:linear-gradient(180deg,rgba(120,47,174,.65),rgba(27,8,48,.95));display:flex;flex-wrap:wrap;align-content:space-evenly;justify-content:space-evenly;padding:4px 2px; }
        .tfc-loading-city span i { width:3px;height:4px;background:#ffb5fb;box-shadow:0 0 5px #ff5ce9;opacity:.8; }
        .tfc-loading-water { position:absolute;z-index:-1;bottom:0;left:0;right:0;height:8%;background:linear-gradient(180deg,rgba(200,62,255,.2),rgba(13,5,31,.9));border-top:1px solid rgba(255,117,246,.8);box-shadow:0 -8px 35px rgba(211,53,255,.4); }
        @keyframes tfc-twinkle { from{opacity:.2;transform:scale(.7)} to{opacity:1;transform:scale(1.4)} }
        @keyframes tfc-load { 0%{transform:translateX(-110%)} 100%{transform:translateX(310%)} }
        @media(max-width:600px) { .tfc-loading-planet{right:-10%;top:8%;opacity:.5}.tfc-loading-city{height:16%;}.tfc-loading-content{transform:translateY(-5vh)}.tfc-loading-emblem{width:70px;height:70px;font-size:52px}.tfc-loading-subtitle{letter-spacing:.25em} }
      `}</style>
    </div>
  )
}
