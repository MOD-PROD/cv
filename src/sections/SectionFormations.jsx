import { C } from '../data.js'
import { useTheme } from '../ThemeContext.jsx'

export default function SectionFormations({ cv, setCV }) {
  const { t } = useTheme()
  const inp = (bold, color) => ({
    width: '100%', padding: '8px 10px', borderRadius: 5,
    border: `1.5px solid ${t.border}`, fontSize: 13,
    fontFamily: 'Verdana,sans-serif', outline: 'none',
    background: t.bgInput, color: color || t.text,
    fontWeight: bold ? 700 : 400,
  })
  const update = (i, f, v) => {
    const a = [...cv.formations]; a[i] = { ...a[i], [f]: v }
    setCV(p => ({ ...p, formations: a }))
  }
  return (
    <div>
      {cv.formations.map((f, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 14, background: t.bgCard, borderRadius: 10, padding: 14, border: `1px solid ${t.border}`, borderLeft: `4px solid ${C.teal}`, alignItems: 'flex-start' }}>
          <div style={{ width: 80, flexShrink: 0 }}>
            <label style={{ fontSize: 9, color: C.teal, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Année</label>
            <input value={f.annee} onChange={e => update(i, 'annee', e.target.value)} style={inp(true, C.orangeDark)}
              onFocus={e => (e.target.style.border = `1.5px solid ${C.teal}`)}
              onBlur={e => (e.target.style.border = `1.5px solid ${t.border}`)} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 9, color: C.teal, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Description</label>
            <input value={f.description} onChange={e => update(i, 'description', e.target.value)} style={inp()}
              onFocus={e => (e.target.style.border = `1.5px solid ${C.teal}`)}
              onBlur={e => (e.target.style.border = `1.5px solid ${t.border}`)} />
          </div>
          <button onClick={() => setCV(p => ({ ...p, formations: p.formations.filter((_, j) => j !== i) }))}
            style={{ background: '#fee', color: '#c00', border: 'none', borderRadius: 5, padding: '7px 10px', fontSize: 14, cursor: 'pointer', marginTop: 18 }}>✕</button>
        </div>
      ))}
      <button onClick={() => setCV(p => ({ ...p, formations: [...p.formations, { annee: '', description: '' }] }))}
        style={{ background: `${C.teal}18`, color: C.teal, border: `1.5px dashed ${C.teal}`, borderRadius: 8, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer', width: '100%' }}>
        + Ajouter une formation
      </button>
    </div>
  )
}
