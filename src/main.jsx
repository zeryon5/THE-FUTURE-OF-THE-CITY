import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null, errorInfo: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error('[TFC] App render failed:', error, info)
    this.setState({ errorInfo: info })
  }
  render() {
    if (this.state.error) {
      return (
        <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#0b0518',color:'#fff',fontFamily:'system-ui,sans-serif',textAlign:'center'}}>
          <section style={{width:'min(520px,100%)',padding:24,border:'1px solid #a855f7',borderRadius:20,background:'#190d2b',boxShadow:'0 0 35px #7e22ce55'}}>
            <div style={{fontSize:42,marginBottom:12}}>🌃</div>
            <h1 style={{fontSize:22,fontWeight:900,color:'#f0abfc'}}>THE FUTURE OF THE CITY</h1>
            <p style={{marginTop:12,color:'#e9d5ff'}}>Ứng dụng gặp lỗi khi khởi động. Hãy tải lại trang để thử kết nối lại.</p>
            <pre style={{marginTop:14,padding:12,borderRadius:10,background:'#090311',color:'#fda4af',fontSize:11,whiteSpace:'pre-wrap',overflowWrap:'anywhere',textAlign:'left'}}>{String(this.state.error?.stack || this.state.error?.message || this.state.error || 'Unknown error').slice(0,2400)}{this.state.errorInfo?.componentStack ? '\\n\\nCOMPONENT STACK:\\n' + this.state.errorInfo.componentStack.slice(0,1200) : ''}</pre>
            <button onClick={() => window.location.reload()} style={{marginTop:16,padding:'11px 22px',border:0,borderRadius:999,background:'linear-gradient(90deg,#a855f7,#ec4899)',color:'#fff',fontWeight:800}}>TẢI LẠI TRANG</button>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'))
root.render(<AppErrorBoundary><App /></AppErrorBoundary>)

// Surface otherwise-silent startup failures instead of leaving a completely blank screen.
window.addEventListener('error', (event) => {
  console.error('[TFC] Uncaught browser error:', event.error || event.message)
})
window.addEventListener('unhandledrejection', (event) => {
  console.error('[TFC] Unhandled promise rejection:', event.reason)
})
