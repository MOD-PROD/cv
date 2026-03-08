import { C } from '../data.js'

// Replicates exactly the original SVG layout:
// - Left teal column (16.8% width): contact + experiences
// - Right white area: name header + orange title bar + profile + competences + formations

export default function CVPreview({ cv, scale = 1 }) {
  const W = 794   // original SVG width
  const H = 1123  // original SVG height

  // Left column width as % — from SVG: teal bar x=4 to 133.5
  const leftW = 159  // px in SVG units (right edge of teal sidebar content zone)

  const s = {
    page: {
      position: 'relative',
      width: W * scale,
      height: H * scale,
      fontFamily: 'Verdana, Geneva, sans-serif',
      background: '#ffffff',
      overflow: 'hidden',
      flexShrink: 0,
    },
    // Teal left sidebar
    tealCol: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: 134 * scale,
      height: '100%',
      background: C.teal,
    },
    // Orange experience title bar (small strip at top of left col)
    expTitleBar: {
      position: 'absolute',
      left: 8 * scale,
      top: 257 * scale,
      width: 115 * scale,
      height: 30 * scale,
      background: C.orangeDark,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    },
    expTitleText: {
      color: C.white,
      fontSize: 8 * scale,
      fontWeight: '700',
      fontFamily: 'Verdana',
      textAlign: 'center',
      lineHeight: 1.3,
    },
    // Name block (right area top)
    nameBlock: {
      position: 'absolute',
      left: 193 * scale,
      top: 30 * scale,
    },
    namePrenom: {
      fontFamily: 'Corbel, Georgia, serif',
      fontSize: 40 * scale,
      fontWeight: '700',
      color: C.orangeName,
      lineHeight: 1,
    },
    nameNom: {
      fontFamily: 'Corbel, Georgia, serif',
      fontSize: 40 * scale,
      fontWeight: '700',
      color: C.orangeName,
      lineHeight: 1,
    },
    // Subtitle (right of name)
    subtitleBlock: {
      position: 'absolute',
      left: 458 * scale,
      top: 30 * scale,
      width: 310 * scale,
    },
    subtitleText: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 12 * scale,
      color: C.orangeSub,
      lineHeight: 1.4,
      whiteSpace: 'pre-line',
    },
    // Orange title bar (across right area)
    titleBar: {
      position: 'absolute',
      left: 159 * scale,
      top: 120 * scale,
      width: 608 * scale,
      height: 100 * scale,
      background: C.orangeDark,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleText: {
      fontFamily: 'Corbel, Georgia, serif',
      fontSize: 20 * scale,
      fontWeight: '700',
      color: C.white,
      textAlign: 'center',
      lineHeight: 1.5,
    },
    // Teal section title bars (inside right column)
    tealBar: {
      background: C.teal,
      height: 25 * scale,
      display: 'flex',
      alignItems: 'center',
      paddingLeft: 8 * scale,
      marginBottom: 8 * scale,
    },
    tealBarText: {
      fontFamily: 'Corbel, Georgia, serif',
      fontSize: 12 * scale,
      fontWeight: '700',
      color: C.white,
    },
  }

  const textStyle = (size, weight = 'normal', color = C.black) => ({
    fontSize: size * scale,
    fontWeight: weight,
    color,
    fontFamily: 'Verdana, Geneva, sans-serif',
    lineHeight: 1.45,
  })

  const bullet = '•'

  return (
    <div style={s.page}>
      {/* ── Teal left sidebar ── */}
      <div style={s.tealCol} />

      {/* ── Left col content ── */}
      {/* Contact info */}
      <div style={{ position: 'absolute', left: 15 * scale, top: 95 * scale, width: 120 * scale }}>
        <div style={textStyle(9, 'normal', C.black)}>{cv.adresse}</div>
        <div style={textStyle(9, 'normal', C.black)}>{cv.ville}</div>
        <div style={{ marginTop: 12 * scale, ...textStyle(9, 'normal', C.black) }}>
          Tél : {cv.telephone}
        </div>
        <div style={{ marginTop: 12 * scale, ...textStyle(9, 'normal', C.black) }}>
          Née le {cv.naissance}
        </div>
        <div style={{ marginTop: 12 * scale, ...textStyle(9, 'normal', C.black) }}>
          {cv.permis}
        </div>
      </div>

      {/* EXPERIENCES PROFESSIONNELLES title bar */}
      <div style={s.expTitleBar}>
        <div style={s.expTitleText}>EXPERIENCES<br/>PROFESSIONNELLES</div>
      </div>

      {/* Experience list */}
      <div style={{ position: 'absolute', left: 15 * scale, top: 300 * scale, width: 125 * scale }}>
        {cv.experiences.map((exp, i) => (
          <div key={i} style={{ marginBottom: 20 * scale }}>
            <div style={textStyle(9, '700', C.black)}>{exp.periode}</div>
            <div style={textStyle(9, '700', C.black)}>{exp.entreprise}</div>
            <div style={{ ...textStyle(9, 'normal', C.black), whiteSpace: 'pre-line' }}>{exp.poste}</div>
          </div>
        ))}
      </div>

      {/* ── Right col ── */}

      {/* Name */}
      <div style={s.nameBlock}>
        <div style={s.namePrenom}>{cv.prenom}</div>
        <div style={s.nameNom}>{cv.nom}</div>
      </div>

      {/* Subtitle */}
      <div style={s.subtitleBlock}>
        <div style={s.subtitleText}>{cv.sousTitre}</div>
      </div>

      {/* Orange title bar */}
      <div style={s.titleBar}>
        <div style={s.titleText}>{cv.titre1}</div>
        <div style={s.titleText}>{cv.titre2}</div>
      </div>

      {/* Profile text */}
      <div style={{ position: 'absolute', left: 193 * scale, top: 228 * scale, width: 565 * scale }}>
        <div style={{ ...textStyle(9, 'normal', C.black), whiteSpace: 'pre-line' }}>{cv.profil}</div>
      </div>

      {/* Teal separator line below profile */}
      <div style={{ position: 'absolute', left: 159 * scale, top: 325 * scale, width: 607 * scale, height: 2 * scale, background: C.teal }} />

      {/* COMPETENCES section */}
      <div style={{ position: 'absolute', left: 159 * scale, top: 330 * scale, width: 607 * scale }}>
        {/* Section title */}
        <div style={{ ...s.tealBar, marginBottom: 12 * scale }}>
          <span style={s.tealBarText}>COMPÉTENCES</span>
        </div>

        {Object.entries(cv.competences).map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: 10 * scale }}>
            {/* Teal underline for category */}
            <div style={{ borderBottom: `1.5px solid ${C.teal}`, paddingBottom: 2 * scale, marginBottom: 5 * scale }}>
              <span style={textStyle(9, '700', C.black)}>{cat}</span>
            </div>
            {items.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 6 * scale, marginBottom: 2 * scale }}>
                <span style={{ ...textStyle(9, 'normal', C.black), flexShrink: 0 }}>{bullet}</span>
                <span style={textStyle(9, 'normal', C.black)}>{item}</span>
              </div>
            ))}
          </div>
        ))}

        {/* FORMATIONS section */}
        <div style={{ marginTop: 12 * scale }}>
          <div style={{ ...s.tealBar, marginBottom: 12 * scale }}>
            <span style={s.tealBarText}>FORMATIONS</span>
          </div>
          {cv.formations.map((f, i) => (
            <div key={i} style={{ display: 'flex', gap: 6 * scale, marginBottom: 5 * scale }}>
              <span style={{ ...textStyle(8, 'normal', C.black), flexShrink: 0 }}>{bullet}</span>
              <span style={textStyle(8, 'normal', C.black)}>
                <strong>{f.annee}</strong> : {f.description}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
