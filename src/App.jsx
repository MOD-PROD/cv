import { useState, useEffect, useCallback } from 'react'
import { C, initialCV } from './data.js'
import { useTheme } from './ThemeContext.jsx'
import { printCV } from './utils/printCV.js'
import { GhostingProvider, useGhosting } from './GhostingContext.jsx'
import CVPreview        from './components/CVPreview.jsx'
import CloudPanel, { SaveStatusBadge } from './components/CloudPanel.jsx'
import SectionIdentite    from './sections/SectionIdentite.jsx'
import SectionProfil      from './sections/SectionProfil.jsx'
import SectionCompetences from './sections/SectionCompetences.jsx'
import SectionFormations  from './sections/SectionFormations.jsx'
import SectionExperiences from './sections/SectionExperiences.jsx'

const SECTIONS = [
  { id: 'identite',    label: 'Identité',    icon: '👤' },
  { id: 'profil',      label: 'Profil',      icon: '✍️' },
  { id: 'competences', label: 'Compétences', icon: '⚡' },
  { id: 'formations',  label: 'Formations',  icon: '🎓' },
  { id: 'experiences', label: 'Expériences', icon: '💼' },
  { id: 'cloud',       label: 'Cloud',       icon: '👻' },
]

const MOBILE_SECTIONS = SECTIONS.filter(s => s.id !== 'cloud')

function AppInner() {
  const { dark, setDark, t } = useTheme()
  const { autosave, saves, cloudLoad } = useGhosting()

  const [cv, setCV]                   = useState(JSON.parse(JSON.stringify(initialCV)))
  const [active, setActive]           = useState('identite')
  const [showPreview, setShowPreview] = useState(false)
  const [isMobile, setIsMobile]       = useState(window.innerWidth < 768)
  const [isTablet, setIsTablet]       = useState(window.innerWidth < 1140)
  // 0 = live (current edit), 1..n = saves[n-1] (older versions)
  const [previewIdx, setPreviewIdx]   = useState(0)
  const [previewCV, setPreviewCV]     = useState(null)

  useEffect(() => {
    const h = () => { setIsMobile(window.innerWidth < 768); setIsTablet(window.innerWidth < 1140) }
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])

  // Reset to live when new save lands
  useEffect(() => { setPreviewIdx(0); setPreviewCV(null) }, [saves.length])

  const setAndSave = (next) => {
    const val = typeof next === 'function' ? next(cv) : next
    setCV(val)
    autosave(val)
  }

  // Navigate preview: prev = older, next = newer/live
  const navigatePreview = useCallback(async (dir) => {
    const total = saves.length  // 0 = live, 1..total = versions
    const next = previewIdx + dir
    if (next < 0 || next > total) return
    setPreviewIdx(next)
    if (next === 0) {
      setPreviewCV(null) // live
    } else {
      try {
        const data = await cloudLoad(saves[next - 1].recordId)
        setPreviewCV(data || null)
      } catch { setPreviewCV(null) }
    }
  }, [previewIdx, saves, cloudLoad])

  const displayCV = previewIdx === 0 ? cv : (previewCV || cv)
  const previewLabel = previewIdx === 0
    ? 'Live'
    : `v${saves.length - previewIdx + 1} · ${fmtShort(saves[previewIdx - 1]?.savedAt)}`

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
      {active === 'identite'    && <SectionIdentite    cv={cv} setCV={setAndSave} />}
      {active === 'profil'      && <SectionProfil      cv={cv} setCV={setAndSave} />}
      {active === 'competences' && <SectionCompetences cv={cv} setCV={setAndSave} />}
      {active === 'formations'  && <SectionFormations  cv={cv} setCV={setAndSave} />}
      {active === 'experiences' && <SectionExperiences cv={cv} setCV={setAndSave} />}
      {active === 'cloud'       && <CloudPanel cv={cv} setCV={setAndSave} />}
    </>
  )

  // Preview panel with navigation arrows
  const PreviewPanel = () => (
    <div style={{ width: previewPanelW + 32, background: '#111', overflowY: 'auto', flexShrink: 0, borderLeft: `1px solid ${t.border}`, display: 'flex', flexDirection: 'column' }}>
      {/* Header with nav */}
      <div style={{ padding: '8px 12px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <button
          onClick={() => navigatePreview(1)}
          disabled={previewIdx >= saves.length}
          title="Version précédente"
          style={navArrowStyle(previewIdx < saves.length)}
        >←</button>

        <div style={{ textAlign: 'center' }}>
          <div style={{ color: previewIdx === 0 ? C.teal : '#e0b84a', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
            {previewLabel}
          </div>
          {saves.length > 0 && (
            <div style={{ color: '#555', fontSize: 9, marginTop: 1 }}>
              {previewIdx === 0 ? `${saves.length} version${saves.length > 1 ? 's' : ''} saved` : `← plus récent  ·  plus ancien →`}
            </div>
          )}
        </div>

        <button
          onClick={() => navigatePreview(-1)}
          disabled={previewIdx === 0}
          title="Version suivante (plus récente)"
          style={navArrowStyle(previewIdx > 0)}
        >→</button>
      </div>

      {/* CV preview */}
      <div style={{ padding: 16, display: 'flex', justifyContent: 'center' }}>
        <div style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.6)', opacity: previewIdx > 0 && !previewCV ? 0.4 : 1, transition: 'opacity .2s' }}>
          <CVPreview cv={displayCV} scale={scale} />
        </div>
      </div>
    </div>
  )

  return (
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
          {!isMobile && <SaveStatusBadge />}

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
        <MobileLayout cv={cv} setCV={setAndSave} active={active} setActive={setActive}
          showPreview={showPreview} setShowPreview={setShowPreview}
          t={t} EditorContent={EditorContent} activeSection={activeSection}
          displayCV={displayCV} previewIdx={previewIdx} previewLabel={previewLabel}
          navigatePreview={navigatePreview} saves={saves} />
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

          {showPreview && <PreviewPanel />}
        </div>
      )}
    </div>
  )
}

function navArrowStyle(active) {
  return {
    background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
    border: '1px solid ' + (active ? '#444' : '#2a2a2a'),
    color: active ? '#fff' : '#333',
    borderRadius: 7, width: 30, height: 30,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: active ? 'pointer' : 'not-allowed',
    fontSize: 16, fontWeight: 700, transition: 'all .15s', flexShrink: 0,
  }
}

function fmtShort(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    + ' · ' + d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
}

export default function App() {
  return (
    <GhostingProvider>
      <AppInner />
    </GhostingProvider>
  )
}

function MobileLayout({ cv, setCV, active, setActive, showPreview, setShowPreview, t, EditorContent, activeSection, displayCV, previewIdx, previewLabel, navigatePreview, saves }) {
  const scale = (window.innerWidth - 32) / 794
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 12px 4px' }}>
        {showPreview ? (
          <div>
            {/* Nav arrows */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <button onClick={() => navigatePreview(1)} disabled={previewIdx >= saves.length} style={navArrowStyle(previewIdx < saves.length)}>←</button>
              <div style={{ textAlign: 'center' }}>
                <div style={{ color: previewIdx === 0 ? C.teal : '#e0b84a', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>{previewLabel}</div>
              </div>
              <button onClick={() => navigatePreview(-1)} disabled={previewIdx === 0} style={navArrowStyle(previewIdx > 0)}>→</button>
            </div>
            <div style={{ overflowX: 'auto' }}><CVPreview cv={displayCV} scale={scale} /></div>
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
            <span style={{ fontSize: 8, whiteSpace: 'nowrap' }}>{s.label.length > 7 ? s.label.slice(0, 6) + '…' : s.label}</span>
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
