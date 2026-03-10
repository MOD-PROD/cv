import { useState, useEffect } from 'react'
import { C, initialCV } from './data.js'
import { useTheme } from './ThemeContext.jsx'
import { useSlots } from './hooks/useSlots.js'
import { printCV } from './utils/printCV.js'
import { GhostingProvider } from './GhostingContext.jsx'
import CVPreview        from './components/CVPreview.jsx'
import SlotsPanel       from './components/SlotsPanel.jsx'
import CloudPanel       from './components/CloudPanel.jsx'
import SectionIdentite    from './sections/SectionIdentite.jsx'
import SectionProfil      from './sections/SectionProfil.jsx'
import SectionCompetences from './sections/SectionCompetences.jsx'
import SectionFormations  from './sections/SectionFormations.jsx'
import SectionExperiences from './sections/SectionExperiences.jsx'

const SECTIONS = [
  { id: 'identite',    label: 'Identité',      icon: '👤' },
  { id: 'profil',      label: 'Profil',         icon: '✍️' },
  { id: 'competences', label: 'Compétences',    icon: '⚡' },
  { id: 'formations',  label: 'Formations',     icon: '🎓' },
  { id: 'experiences', label: 'Expériences',    icon: '💼' },
  { id: 'slots',       label: 'Sauvegardes',    icon: '🗂️' },
  { id: 'cloud',       label: 'Cloud',          icon: '👻' },
]

const MOBILE_SECTIONS = SECTIONS.filter(s => s.id !== 'slots' && s.id !== 'cloud')

export default function App() {
  const { dark, setDark, t } = useTheme()
  const [cv, setCV]               = useState(JSON.parse(JSON.stringify(initialCV)))
  const [active, setActive]       = useState('identite')
  const [showPreview, setShowPreview] = useState(false)
  const [isMobile, setIsMobile]   = useState(window.innerWidth < 768)
  const [isTablet, setIsTablet]   = useState(window.innerWidth < 1140)

  const slotsHook = useSlots(cv, setCV)

  useEffect(() => {
    const h = () => { setIsMobile(window.innerWidth < 768); setIsTablet(window.innerWidth < 1140) }
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])

  const previewPanelW = isTablet ? 340 : 430
  const scale = previewPanelW / 794
  const activeSection = SECTIONS.find(s => s.id === active)

  const hBtn = (bg, color, bold) => ({
    background: bg, color, border: 'none', borderRadius: 8,
    padding: '7px 12px', fontSize: 13, fontWeight: bold ? 700 : 400,
    cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'Verdana, sans-serif',
  })

  const EditorContent = () => (
    <>
      {active === 'identite'    && <SectionIdentite    cv={cv} setCV={setCV} />}
      {active === 'profil'      && <SectionProfil      cv={cv} setCV={setCV} />}
      {active === 'competences' && <SectionCompetences cv={cv} setCV={setCV} />}
      {active === 'formations'  && <SectionFormations  cv={cv} setCV={setCV} />}
      {active === 'experiences' && <SectionExperiences cv={cv} setCV={setCV} />}
      {active === 'slots'       && <SlotsPanel {...slotsHook} />}
      {active === 'cloud'       && <CloudPanel cv={cv} setCV={setCV} />}
    </>
  )

  return (
    <GhostingProvider>
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: t.bg, fontFamily: 'Verdana, Geneva, sans-serif', transition: 'background 0.3s, color 0.3s' }}>

      {/* ══ HEADER ══ */}
      <header style={{
        background: C.teal, padding: isMobile ? '9px 12px' : '10px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        boxShadow: '0 2px 12px rgba(72,182,168,0.35)', flexShrink: 0, zIndex: 20, gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div style={{ width: 32, height: 32, background: 'rgba(255,255,255,0.2)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0 }}>📄</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: isMobile ? 14 : 16, fontWeight: 700, fontFamily: 'Georgia, serif' }}>CV Editor</div>
            {!isMobile && <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>{cv.prenom} {cv.nom}</div>}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexShrink: 0 }}>
          <button onClick={() => setActive('slots')}
            style={hBtn(active === 'slots' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.15)', '#fff')}
            title="Sauvegardes">
            {isMobile ? '🗂️' : '🗂️ Sauvegardes'}
          </button>

          <button onClick={() => setActive('cloud')}
            style={hBtn(active === 'cloud' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.15)', '#fff')}
            title="Cloud GhostingDB">
            {isMobile ? '👻' : '👻 Cloud'}
          </button>

          {!isMobile && (
            <button onClick={() => setShowPreview(v => !v)}
              style={hBtn(showPreview ? C.orangeDark : 'rgba(255,255,255,0.18)', '#fff')}>
              {showPreview ? '✕ Aperçu' : '👁 Aperçu'}
            </button>
          )}

          <button onClick={() => setDark(d => !d)} style={hBtn('rgba(255,255,255,0.15)', '#fff')} title={dark ? 'Mode clair' : 'Mode sombre'}>
            {dark ? '☀️' : '🌙'}
          </button>

          <button onClick={() => { if (window.confirm('Réinitialiser le CV ?')) setCV(JSON.parse(JSON.stringify(initialCV))) }}
            style={hBtn('rgba(255,255,255,0.12)', '#fff')} title="Réinitialiser">↺</button>

          <button onClick={() => printCV(cv)} style={hBtn(C.orangeDark, '#fff', true)}>
            {isMobile ? '🖨️' : '🖨️ PDF'}
          </button>
        </div>
      </header>

      {/* ══ BODY ══ */}
      {isMobile ? (
        <MobileLayout cv={cv} setCV={setCV} active={active} setActive={setActive}
          showPreview={showPreview} setShowPreview={setShowPreview}
          slotsHook={slotsHook} t={t} EditorContent={EditorContent} activeSection={activeSection} />
      ) : (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <nav style={{
            width: isTablet ? 58 : 195,
            background: t.bgNav, borderRight: `1px solid ${t.border}`,
            padding: isTablet ? '10px 5px' : '12px 10px',
            flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 2,
            transition: 'background 0.3s',
          }}>
            {SECTIONS.map(s => (
              <button key={s.id} onClick={() => setActive(s.id)} title={s.label} style={{
                display: 'flex', alignItems: 'center',
                gap: isTablet ? 0 : 8,
                justifyContent: isTablet ? 'center' : 'flex-start',
                width: '100%', padding: isTablet ? '9px 0' : '9px 12px',
                borderRadius: 8, border: 'none', cursor: 'pointer',
                fontSize: isTablet ? 18 : 13,
                fontWeight: active === s.id ? 700 : 400,
                background: active === s.id ? `${C.teal}20` : 'transparent',
                color: active === s.id ? C.teal : t.textSub,
                borderLeft: isTablet ? 'none' : (active === s.id ? `3px solid ${C.teal}` : '3px solid transparent'),
                transition: 'all 0.15s',
              }}>
                <span>{s.icon}</span>
                {!isTablet && s.label}
              </button>
            ))}
          </nav>

          <main style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', background: t.bgPanel, transition: 'background 0.3s' }}>
            <div style={{ marginBottom: 18, paddingBottom: 10, borderBottom: `2px solid ${C.teal}` }}>
              <h2 style={{ fontSize: 17, color: C.teal, fontFamily: 'Georgia, serif', fontWeight: 700 }}>
                {activeSection?.icon} {activeSection?.label}
              </h2>
            </div>
            <div style={{ background: t.bgCard, borderRadius: 14, padding: isTablet ? '18px' : '24px 28px', boxShadow: t.shadow, maxWidth: 740, transition: 'background 0.3s' }}>
              <EditorContent />
            </div>
          </main>

          {showPreview && (
            <div style={{ width: previewPanelW + 32, background: '#111', overflowY: 'auto', flexShrink: 0, borderLeft: `1px solid ${t.border}` }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid #222' }}>
                <span style={{ color: C.teal, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Aperçu live</span>
              </div>
              <div style={{ padding: 16, display: 'flex', justifyContent: 'center' }}>
                <div style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.6)' }}>
                  <CVPreview cv={cv} scale={scale} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <input ref={slotsHook.fileInputRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={slotsHook.handleFileChange} />
    </div>
    </GhostingProvider>
  )
}

function MobileLayout({ cv, setCV, active, setActive, showPreview, setShowPreview, slotsHook, t, EditorContent, activeSection }) {
  const scale = (window.innerWidth - 32) / 794
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 12px 4px' }}>
        {showPreview ? (
          <div>
            <div style={{ textAlign: 'center', color: C.teal, fontSize: 11, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Aperçu</div>
            <div style={{ overflowX: 'auto' }}><CVPreview cv={cv} scale={scale} /></div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: 14, paddingBottom: 10, borderBottom: `2px solid ${C.teal}`, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 18 }}>{activeSection?.icon}</span>
              <h2 style={{ fontSize: 15, color: C.teal, fontFamily: 'Georgia, serif', fontWeight: 700 }}>{activeSection?.label}</h2>
            </div>
            <div style={{ background: t.bgCard, borderRadius: 12, padding: 16, boxShadow: t.shadow }}>
              <EditorContent />
            </div>
          </div>
        )}
      </div>

      <nav style={{ background: t.bgNav, borderTop: `1px solid ${t.border}`, display: 'flex', flexShrink: 0, paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {MOBILE_SECTIONS.map(s => (
          <button key={s.id} onClick={() => { setActive(s.id); setShowPreview(false) }} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1,
            padding: '7px 2px', border: 'none',
            borderTop: active === s.id && !showPreview ? `3px solid ${C.teal}` : '3px solid transparent',
            background: 'transparent',
            color: active === s.id && !showPreview ? C.teal : t.textSub,
            cursor: 'pointer', fontWeight: active === s.id && !showPreview ? 700 : 400,
          }}>
            <span style={{ fontSize: 17 }}>{s.icon}</span>
            <span style={{ fontSize: 8, whiteSpace: 'nowrap' }}>
              {s.label.length > 7 ? s.label.slice(0, 6) + '…' : s.label}
            </span>
          </button>
        ))}
        <button onClick={() => setShowPreview(v => !v)} style={{
          flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1,
          padding: '7px 2px', border: 'none',
          borderTop: showPreview ? `3px solid ${C.orangeDark}` : '3px solid transparent',
          background: 'transparent', color: showPreview ? C.orangeDark : t.textSub, cursor: 'pointer',
        }}>
          <span style={{ fontSize: 17 }}>👁️</span>
          <span style={{ fontSize: 8 }}>Aperçu</span>
        </button>
      </nav>
    </div>
  )
}
