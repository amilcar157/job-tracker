import { useState, useEffect } from "react";
import { initAuth, requestToken, getStoredToken, clearToken } from "./auth.js";
import { ensureHeaders, fetchAllRows, fetchRowIndex, appendApp, updateApp, deleteApp } from "./sheets.js";
import { exportRAVPdf } from "./ravExport.js";

const STATUSES = [
  { key: "applied",   label: "Enviada",    color: "#3B82F6", bg: "#EFF6FF" },
  { key: "pending",   label: "Pendiente",  color: "#F59E0B", bg: "#FFFBEB" },
  { key: "interview", label: "Entrevista", color: "#8B5CF6", bg: "#F5F3FF" },
  { key: "offer",     label: "Oferta",     color: "#10B981", bg: "#ECFDF5" },
  { key: "rejected",  label: "Rechazada",  color: "#EF4444", bg: "#FEF2F2" },
];

const SPREADSHEET_ID = "1LccrNCwatMfytwl1EuYCebRwrgYvlTgGXvFqtKR0pQA";

const inp = { width:"100%", padding:"8px 12px", borderRadius:8, border:"1px solid #E5E7EB", fontSize:13, color:"#1a1a2e", outline:"none", boxSizing:"border-box", background:"#FAFAFA", fontFamily:"inherit" };
const btn = { padding:"8px 16px", borderRadius:8, border:"none", cursor:"pointer", fontSize:13, fontWeight:600 };

function Badge({ status }) {
  const s = STATUSES.find(x => x.key === status) || STATUSES[0];
  return <span style={{ background:s.bg, color:s.color, border:`1px solid ${s.color}30`, borderRadius:20, padding:"2px 10px", fontSize:11, fontWeight:600, whiteSpace:"nowrap" }}>{s.label}</span>;
}

function Field({ label, children, required }) {
  return (
    <div>
      <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#6B7280", marginBottom:4, textTransform:"uppercase", letterSpacing:0.5 }}>
        {label}{required && <span style={{ color:"#EF4444" }}> *</span>}
      </label>
      {children}
    </div>
  );
}

const EMPTY = { date: new Date().toISOString().split("T")[0], company:"", address:"", role:"", portal:"", pensum:"Vollzeit", type:"elektronisch", status:"applied", notes:"", link:"" };

function Modal({ app, onClose, onSave, onDelete, saving }) {
  const [form, setForm] = useState(app || EMPTY);
  const isNew = !app?.id;
  const set = (k,v) => setForm(f => ({...f,[k]:v}));

  return (
    <div style={{ position:"fixed", inset:0, background:"#00000066", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, padding:16 }}
      onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={{ background:"#fff", borderRadius:16, padding:28, width:"100%", maxWidth:520, boxShadow:"0 20px 60px #0002", maxHeight:"92vh", overflowY:"auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <h2 style={{ margin:0, fontSize:17, fontWeight:700, color:"#1a1a2e" }}>{isNew ? "Nueva candidatura" : "Editar candidatura"}</h2>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:"#888" }}>×</button>
        </div>
        <div style={{ display:"grid", gap:12 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <Field label="Fecha" required><input type="date" value={form.date} onChange={e=>set("date",e.target.value)} style={inp}/></Field>
            <Field label="Estado"><select value={form.status} onChange={e=>set("status",e.target.value)} style={inp}>{STATUSES.map(s=><option key={s.key} value={s.key}>{s.label}</option>)}</select></Field>
          </div>
          <Field label="Empresa" required><input placeholder="p.ej. Zurich Insurance" value={form.company} onChange={e=>set("company",e.target.value)} style={inp}/></Field>
          <Field label="Dirección / Contacto (RAV)"><input placeholder="Zürich · HR +41 44 123 45 67" value={form.address} onChange={e=>set("address",e.target.value)} style={inp}/></Field>
          <Field label="Rol" required><input placeholder="p.ej. Lead MarTech Consultant" value={form.role} onChange={e=>set("role",e.target.value)} style={inp}/></Field>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <Field label="Portal"><input placeholder="LinkedIn…" value={form.portal} onChange={e=>set("portal",e.target.value)} style={inp}/></Field>
            <Field label="Pensum"><select value={form.pensum} onChange={e=>set("pensum",e.target.value)} style={inp}><option value="Vollzeit">Vollzeit</option><option value="Teilzeit">Teilzeit</option></select></Field>
          </div>
          <Field label="Tipo candidatura">
            <select value={form.type} onChange={e=>set("type",e.target.value)} style={inp}>
              <option value="elektronisch">Brieflich / elektronisch</option>
              <option value="persoenlich">Persönlich</option>
              <option value="telefonisch">Telefonisch</option>
            </select>
          </Field>
          <Field label="Link oferta"><input placeholder="https://..." value={form.link} onChange={e=>set("link",e.target.value)} style={inp}/></Field>
          <Field label="Notas / Resultado"><textarea placeholder="Contacto, resultado, próximos pasos…" value={form.notes} onChange={e=>set("notes",e.target.value)} style={{...inp, height:72, resize:"vertical"}}/></Field>
        </div>
        <div style={{ display:"flex", gap:8, marginTop:20, justifyContent:"space-between" }}>
          {!isNew && <button onClick={()=>onDelete(app.id)} style={{...btn, background:"#FEF2F2", color:"#EF4444", border:"1px solid #FECACA"}}>Eliminar</button>}
          <div style={{ display:"flex", gap:8, marginLeft:"auto" }}>
            <button onClick={onClose} style={{...btn, background:"#F3F4F6", color:"#374151"}}>Cancelar</button>
            <button disabled={saving} onClick={()=>{ if(!form.company||!form.role) return alert("Empresa y rol son obligatorios"); onSave({...form, id:app?.id||Date.now().toString()}); }}
              style={{...btn, background:"#1a1a2e", color:"#fff", opacity:saving?0.6:1}}>
              {saving ? "Guardando…" : isNew ? "Guardar" : "Actualizar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExportModal({ apps, onClose }) {
  const [info, setInfo] = useState({ name:"Salamao Amilcar Damian", ahv:"" });
  return (
    <div style={{ position:"fixed", inset:0, background:"#00000066", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, padding:16 }}>
      <div style={{ background:"#fff", borderRadius:16, padding:28, width:"100%", maxWidth:440, boxShadow:"0 20px 60px #0002" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <h2 style={{ margin:0, fontSize:17, fontWeight:700 }}>Exportar formulario RAV</h2>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:"#888" }}>×</button>
        </div>
        <div style={{ display:"grid", gap:12 }}>
          <Field label="Nombre (como en el AHV)"><input value={info.name} onChange={e=>setInfo({...info,name:e.target.value})} style={inp} placeholder="Apellido Nombre"/></Field>
          <Field label="AHV-Nr."><input value={info.ahv} onChange={e=>setInfo({...info,ahv:e.target.value})} style={inp} placeholder="756.XXXX.XXXX.XX"/></Field>
        </div>
        <div style={{ marginTop:14, padding:"10px 12px", background:"#F0FDF4", border:"1px solid #BBF7D0", borderRadius:8, fontSize:12, color:"#166534" }}>
          Una página por mes, formato oficial RAV. Se abre en nueva pestaña lista para imprimir y firmar.
        </div>
        <div style={{ display:"flex", gap:8, marginTop:20, justifyContent:"flex-end" }}>
          <button onClick={onClose} style={{...btn, background:"#F3F4F6", color:"#374151"}}>Cancelar</button>
          <button onClick={()=>{ if(!info.name) return alert("Introduce tu nombre"); exportRAVPdf(apps, info); onClose(); }}
            style={{...btn, background:"#1a1a2e", color:"#fff"}}>
            Generar PDF
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState(null);
  const [apps, setApps] = useState([]);
  const [rowMap, setRowMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [showExport, setShowExport] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [lastSync, setLastSync] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    initAuth().then(() => {
      setReady(true);
      const t = getStoredToken();
      if (t) { setToken(t); loadData(t); }
    });
  }, []);

  const loadData = async (t) => {
    setLoading(true); setError(null);
    try {
      await ensureHeaders(t);
      const [rows, map] = await Promise.all([fetchAllRows(t), fetchRowIndex(t)]);
      setApps(rows);
      setRowMap(map);
      setLastSync(new Date());
    } catch (e) {
      setError("Error cargando datos: " + e.message);
    }
    setLoading(false);
  };

  const signIn = async () => {
    try {
      const t = await requestToken(true);
      setToken(t);
      await loadData(t);
    } catch (e) { setError("Error conectando: " + e.message); }
  };

  const signOut = () => { clearToken(); setToken(null); setApps([]); };

  const handleSave = async (app) => {
    setSaving(true);
    try {
      if (rowMap[app.id]) {
        await updateApp(app, rowMap[app.id], token);
        setApps(prev => prev.map(a => a.id === app.id ? app : a));
      } else {
        await appendApp(app, token);
        setApps(prev => [app, ...prev]);
      }
      setLastSync(new Date());
      setModal(null);
      // Refresh row map
      const map = await fetchRowIndex(token);
      setRowMap(map);
    } catch (e) { alert("Error guardando: " + e.message); }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("¿Eliminar esta candidatura?")) return;
    try {
      if (rowMap[id]) await deleteApp(rowMap[id], token);
      setApps(prev => prev.filter(a => a.id !== id));
      setModal(null);
      const map = await fetchRowIndex(token);
      setRowMap(map);
    } catch (e) { alert("Error eliminando: " + e.message); }
  };

  const filtered = apps.filter(a => {
    const ms = filter === "all" || a.status === filter;
    const q = search.toLowerCase();
    return ms && (!q || [a.company,a.role,a.portal,a.notes].some(f=>f?.toLowerCase().includes(q)));
  });

  const counts = STATUSES.reduce((acc,s) => { acc[s.key]=apps.filter(a=>a.status===s.key).length; return acc; }, {});

  // ── Sign-in screen ──────────────────────────────────────────────────────────
  if (!token) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", fontFamily:"Inter, system-ui, sans-serif", background:"#F8F9FB" }}>
      <div style={{ textAlign:"center", maxWidth:380, padding:40 }}>
        <div style={{ fontSize:52, marginBottom:16 }}>📋</div>
        <h1 style={{ fontSize:24, fontWeight:800, color:"#1a1a2e", marginBottom:8 }}>Job Tracker</h1>
        <p style={{ color:"#6B7280", fontSize:14, lineHeight:1.7, marginBottom:28 }}>
          Sincroniza tus candidaturas con Google Sheets y genera el formulario RAV con un click.
        </p>
        {error && <div style={{ marginBottom:16, padding:"10px 14px", background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:8, fontSize:12, color:"#EF4444" }}>{error}</div>}
        <button onClick={signIn} disabled={!ready}
          style={{...btn, background:"#1a1a2e", color:"#fff", padding:"12px 28px", fontSize:14, display:"inline-flex", alignItems:"center", gap:10, opacity:ready?1:0.5}}>
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Conectar con Google
        </button>
        <p style={{ marginTop:14, fontSize:11, color:"#9CA3AF" }}>Solo accede a tu Google Sheet de candidaturas</p>
      </div>
    </div>
  );

  // ── Main screen ─────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily:"Inter, system-ui, sans-serif", background:"#F8F9FB", minHeight:"100vh", padding:"24px 20px" }}>
      <div style={{ maxWidth:860, margin:"0 auto" }}>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24, flexWrap:"wrap", gap:12 }}>
          <div>
            <h1 style={{ margin:0, fontSize:22, fontWeight:800, color:"#1a1a2e", letterSpacing:-0.5 }}>Mis Candidaturas</h1>
            <p style={{ margin:"4px 0 0", fontSize:12, color:"#9CA3AF" }}>
              {lastSync ? `↻ Sync ${lastSync.toLocaleTimeString("es-CH",{hour:"2-digit",minute:"2-digit"})} · ` : ""}
              <a href={`https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}`} target="_blank" rel="noreferrer" style={{ color:"#9CA3AF" }}>Ver Sheet ↗</a>
            </p>
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <button onClick={()=>loadData(token)} disabled={loading} style={{...btn, background:"#fff", color:"#1a1a2e", border:"1px solid #E5E7EB"}}>
              {loading ? "⟳" : "↻"} Actualizar
            </button>
            <button onClick={()=>setShowExport(true)} style={{...btn, background:"#fff", color:"#1a1a2e", border:"1px solid #E5E7EB"}}>
              📄 Exportar RAV
            </button>
            <button onClick={()=>setModal("new")} style={{...btn, background:"#1a1a2e", color:"#fff", padding:"10px 18px"}}>
              + Nueva
            </button>
            <button onClick={signOut} title="Cerrar sesión" style={{...btn, background:"#F3F4F6", color:"#6B7280", padding:"8px 12px"}}>⏻</button>
          </div>
        </div>

        {error && <div style={{ marginBottom:16, padding:"10px 14px", background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:8, fontSize:12, color:"#EF4444" }}>{error}</div>}

        {/* Stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:8, marginBottom:20 }}>
          {STATUSES.map(s => (
            <div key={s.key} onClick={()=>setFilter(filter===s.key?"all":s.key)}
              style={{ background:filter===s.key?s.bg:"#fff", border:`1px solid ${filter===s.key?s.color+"60":"#E5E7EB"}`, borderRadius:10, padding:"10px 12px", cursor:"pointer" }}>
              <div style={{ fontSize:20, fontWeight:800, color:s.color }}>{counts[s.key]||0}</div>
              <div style={{ fontSize:11, color:"#6B7280", fontWeight:600, marginTop:2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <input placeholder="Buscar empresa, rol, portal…" value={search} onChange={e=>setSearch(e.target.value)}
          style={{...inp, marginBottom:16, background:"#fff"}}/>

        {loading ? (
          <div style={{ textAlign:"center", padding:48, color:"#9CA3AF" }}>⟳ Cargando desde Google Sheets…</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:"center", padding:"48px 20px" }}>
            <div style={{ fontSize:36, marginBottom:12 }}>📋</div>
            <div style={{ fontSize:15, fontWeight:600, color:"#6B7280" }}>{apps.length===0 ? "Aún no hay candidaturas" : "Sin resultados"}</div>
          </div>
        ) : (
          <div style={{ display:"grid", gap:8 }}>
            {filtered.map(a => (
              <div key={a.id} onClick={()=>setModal(a)}
                style={{ background:"#fff", border:"1px solid #E5E7EB", borderRadius:12, padding:"14px 16px", cursor:"pointer", display:"grid", gridTemplateColumns:"1fr auto", gap:8, alignItems:"start" }}
                onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 16px #0001"}
                onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}>
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:4 }}>
                    <span style={{ fontWeight:700, fontSize:14, color:"#1a1a2e" }}>{a.company}</span>
                    <span style={{ fontSize:13, color:"#6B7280" }}>·</span>
                    <span style={{ fontSize:13, color:"#374151" }}>{a.role}</span>
                  </div>
                  <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
                    {a.portal && <span style={{ fontSize:11, color:"#9CA3AF" }}>📌 {a.portal}</span>}
                    <span style={{ fontSize:11, color:"#9CA3AF" }}>🗓 {a.date}</span>
                    <span style={{ fontSize:11, color:"#9CA3AF" }}>📝 {a.type==="elektronisch"?"Electrónica":a.type==="persoenlich"?"Presencial":"Telefónica"}</span>
                  </div>
                  {a.notes && <div style={{ fontSize:12, color:"#6B7280", marginTop:6 }}>{a.notes}</div>}
                </div>
                <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
                  <Badge status={a.status}/>
                  {a.link && <a href={a.link} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{ fontSize:11, color:"#3B82F6", textDecoration:"none" }}>Ver oferta ↗</a>}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop:20, padding:"12px 16px", background:"#FFFBEB", border:"1px solid #FDE68A", borderRadius:10, fontSize:12, color:"#92400E" }}>
          <strong>📋 RAV Menziken:</strong> Enviar formulario antes del día 5 de cada mes. &nbsp;
          <a href="https://www.ag.ch/media/kanton-aargau/dvi/dokumente/awa/awa/stellensuchende-arbeitslose/informationen-rav/716-007-d-v60-nachweis-arbeitsbemuehungen-ausfuellbar.pdf"
            target="_blank" rel="noreferrer" style={{ color:"#92400E" }}>Formulario oficial ↗</a>
        </div>
      </div>

      {modal && <Modal app={modal==="new"?null:modal} onClose={()=>setModal(null)} onSave={handleSave} onDelete={handleDelete} saving={saving}/>}
      {showExport && <ExportModal apps={apps} onClose={()=>setShowExport(false)}/>}
    </div>
  );
}
