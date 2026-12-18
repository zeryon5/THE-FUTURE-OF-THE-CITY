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
          <button type="button" onClick={onStart} className="tfc-start-button">
            BẮT ĐẦU <span aria-hidden="true">➜</span>
          </button>
        </div>
      )}
      <style>{`
        .tfc-loading { isolation:isolate; background:#090311; }
        .tfc-loading-cover { position:absolute; inset:0; background-image:url('/images/city-start-screen.webp'); background-size:cover; background-position:center; animation:tfc-cover-in .8s ease-out both; }
        .tfc-loading-shade { position:absolute; inset:0; background:linear-gradient(180deg,rgba(10,3,24,.08) 0%,rgba(10,3,24,.04) 48%,rgba(10,3,24,.48) 100%); }
        .tfc-loading-content { transform:translateY(28vh); }
        .tfc-loading-progress { padding:0 4px; }
        .tfc-loading-track { height:10px; border:1px solid rgba(255,220,255,.55); border-radius:99px; overflow:hidden; background:rgba(18,5,35,.72); box-shadow:0 0 16px rgba(224,76,255,.38),inset 0 1px 5px rgba(0,0,0,.8); }
        .tfc-loading-track span { display:block; width:38%; height:100%; border-radius:99px; background:linear-gradient(90deg,#a52cff,#f05be8,#ffe0ff); box-shadow:0 0 14px #e45dff; animation:tfc-load 1.8s ease-in-out infinite; }
        .tfc-loading-progress p { margin-top:12px; color:#fff0ff; font-size:clamp(13px,2.5vw,17px); font-weight:700; text-shadow:0 2px 8px #180025,0 0 14px #8c25c9; }
        .tfc-start-button { padding:15px 42px; border-radius:999px; border:1px solid rgba(255,230,255,.95); background:linear-gradient(100deg,#a42cff,#ed38e8 55%,#ffbd57); color:white; font-size:clamp(15px,2vw,21px); font-weight:900; letter-spacing:.16em; box-shadow:0 0 18px #e54cff,0 0 55px rgba(183,53,255,.8),inset 0 1px 0 rgba(255,255,255,.65); animation:tfc-button-pulse 2s ease-in-out infinite; }
        .tfc-start-button span { margin-left:12px; font-size:1.2em; }
        @keyframes tfc-cover-in { from{opacity:0;transform:scale(1.025)} to{opacity:1;transform:scale(1)} }
        @keyframes tfc-button-pulse { 0%,100%{filter:brightness(1);transform:translateY(0)} 50%{filter:brightness(1.18);transform:translateY(-3px)} }
        @keyframes tfc-load { 0%{transform:translateX(-110%)} 100%{transform:translateX(310%)} }
        @media(max-width:600px) { .tfc-loading-cover{background-position:center center}.tfc-loading-content{transform:translateY(28vh)}.tfc-loading-progress{width:min(82vw,520px)} }
      `}</style>
    </div>
  )
}
