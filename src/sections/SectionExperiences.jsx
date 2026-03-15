import { useState, useEffect } from 'react'
import { C } from '../data.js'
import { useTheme } from '../ThemeContext.jsx'

export default function SectionExperiences({ cv, setCV }) {
  const { t } = useTheme()
  const [isNarrow, setIsNarrow] = useState(() => window.innerWidth < 520)
  useEffect(() => {
    const handler = () => setIsNarrow(window.innerWidth < 520)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  const inp = (bold, color) => ({
    width: '100%', padding: '7px 10px', borderRadius: 5,
    border: `1.5px solid ${t.border}`, fontSize: 13,
    fontFamily: 'Verdana,sans-serif', outline: 'none',
    background: t.bgInput, color: color || t.text,
    fontWeight: bold ? 700 : 400,
  })
  const update = (i, f, v) => {
    const a = [...cv.experiences]; a[i] = { ...a[i], [f]: v }
    setCV(p => ({ ...p, experiences: a }))
  }
  const move = (i, dir) => {
    const newIdx = i + dir
    if (newIdx < 0 || newIdx >= cv.experiences.length) return
    const a = [...cv.experiences]; [a[i], a[newIdx]] = [a[newIdx], a[i]]
    setCV(p => ({ ...p, experiences: a }))
  }

  return (
    <div>
      {cv.experiences.map((exp, i) => (
        <div key={i} style={{ background: t.bgCard, borderRadius: 10, padding: 16, marginBottom: 14, border: `1px solid ${t.border}`, borderLeft: `4px solid ${C.teal}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.teal }}>#{i + 1}</span>
            <div style={{ display: 'flex', gap: 5 }}>
              {i > 0 && <button onClick={() => move(i,-1)} style={{ background: t.bgHover, border: 'none', borderRadius: 5, padding: '3px 9px', cursor: 'pointer', color: t.text }}>↑</button>}
              {i < cv.experiences.length-1 && <button onClick={() => move(i,1)} style={{ background: t.bgHover, border: 'none', borderRadius: 5, padding: '3px 9px', cursor: 'pointer', color: t.text }}>↓</button>}
              <button onClick={() => setCV(p => ({ ...p, experiences: p.experiences.filter((_,j) => j !== i) }))}
                style={{ background: '#fee', color: '#c00', border: 'none', borderRadius: 5, padding: '3px 9px', fontSize: 11, cursor: 'pointer' }}>✕</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : '120px 1fr', gap: '0 14px', marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 9, color: C.teal, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Période</label>
              <input value={exp.periode} onChange={e => update(i,'periode',e.target.value)} style={inp(true, C.orangeDark)}
                onFocus={e=>(e.target.style.border=`1.5px solid ${C.teal}`)} onBlur={e=>(e.target.style.border=`1.5px solid ${t.border}`)} />
            </div>
            <div>
              <label style={{ fontSize: 9, color: C.teal, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Entreprise</label>
              <input value={exp.entreprise} onChange={e => update(i,'entreprise',e.target.value)} style={inp(true)}
                onFocus={e=>(e.target.style.border=`1.5px solid ${C.teal}`)} onBlur={e=>(e.target.style.border=`1.5px solid ${t.border}`)} />
            </div>
          </div>
          <label style={{ fontSize: 9, color: C.teal, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Poste / Mission</label>
          <textarea value={exp.poste} rows={2} onChange={e => update(i,'poste',e.target.value)}
            style={{ ...inp(), resize: 'vertical', lineHeight: 1.5 }}
            onFocus={e=>(e.target.style.border=`1.5px solid ${C.teal}`)} onBlur={e=>(e.target.style.border=`1.5px solid ${t.border}`)} />
        </div>
      ))}
      <button onClick={() => setCV(p => ({ ...p, experiences: [{ periode:'',entreprise:'',poste:'' }, ...p.experiences] }))}
        style={{ background: `${C.teal}18`, color: C.teal, border: `1.5px dashed ${C.teal}`, borderRadius: 8, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer', width: '100%' }}>
        + Ajouter une expérience
      </button>
    </div>
  )
}
