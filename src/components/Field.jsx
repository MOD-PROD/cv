import { useTheme } from '../ThemeContext.jsx'

export default function Field({ label, value, onChange, multiline = false, rows = 3 }) {
  const theme = useTheme()
  if (!theme) return null
  const { t } = theme

  const base = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 7,
    border: `1.5px solid ${t.border}`,
    fontSize: 14,
    fontFamily: 'Verdana, sans-serif',
    outline: 'none',
    background: t.bgInput,
    color: t.text,
    transition: 'border 0.2s, background 0.2s',
    WebkitAppearance: 'none',
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: t.textLabel, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 5 }}>
        {label}
      </label>
      {multiline ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          rows={rows}
          style={{ ...base, resize: 'vertical', lineHeight: 1.5 }}
          onFocus={e => (e.target.style.border = `1.5px solid ${t.borderFocus}`)}
          onBlur={e => (e.target.style.border = `1.5px solid ${t.border}`)}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          style={base}
          onFocus={e => (e.target.style.border = `1.5px solid ${t.borderFocus}`)}
          onBlur={e => (e.target.style.border = `1.5px solid ${t.border}`)}
        />
      )}
    </div>
  )
}
