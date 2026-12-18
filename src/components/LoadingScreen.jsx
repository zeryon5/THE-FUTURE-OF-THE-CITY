export default function LoadingScreen({ text = 'Đang tải thế giới...', ready = false, onStart }) {
  return (
    <div className="tfc-loading fixed inset-0 z-[90] flex items-center justify-center overflow-hidden text-white">
      <div className="tfc-loading-cover" aria-hidden="true" />
      <div className="tfc-loading-shade" aria-hidden="true" />
      {!ready ? (
        <div className="tfc-loading-content relative z-10 flex w-full flex-col items-center px-6 text-center">
          <div className="tfc-loading-progress w-[min(520px,82vw)]">
            <div className="tfc-loading-track"><span /></div>
            <p>{text}</p>
          </div>
        </div>
      ) : (
        <div className="tfc-loading-content relative z-10 flex w-full flex-col items-center px-6 text-center">
          <button type="button" onClick={onStart} className="tfc-start-button" aria-label="Bắt đầu game">
            <svg className="tfc-start-art" viewBox="0 0 760 230" role="img" aria-hidden="true">
              <defs>
                <linearGradient id="startMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0ff"/><stop offset=".22" stopColor="#e9aaff"/><stop offset=".48" stopColor="#8b20ed"/><stop offset=".72" stopColor="#390078"/><stop offset="1" stopColor="#f5a8ff"/></linearGradient>
                <linearGradient id="startCore" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2b006c"/><stop offset=".5" stopColor="#8c10db"/><stop offset="1" stopColor="#31005f"/></linearGradient>
                <filter id="startGlow" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="8" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
              </defs>
              <path d="M130 72 Q380 15 630 72 L680 112 L630 165 Q380 210 130 165 L80 112 Z" fill="url(#startCore)" stroke="url(#startMetal)" strokeWidth="7" strokeLinejoin="round" filter="url(#startGlow)"/>
              <path d="M148 82 Q380 34 612 82 L650 112 L612 151 Q380 190 148 151 L110 112 Z" fill="#4d079b" fillOpacity="1" stroke="#f3c4ff" strokeWidth="2"/>
              <g filter="url(#startGlow)" fill="none" stroke="url(#startMetal)" strokeWidth="5" strokeLinejoin="round">
                <path d="M145 65 C95 28 55 34 18 8 C35 48 58 72 90 88 C52 82 28 99 12 126 C62 119 94 111 128 95 L155 82"/>
                <path d="M615 65 C665 28 705 34 742 8 C725 48 702 72 670 88 C708 82 732 99 748 126 C698 119 666 111 632 95 L605 82"/>
                <path d="M130 72 Q380 15 630 72 L680 112 L630 165 Q380 210 130 165 L80 112 Z"/>
                <path d="M148 82 Q380 34 612 82 L650 112 L612 151 Q380 190 148 151 L110 112 Z" strokeWidth="2"/>
                <path d="M375 18 L399 42 L375 65 L351 42 Z M375 166 L399 190 L375 214 L351 190 Z" fill="#a93cff"/>
                <path d="M108 112 L88 92 L68 112 L88 132 Z M652 112 L672 92 L692 112 L672 132 Z" fill="#a93cff"/>
                <ellipse cx="380" cy="218" rx="125" ry="8" strokeWidth="3"/>
              </g>
              <g fill="#ffd8ff" filter="url(#startGlow)">
                <path d="M90 125c-18-24-5-35 7-25 2-21 22-21 22 0 18-9 28 10 7 25 8 20-12 26-19 8-8 18-28 12-17-8z"/>
                <path d="M670 125c-18-24-5-35 7-25 2-21 22-21 22 0 18-9 28 10 7 25 8 20-12 26-19 8-8 18-28 12-17-8z"/>
              </g>
              <text x="380" y="132" textAnchor="middle" fill="#fff5ff" fontSize="54" fontWeight="900" fontStyle="italic" letterSpacing="5" stroke="#e8aaff" strokeWidth="1.5" paintOrder="stroke">BẮT ĐẦU</text>
              <path d="M525 100l22 18-22 18m-12-18h34" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="tfc-start-hit-label">BẮT ĐẦU</span>
          </button>
        </div>
      )}
      <style>{`
        .tfc-loading { isolation:isolate; background:#090311; }
        .tfc-loading-cover { position:absolute; inset:0; background-image:url('/images/city-start-screen.webp'); background-size:cover; background-position:center; animation:tfc-cover-in .8s ease-out both; }
        .tfc-loading-shade { position:absolute; inset:0; background:linear-gradient(180deg,rgba(10,3,24,.08) 0%,rgba(10,3,24,.04) 48%,rgba(10,3,24,.38) 100%); }
        .tfc-loading-content { transform:translateY(28vh); }
        .tfc-loading-progress { padding:0 4px; }
        .tfc-loading-track { height:10px; border:1px solid rgba(255,220,255,.55); border-radius:99px; overflow:hidden; background:rgba(18,5,35,.72); box-shadow:0 0 16px rgba(224,76,255,.38),inset 0 1px 5px rgba(0,0,0,.8); }
        .tfc-loading-track span { display:block; width:38%; height:100%; border-radius:99px; background:linear-gradient(90deg,#a52cff,#f05be8,#ffe0ff); box-shadow:0 0 14px #e45dff; animation:tfc-load 1.8s ease-in-out infinite; }
        .tfc-loading-progress p { margin-top:12px; color:#fff0ff; font-size:clamp(13px,2.5vw,17px); font-weight:700; text-shadow:0 2px 8px #180025,0 0 14px #8c25c9; }
        .tfc-start-button { position:relative; display:block; width:min(36vw,300px); min-width:205px; padding:0; border:0; background:transparent; cursor:pointer; filter:drop-shadow(0 0 9px rgba(227,91,255,.95)) drop-shadow(0 0 24px rgba(169,40,255,.72)); animation:tfc-start-float 2.3s ease-in-out infinite; -webkit-tap-highlight-color:transparent; }
        .tfc-start-art { display:block; width:100%; height:auto; overflow:visible; }
        .tfc-start-hit-label { position:absolute; left:50%; top:57%; transform:translate(-50%,-50%); font-size:0; }
        .tfc-start-button:active { transform:scale(.96); filter:brightness(1.25) drop-shadow(0 0 22px #ef8cff); }
        .tfc-start-button:focus-visible { outline:2px solid #ffe6ff; outline-offset:5px; border-radius:24px; }
        @keyframes tfc-cover-in { from{opacity:0;transform:scale(1.025)} to{opacity:1;transform:scale(1)} }
        @keyframes tfc-start-float { 0%,100%{transform:translateY(0) scale(1);filter:drop-shadow(0 0 8px rgba(227,91,255,.8)) drop-shadow(0 0 18px rgba(169,40,255,.55))} 50%{transform:translateY(-5px) scale(1.025);filter:drop-shadow(0 0 14px rgba(255,190,255,1)) drop-shadow(0 0 30px rgba(190,60,255,.9))} }
        @keyframes tfc-load { 0%{transform:translateX(-110%)} 100%{transform:translateX(310%)} }
        @media(max-width:600px) { .tfc-loading-cover{background-position:center center}.tfc-loading-content{transform:translateY(28vh)}.tfc-loading-progress{width:min(82vw,520px)}.tfc-start-button{width:min(54vw,245px);min-width:185px} }
        @media(prefers-reduced-motion:reduce) { .tfc-start-button,.tfc-loading-cover{animation:none} }
      `}</style>
    </div>
  )
}
