import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  AlertTriangle, BarChart3, Building2, CheckCircle2, ChevronRight, Clock3,
  FileText, Flame, LocateFixed, LogOut, MapPin, Menu, Phone, Search, ShieldCheck,
  Upload, UserRound, X
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const markerIcon = L.divIcon({
  className: 'custom-marker',
  html: '<div class="marker-pin"><span></span></div>',
  iconSize: [32, 42],
  iconAnchor: [16, 42]
})

async function api(path, options = {}) {
  const token = localStorage.getItem('damkar_token')
  const headers = { ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${API}${path}`, { ...options, headers })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Permintaan gagal')
  return data
}

function getDirectionsUrl(report, origin) {
  const hasCoordinates = report.latitude != null && report.longitude != null &&
    report.latitude !== '' && report.longitude !== '' &&
    Number.isFinite(Number(report.latitude)) && Number.isFinite(Number(report.longitude))
  const destination = hasCoordinates
    ? `${report.latitude},${report.longitude}`
    : report.lokasi?.trim()
  if (!destination) return null

  const params = new URLSearchParams({ api: '1', destination, travelmode: 'driving' })
  if (origin?.latitude != null && origin?.longitude != null) {
    params.set('origin', `${origin.latitude},${origin.longitude}`)
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

function Recenter({ position }) {
  const map = useMap()
  useEffect(() => { if (position) map.setView(position, 13) }, [position, map])
  return null
}

function FocusPosko({ posko }) {
  const map = useMap()
  const markerRef = useRef(null)

  useEffect(() => {
    if (!posko) return
    map.flyTo([Number(posko.latitude), Number(posko.longitude)], 13, { duration: 0.6 })
    markerRef.current?.openPopup()
  }, [map, posko])

  if (!posko) return null
  return (
    <Marker ref={markerRef} position={[Number(posko.latitude), Number(posko.longitude)]} icon={markerIcon}>
      <Popup>
        <b>{posko.nama_posko}</b><br/>
        {posko.alamat}<br/>
        <a href={`tel:${posko.nomor_telepon}`}>{posko.nomor_telepon}</a>
      </Popup>
    </Marker>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const links = [['/', 'Beranda'], ['/posko', 'Posko Damkar'], ['/lapor', 'Laporkan Kejadian'], ['/lacak', 'Lacak Laporan']]
  return (
    <header className="sticky top-0 z-[1000] border-b border-red-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-red-600 text-white shadow"><Flame size={26} /></span>
          <span><b className="block text-lg leading-none text-slate-900">DAMKAR BABEL</b><small className="text-xs text-slate-500">Sistem Pelaporan Darurat</small></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-bold ${isActive ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:text-red-700'}`}>{label}</NavLink>)}
          <Link to="/admin/login" className="ml-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">Admin</Link>
        </nav>
        <button className="md:hidden" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && <nav className="grid border-t px-4 py-2 md:hidden">{links.map(([to, label]) => <Link key={to} to={to} onClick={() => setOpen(false)} className="py-3 font-bold text-slate-700">{label}</Link>)}</nav>}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-10 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:grid-cols-3">
        <div><b className="text-white">Damkar Babel</b><p className="mt-2 text-sm">Sistem pelaporan dan pemantauan darurat Provinsi Kepulauan Bangka Belitung.</p></div>
        <div><b className="text-white">Darurat</b><p className="mt-2 text-sm">Hubungi posko terdekat atau kirim laporan melalui formulir ini.</p></div>
        <div><b className="text-white">Wilayah Layanan</b><p className="mt-2 text-sm">7 Kabupaten/Kota di Bangka Belitung.</p></div>
      </div>
    </footer>
  )
}

function PublicShell({ children }) {
  return <><Header /><main>{children}</main><Footer /></>
}

function Home() {
  const navigate = useNavigate()
  const [posko, setPosko] = useState([])
  useEffect(() => { api('/posko').then(setPosko).catch(() => {}) }, [])
  return (
    <PublicShell>
      <section className="bg-gradient-to-br from-red-700 via-red-600 to-rose-500 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-[1.15fr_.85fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-bold"><ShieldCheck size={17}/> Layanan Darurat Terintegrasi</span>
            <h1 className="mt-4 max-w-2xl text-4xl font-black leading-tight md:text-6xl">Lapor Cepat.<br/>Petugas Bergerak.</h1>
            <p className="mt-4 max-w-xl text-lg text-red-50">Temukan posko terdekat dan laporkan kebakaran atau keadaan darurat dengan lokasi GPS akurat.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => navigate('/lapor')} className="rounded-xl bg-white px-5 py-3 font-black text-red-700 shadow-lg"><AlertTriangle className="mr-2 inline" size={20}/>LAPOR SEKARANG</button>
              <button onClick={() => navigate('/posko')} className="rounded-xl border border-white/50 px-5 py-3 font-bold">Cari Posko Terdekat</button>
            </div>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div><b className="block text-3xl">7</b><small>Kab/Kota</small></div>
              <div><b className="block text-3xl">{posko.length}</b><small>Posko</small></div>
              <div><b className="block text-3xl">24/7</b><small>Siaga</small></div>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-5 flex items-end justify-between"><div><small className="font-bold text-red-600">LAYANAN CEPAT</small><h2 className="text-2xl font-black text-slate-900">Pilih kebutuhan Anda</h2></div></div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [MapPin, 'Temukan Posko', 'Posko terdekat dan rute menuju lokasi.', '/posko'],
            [Phone, 'Laporkan Darurat', 'Kirim foto, video, lokasi, dan kontak.', '/lapor'],
            [Search, 'Lacak Perkembangan', 'Pantau status berdasarkan kode laporan.', '/lacak']
          ].map(([Icon, title, text, to]) => <Link key={to} to={to} className="group rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-red-300 hover:shadow-md"><span className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600"><Icon/></span><h3 className="mt-4 font-black text-slate-900">{title}</h3><p className="mt-1 text-sm text-slate-500">{text}</p><ChevronRight className="mt-3 text-red-500 transition group-hover:translate-x-1"/></Link>)}
        </div>
      </section>
    </PublicShell>
  )
}

function Posko() {
  const [posko, setPosko] = useState([])
  const [nearest, setNearest] = useState(null)
  const [search, setSearch] = useState('')
  const [gps, setGps] = useState(null)
  const [selectedPosko, setSelectedPosko] = useState(null)
  const [loading, setLoading] = useState(false)
  useEffect(() => { api('/posko').then(setPosko).catch(() => {}) }, [])

  const locate = () => {
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const position = [coords.latitude, coords.longitude]
        setGps(position)
        try { setNearest(await api('/posko/nearest', { method: 'POST', body: JSON.stringify({ latitude: coords.latitude, longitude: coords.longitude }) })) } catch {}
        setLoading(false)
      },
      () => { setLoading(false); alert('Lokasi GPS tidak dapat diakses.') },
      { enableHighAccuracy: true }
    )
  }
  const filtered = posko.filter(p => `${p.nama_posko} ${p.wilayah} ${p.alamat}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <PublicShell>
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><small className="font-bold text-red-600">SEBARAN POSKO</small><h1 className="text-3xl font-black text-slate-900">Posko Pemadam Kebakaran</h1></div><button onClick={locate} className="rounded-xl bg-red-600 px-4 py-3 font-bold text-white"><LocateFixed className="mr-2 inline" size={18}/>{loading ? 'Mendeteksi...' : 'Deteksi Lokasi Saya'}</button></div>
        {nearest && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4"><b className="text-red-700">Posko terdekat:</b> {nearest.nama_posko} · {Number(nearest.jarak_km).toFixed(1)} km</div>}
        <div className="mt-5 grid gap-5 lg:grid-cols-[380px_1fr]">
          <div>
            <label className="relative block"><Search className="absolute left-3 top-3 text-slate-400" size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama atau wilayah..." className="input pl-10"/></label>
            <div className="mt-3 max-h-[520px] space-y-3 overflow-y-auto pr-1">
              {filtered.map(p => <article key={p.id_posko} className={`rounded-xl border p-4 transition ${selectedPosko?.id_posko === p.id_posko ? 'border-red-500 bg-red-50 ring-2 ring-red-100' : 'border-slate-200 hover:border-red-300'}`}>
                <button type="button" onClick={() => setSelectedPosko(p)} className="w-full text-left">
                  <h3 className="font-black text-slate-900">{p.nama_posko}</h3><p className="mt-1 text-sm text-slate-500">{p.alamat}</p>
                  <span className="mt-2 inline-flex items-center text-sm font-bold text-red-600"><MapPin className="mr-1" size={15}/>{p.wilayah} · Lihat di peta</span>
                </button>
                <a href={`tel:${p.nomor_telepon}`} className="mt-2 block font-bold text-red-600"><Phone className="mr-2 inline" size={16}/>{p.nomor_telepon}</a>
                {gps && <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/${gps[0]},${gps[1]}/${p.latitude},${p.longitude}`} className="mt-2 inline-flex items-center text-sm font-bold text-slate-700">Petunjuk arah <ChevronRight size={16}/></a>}
              </article>)}
            </div>
          </div>
          <div className="h-[520px] overflow-hidden rounded-2xl border border-slate-200">
            <MapContainer center={[-2.45, 106.45]} zoom={7} style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
              {gps && <Marker position={gps} icon={markerIcon}><Popup>Lokasi Anda</Popup></Marker>}
              {filtered.filter(p => p.id_posko !== selectedPosko?.id_posko).map(p => <Marker key={p.id_posko} position={[p.latitude, p.longitude]} icon={markerIcon} eventHandlers={{ click: () => setSelectedPosko(p) }}><Popup><b>{p.nama_posko}</b><br/>{p.alamat}<br/><a href={`tel:${p.nomor_telepon}`}>{p.nomor_telepon}</a></Popup></Marker>)}
              <FocusPosko posko={selectedPosko}/>
              <Recenter position={gps}/>
            </MapContainer>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}

function Report() {
  const [form, setForm] = useState({ nama_pelapor: '', telepon: '', jenis_kasus: 'Kebakaran Gedung', catatan: '', lokasi: '', latitude: '', longitude: '', id_posko: '' })
  const [files, setFiles] = useState({})
  const [posko, setPosko] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => { api('/posko').then(setPosko).catch(() => {}) }, [])
  const locate = () => navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    setForm(f => ({ ...f, latitude: coords.latitude, longitude: coords.longitude, lokasi: f.lokasi || `${coords.latitude}, ${coords.longitude}` }))
    const nearest = await api('/posko/nearest', { method: 'POST', body: JSON.stringify({ latitude: coords.latitude, longitude: coords.longitude }) }).catch(() => null)
    if (nearest) setForm(f => ({ ...f, id_posko: nearest.id_posko }))
  })
  const submit = async e => {
    e.preventDefault(); setLoading(true); setMessage('')
    try {
      const body = new FormData()
      Object.entries(form).forEach(([k, v]) => body.append(k, v))
      if (files.foto) body.append('foto', files.foto)
      if (files.video) body.append('video', files.video)
      const result = await api('/laporan', { method: 'POST', body })
      setMessage(`${result.message} Kode: ${result.kode_laporan}`)
      setForm({ nama_pelapor: '', telepon: '', jenis_kasus: 'Kebakaran Gedung', catatan: '', lokasi: '', latitude: '', longitude: '', id_posko: '' })
    } catch (error) { setMessage(error.message) }
    setLoading(false)
  }
  return (
    <PublicShell>
      <section className="mx-auto max-w-5xl px-4 py-7">
        <div className="mb-5"><small className="font-bold text-red-600">TANPA LOGIN</small><h1 className="text-3xl font-black text-slate-900">Laporkan Kejadian Darurat</h1><p className="mt-1 text-slate-500">Isi data sebenar-benarnya. Petugas akan melakukan panggilan balik verifikasi.</p></div>
        {message && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 font-bold text-red-700">{message}</div>}
        <form onSubmit={submit} className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
          <label><span>Nama Pelapor</span><input className="input" value={form.nama_pelapor} onChange={e => setForm({...form,nama_pelapor:e.target.value})}/></label>
          <label><span>Nomor Telepon / WhatsApp *</span><input required className="input" value={form.telepon} onChange={e => setForm({...form,telepon:e.target.value})}/></label>
          <label><span>Jenis Kejadian *</span><select className="input" value={form.jenis_kasus} onChange={e => setForm({...form,jenis_kasus:e.target.value})}>{['Kebakaran Gedung','Kebakaran Hutan/Lahan','Kebakaran Kendaraan','Kebocoran Gas','Penanganan Darurat Lainnya'].map(v => <option key={v}>{v}</option>)}</select></label>
          <label><span>Posko Tujuan</span><select className="input" value={form.id_posko} onChange={e => setForm({...form,id_posko:e.target.value})}><option value="">Pilih posko / otomatis</option>{posko.map(p => <option value={p.id_posko} key={p.id_posko}>{p.nama_posko}</option>)}</select></label>
          <label className="md:col-span-2"><span>Lokasi Kejadian *</span><div className="flex gap-2"><input required className="input" value={form.lokasi} onChange={e => setForm({...form,lokasi:e.target.value})} placeholder="Alamat atau nama tempat"/><button type="button" onClick={locate} className="shrink-0 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white"><LocateFixed className="mr-1 inline" size={17}/>GPS</button></div></label>
          <label className="md:col-span-2"><span>Catatan Detail *</span><textarea required rows="4" className="input" value={form.catatan} onChange={e => setForm({...form,catatan:e.target.value})} placeholder="Kondisi kejadian, jumlah korban, akses jalan..."/></label>
          <label><span>Foto Kejadian</span><input className="input" type="file" accept="image/*" onChange={e => setFiles({...files,foto:e.target.files[0]})}/></label>
          <label><span>Video Kejadian</span><input className="input" type="file" accept="video/*" onChange={e => setFiles({...files,video:e.target.files[0]})}/></label>
          <div className="md:col-span-2"><button disabled={loading} className="w-full rounded-xl bg-red-600 py-3 font-black text-white"><Upload className="mr-2 inline" size={19}/>{loading ? 'Mengirim...' : 'Kirim Laporan Darurat'}</button></div>
        </form>
      </section>
    </PublicShell>
  )
}

function Track() {
  const [kode, setKode] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const submit = async e => {
    e.preventDefault(); setError(''); setResult(null)
    try { setResult(await api(`/laporan/track/${encodeURIComponent(kode.trim())}`)) }
    catch (err) { setError(err.message) }
  }
  return (
    <PublicShell>
      <section className="mx-auto max-w-3xl px-4 py-8">
        <small className="font-bold text-red-600">RIWAYAT LAPORAN</small>
        <h1 className="text-3xl font-black text-slate-900">Lacak Perkembangan</h1>
        <form onSubmit={submit} className="mt-5 flex gap-2"><input required className="input" value={kode} onChange={e => setKode(e.target.value)} placeholder="Contoh: DMB-12345678"/><button className="shrink-0 rounded-lg bg-red-600 px-5 font-bold text-white">Lacak</button></form>
        {error && <div className="mt-4 rounded-xl bg-red-50 p-4 font-bold text-red-700">{error}</div>}
        {result && <div className="mt-5 rounded-2xl border border-slate-200 p-5">
          <div className="flex flex-wrap justify-between gap-3"><div><small className="text-slate-500">Kode laporan</small><b className="block text-xl">{result.report.kode_laporan}</b></div><span className="h-fit rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-700">{result.report.status}</span></div>
          <p className="mt-4 text-slate-600">{result.report.lokasi}</p>
          <div className="mt-5 space-y-3">{result.history.map((h, i) => <div key={i} className="flex gap-3"><span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-red-500"/><div><b>{h.status}</b><p className="text-sm text-slate-500">{h.catatan}</p><small>{new Date(h.created_at).toLocaleString('id-ID')}</small></div></div>)}</div>
        </div>}
      </section>
    </PublicShell>
  )
}

function AdminLogin() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const submit = async e => {
    e.preventDefault(); setError('')
    try {
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify(form) })
      localStorage.setItem('damkar_token', data.token)
      localStorage.setItem('damkar_user', JSON.stringify(data.user))
      navigate('/admin/dashboard')
    } catch (err) { setError(err.message) }
  }
  return (
    <div className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <Link to="/" className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-red-600 text-white"><Flame/></span><b>DAMKAR BABEL</b></Link>
        <h1 className="mt-6 text-2xl font-black">Masuk Dashboard Admin</h1>
        {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{error}</div>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label><span>Username</span><input required className="input" value={form.username} onChange={e => setForm({...form,username:e.target.value})}/></label>
          <label><span>Password</span><input required type="password" className="input" value={form.password} onChange={e => setForm({...form,password:e.target.value})}/></label>
          <button className="w-full rounded-xl bg-red-600 py-3 font-black text-white">Masuk</button>
        </form>
        <Link to="/" className="mt-4 block text-center text-sm font-bold text-slate-500">Kembali ke situs publik</Link>
      </div>
    </div>
  )
}

function AdminRegister() {
  const [form, setForm] = useState({ username: '', password: '', nama_petugas: '' })
  const [message, setMessage] = useState('')
  const submit = async e => {
    e.preventDefault(); setMessage('')
    try {
      const data = await api('/auth/register', { method: 'POST', body: JSON.stringify(form) })
      setMessage(data.message)
      setForm({ username: '', password: '', nama_petugas: '' })
    } catch (err) { setMessage(err.message) }
  }
  return (
    <div className="panel max-w-lg">
      <h1 className="text-2xl font-black">Registrasi Admin</h1>
      <p className="mt-1 text-sm text-slate-500">Hanya superadmin dapat menambahkan petugas baru.</p>
      {message && <div className="mt-4 rounded-lg bg-red-50 p-3 font-bold text-red-700">{message}</div>}
      <form onSubmit={submit} className="mt-5 space-y-3">
        <label><span>Nama Petugas</span><input required className="input" value={form.nama_petugas} onChange={e=>setForm({...form,nama_petugas:e.target.value})}/></label>
        <label><span>Username</span><input required className="input" value={form.username} onChange={e=>setForm({...form,username:e.target.value})}/></label>
        <label><span>Password</span><input required type="password" minLength="8" className="input" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
        <button className="w-full rounded-xl bg-red-600 py-3 font-black text-white">Daftarkan Admin</button>
      </form>
    </div>
  )
}

function Protected({ children }) {
  return localStorage.getItem('damkar_token') ? children : <Navigate to="/admin/login"/>
}

function AdminLayout({ children }) {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('damkar_user') || '{}')
  const logout = () => { localStorage.removeItem('damkar_token'); localStorage.removeItem('damkar_user'); navigate('/admin/login') }
  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed bottom-0 top-0 z-30 hidden w-64 bg-slate-950 p-4 text-slate-300 md:block">
        <Link to="/" className="flex items-center gap-3 border-b border-slate-800 pb-4 text-white"><span className="grid h-10 w-10 place-items-center rounded-lg bg-red-600"><Flame size={22}/></span><b>DAMKAR BABEL</b></Link>
        <nav className="mt-5 grid gap-1">
          <NavLink to="/admin/dashboard" className={({isActive}) => `admin-nav ${isActive?'active':''}`}><BarChart3 size={18}/>Dashboard</NavLink>
          <NavLink to="/admin/laporan" className={({isActive}) => `admin-nav ${isActive?'active':''}`}><FileText size={18}/>Manajemen Laporan</NavLink>
          <NavLink to="/admin/posko" className={({isActive}) => `admin-nav ${isActive?'active':''}`}><Building2 size={18}/>Manajemen Posko</NavLink>
          {user.role === 'superadmin' && <NavLink to="/admin/register" className={({isActive}) => `admin-nav ${isActive?'active':''}`}><UserRound size={18}/>Registrasi Admin</NavLink>}
        </nav>
        <button onClick={logout} className="absolute bottom-5 left-4 flex items-center gap-2 font-bold text-slate-400"><LogOut size={18}/>Keluar</button>
      </aside>
      <div className="md:ml-64">
        <header className="flex h-16 items-center justify-between border-b bg-white px-4 md:px-7"><b>Admin Damkar Babel</b><div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm"><UserRound size={17}/>{user.name || 'Petugas'}</div></header>
        <main className="p-4 md:p-7">{children}</main>
      </div>
    </div>
  )
}

function Dashboard() {
  const [data, setData] = useState(null)
  useEffect(() => { api('/dashboard/stats').then(setData).catch(() => {}) }, [])
  if (!data) return <div className="panel">Memuat statistik...</div>
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Ringkasan Operasional</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[['Total Laporan',data.summary.total,BarChart3],['Menunggu',data.summary.menunggu,Clock3],['Dalam Penanganan',data.summary.proses,Flame],['Selesai',data.summary.selesai,CheckCircle2]].map(([label,value,Icon]) => <div key={label} className="panel"><div className="flex justify-between"><span className="text-sm font-bold text-slate-500">{label}</span><Icon className="text-red-500"/></div><b className="mt-3 block text-3xl">{value || 0}</b></div>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel"><h2>Laporan per Hari</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.daily}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#dc2626" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></div>
        <div className="panel"><h2>Laporan per Wilayah</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={data.wilayah}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number"/><YAxis type="category" dataKey="name" width={125}/><Tooltip/><Bar dataKey="value" fill="#334155" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div></div>
      </div>
    </div>
  )
}

function AdminReports() {
  const [reports, setReports] = useState([])
  const [posko, setPosko] = useState([])
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('Dalam Penanganan')
  const [verification, setVerification] = useState('divalidasi')
  const [note, setNote] = useState('')
  const [idPosko, setIdPosko] = useState('')
  const load = () => api('/laporan').then(setReports).catch(() => {})
  useEffect(() => { load(); api('/posko?status=').then(setPosko).catch(() => {}) }, [])
  const selectedPosko = posko.find(p => String(p.id_posko) === String(idPosko))
  const save = async () => {
    await api(`/laporan/${selected.id}/status`, { method:'PATCH', body:JSON.stringify({status,status_verifikasi:verification,hasil_verifikasi:note,id_posko:idPosko||null,catatan:note}) })
    setSelected(null); load()
  }
  return (
    <div className="panel overflow-x-auto">
      <h1 className="text-2xl font-black">Manajemen Laporan</h1>
      <table className="mt-5 w-full min-w-[760px] text-left text-sm"><thead className="border-b text-slate-500"><tr><th className="py-3">Kode</th><th>Lokasi</th><th>Status</th><th>Verifikasi</th><th>Waktu</th><th></th></tr></thead><tbody>{reports.map(r => {
        const route = getDirectionsUrl(r, posko.find(p => String(p.id_posko) === String(r.id_posko)))
        return <tr key={r.id} className="border-b"><td className="py-3 font-bold">{r.kode_laporan}</td><td>{route ? <a href={route} target="_blank" rel="noreferrer" title="Buka rute menuju lokasi kejadian" className="inline-flex items-center gap-1 font-semibold text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900"><MapPin size={15}/>{r.lokasi}</a> : r.lokasi}</td><td><span className="rounded-full bg-red-50 px-2 py-1 text-xs font-bold text-red-700">{r.status}</span></td><td>{r.status_verifikasi}</td><td>{new Date(r.created_at).toLocaleString('id-ID')}</td><td><button onClick={() => {setSelected(r);setStatus(r.status);setVerification(r.status_verifikasi);setIdPosko(r.id_posko||'')}} className="font-bold text-red-600">Kelola</button></td></tr>
      })}</tbody></table>
      {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-5"><div className="flex justify-between"><b>{selected.kode_laporan}</b><button onClick={() => setSelected(null)}><X/></button></div><div className="mt-4 rounded-lg bg-slate-50 p-3"><span className="text-xs font-bold uppercase text-slate-500">Lokasi kejadian</span><p className="mt-1 font-semibold">{selected.lokasi}</p></div><div className="mt-4 grid gap-3 md:grid-cols-2"><label><span>Status</span><select className="input" value={status} onChange={e=>setStatus(e.target.value)}>{['Menunggu Respon','Sedang Diverifikasi','Diterima','Dalam Penanganan','Selesai','Ditolak'].map(v=><option key={v}>{v}</option>)}</select></label><label><span>Verifikasi Panggilan</span><select className="input" value={verification} onChange={e=>setVerification(e.target.value)}>{['belum_diverifikasi','terhubung','tidak_terhubung','divalidasi'].map(v=><option key={v}>{v}</option>)}</select></label><label className="md:col-span-2"><span>Posko Penangan</span><select className="input" value={idPosko} onChange={e=>setIdPosko(e.target.value)}><option value="">Tidak ditugaskan</option>{posko.map(p=><option value={p.id_posko} key={p.id_posko}>{p.nama_posko}</option>)}</select></label><label className="md:col-span-2"><span>Catatan / hasil panggilan</span><textarea className="input" rows="3" value={note} onChange={e=>setNote(e.target.value)}/></label></div>{getDirectionsUrl(selected, selectedPosko) && <a target="_blank" rel="noreferrer" href={getDirectionsUrl(selected, selectedPosko)} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 font-bold text-blue-700 hover:bg-blue-100"><MapPin size={17}/>Buka rute ke lokasi kejadian</a>}<button onClick={save} className="mt-4 w-full rounded-xl bg-red-600 py-3 font-black text-white">Simpan Pembaruan</button></div></div>}
    </div>
  )
}

function AdminPosko() {
  const empty = { nama_posko: '', wilayah: '', nomor_telepon: '', alamat: '', latitude: '', longitude: '', status: 'aktif', petugas_ids: [] }
  const [rows, setRows] = useState([])
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState(empty)
  const [edit, setEdit] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setError('')
    try {
      const [poskoRows, staffRows] = await Promise.all([
        api('/posko/admin/list'),
        api('/auth/petugas')
      ])
      setRows(poskoRows)
      setStaff(staffRows)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    Promise.all([api('/posko/admin/list'), api('/auth/petugas')])
      .then(([poskoRows, staffRows]) => {
        setRows(poskoRows)
        setStaff(staffRows)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const save = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api(edit ? `/posko/${edit}` : '/posko', {
        method: edit ? 'PUT' : 'POST',
        body: JSON.stringify(form)
      })
      setEdit(null)
      setForm(empty)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async id => {
    if (!confirm('Nonaktifkan posko ini?')) return
    setError('')
    try {
      await api(`/posko/${id}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <form onSubmit={save} className="panel">
        <h2>{edit ? 'Ubah' : 'Tambah'} Posko</h2>
        <div className="mt-4 space-y-3">
          <input required className="input" placeholder="Nama posko" value={form.nama_posko} onChange={e => setForm({ ...form, nama_posko: e.target.value })}/>
          <input required className="input" placeholder="Wilayah" value={form.wilayah} onChange={e => setForm({ ...form, wilayah: e.target.value })}/>
          <input required className="input" placeholder="Nomor telepon" value={form.nomor_telepon} onChange={e => setForm({ ...form, nomor_telepon: e.target.value })}/>
          <input required className="input" placeholder="Alamat" value={form.alamat} onChange={e => setForm({ ...form, alamat: e.target.value })}/>
          <div className="grid grid-cols-2 gap-2">
            <input required type="number" step="any" className="input" placeholder="Latitude" value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })}/>
            <input required type="number" step="any" className="input" placeholder="Longitude" value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })}/>
          </div>
          <fieldset>
            <legend className="text-sm font-bold text-slate-700">Petugas Posko</legend>
            {staff.length ? <div className="mt-2 max-h-36 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
              {staff.map(person => <label key={person.id_user} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.petugas_ids.includes(String(person.id_user))}
                  onChange={e => setForm({
                    ...form,
                    petugas_ids: e.target.checked
                      ? [...form.petugas_ids, String(person.id_user)]
                      : form.petugas_ids.filter(id => id !== String(person.id_user))
                  })}
                />
                <span>{person.nama_petugas} <small className="text-slate-400">(@{person.username})</small></span>
              </label>)}
            </div> : <p className="mt-2 text-sm text-slate-500">Belum ada akun petugas aktif. Daftarkan petugas melalui menu Registrasi Admin.</p>}
          </fieldset>
          <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
            <option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option>
          </select>
          <button disabled={saving} className="w-full rounded-lg bg-red-600 py-3 font-bold text-white disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </form>
      <div className="panel overflow-x-auto">
        <h2>Daftar Posko</h2>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        {loading ? <p className="mt-4 text-sm text-slate-500">Memuat daftar posko...</p> : rows.length === 0 && !error ? <p className="mt-4 text-sm text-slate-500">Belum ada data posko.</p> : (
          <table className="mt-4 w-full min-w-[760px] text-left text-sm">
            <thead className="border-b text-slate-500"><tr><th className="py-2">Posko</th><th>Nama Petugas</th><th>Telepon</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>{rows.map(p => (
              <tr key={p.id_posko} className="border-b">
                <td className="py-3"><b>{p.nama_posko}</b><br/><small>{p.wilayah}</small></td>
                <td>{p.daftar_petugas || <span className="text-slate-400">Belum ditugaskan</span>}</td>
                <td>{p.nomor_telepon}</td>
                <td><span className={p.status === 'aktif' ? 'text-green-600' : 'text-slate-400'}>{p.status}</span></td>
                <td className="text-right">
                  <button type="button" onClick={() => { setEdit(p.id_posko); setForm({ ...p, petugas_ids: p.petugas_ids ? p.petugas_ids.split(',').map(id => String(id)) : [] }) }} className="mr-3 font-bold text-blue-700">Ubah</button>
                  <button type="button" onClick={() => remove(p.id_posko)} className="font-bold text-red-600">Nonaktifkan</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/posko" element={<Posko/>}/>
        <Route path="/lapor" element={<Report/>}/>
        <Route path="/lacak" element={<Track/>}/>
        <Route path="/admin/login" element={<AdminLogin/>}/>
        <Route path="/admin/dashboard" element={<Protected><AdminLayout><Dashboard/></AdminLayout></Protected>}/>
        <Route path="/admin/laporan" element={<Protected><AdminLayout><AdminReports/></AdminLayout></Protected>}/>
        <Route path="/admin/posko" element={<Protected><AdminLayout><AdminPosko/></AdminLayout></Protected>}/>
        <Route path="/admin/register" element={<Protected><AdminLayout><AdminRegister/></AdminLayout></Protected>}/>
        <Route path="*" element={<Navigate to="/" />}/>
      </Routes>
    </BrowserRouter>
  )
}
