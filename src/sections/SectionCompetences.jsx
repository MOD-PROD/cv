import { useState } from 'react'
import { C } from '../data.js'
import { useTheme } from '../ThemeContext.jsx'

export default function SectionCompetences({ cv, setCV }) {
  const { t } = useTheme()
  const [newCat, setNewCat] = useState('')

  const inp = {
    flex: 1, padding: '7px 10px', borderRadius: 5,
    border: `1.5px solid ${t.border}`, fontSize: 13,
    fontFamily: 'Verdana, sans-serif', outline: 'none',
    background: t.bgInput, color: t.text,
  }

  const renameCat = (old, name) => {
    const entries = Object.entries(cv.competences)
    const i = entries.findIndex(([k]) => k === old)
    entries[i] = [name, entries[i][1]]
    setCV(p => ({ ...p, competences: Object.fromEntries(entries) }))
  }
  const updateItem = (cat, i, v) => {
    const items = [...cv.competences[cat]]; items[i] = v
    setCV(p => ({ ...p, competences: { ...p.competences, [cat]: items } }))
  }
  const removeItem = (cat, i) =>
    setCV(p => ({ ...p, competences: { ...p.competences, [cat]: p.competences[cat].filter((_, j) => j !== i) } }))
  const addItem = (cat) =>
    setCV(p => ({ ...p, competences: { ...p.competences, [cat]: [...p.competences[cat], ''] } }))
  const removeCat = (cat) => {
    const c = { ...cv.competences }; delete c[cat]
    setCV(p => ({ ...p, competences: c }))
  }
  const addCat = () => {
    if (!newCat.trim()) return
    setCV(p => ({ ...p, competences: { ...p.competences, [newCat.trim()]: [] } }))
    setNewCat('')
  }

  return (
    <div>
      {Object.entries(cv.competences).map(([cat, items]) => (
        <div key={cat} style={{ marginBottom: 20, background: t.bgCard, borderRadius: 10, padding: 16, border: `1px solid ${t.border}`, borderLeft: `4px solid ${C.teal}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <input
              value={cat}
              onChange={e => renameCat(cat, e.target.value)}
              style={{ fontSize: 13, fontWeight: 700, color: t.text, background: 'transparent', border: 'none', borderBottom: `2px solid ${C.teal}`, outline: 'none', padding: '2px 0', minWidth: 120 }}
            />
            <button onClick={() => removeCat(cat)} style={{ background: '#fee', color: '#c00', border: 'none', borderRadius: 5, padding: '3px 10px', fontSize: 12, cursor: 'pointer' }}>
              ✕
            </button>
          </div>
          {items.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'center' }}>
              <span style={{ color: C.teal, flexShrink: 0 }}>•</span>
              <input value={item} onChange={e => updateItem(cat, i, e.target.value)} style={inp}
                onFocus={e => (e.target.style.border = `1.5px solid ${C.teal}`)}
                onBlur={e => (e.target.style.border = `1.5px solid ${t.border}`)} />
              <button onClick={() => removeItem(cat, i)} style={{ background: 'none', border: 'none', color: t.textSub, cursor: 'pointer', fontSize: 18 }}>×</button>
            </div>
          ))}
          <button onClick={() => addItem(cat)} style={{ marginTop: 4, background: `${C.teal}18`, color: C.teal, border: `1px dashed ${C.teal}`, borderRadius: 5, padding: '5px 14px', fontSize: 12, cursor: 'pointer', fontWeight: 700 }}>
            + Ajouter
          </button>
        </div>
      ))}
      <div style={{ background: t.bgCard, borderRadius: 10, padding: 16, border: `2px dashed ${C.teal}` }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: t.textSub, marginBottom: 8 }}>+ Nouvelle catégorie</div>
        <input placeholder="Nom…" value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCat()}
          style={{ ...inp, flex: 'none', width: '100%', marginBottom: 8 }} />
        <button onClick={addCat} style={{ background: C.teal, color: '#fff', border: 'none', borderRadius: 7, padding: '8px 20px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          Créer
        </button>
      </div>
    </div>
  )
}
