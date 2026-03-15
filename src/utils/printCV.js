import { C } from '../data.js'

function toBase64(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

function fromBase64(b64) {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

function encodeCV(cv) {
  try {
    return toBase64(JSON.stringify(cv))
  } catch { return '' }
}

function safeName(cv) {
  const n = `${cv.nom || 'CV'}-${cv.prenom || ''}`.trim()
  const base = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-_]/g, '_')
  const d = new Date()
  const date = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`
  return `CvEditor-${base}-${date}`
}

export function printCV(cv) {
  const encoded = encodeCV(cv)
  const filename = safeName(cv)

  // Embed only the current CV in the title: "filename|base64data"
  // The browser preserves document.title as /Title in the PDF
  const titleWithData = `${filename}|${encoded}`

  const win = window.open('', '_blank')
  win.document.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <title>${titleWithData}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { margin:0; padding:0; box-sizing:border-box; }
    body { width:210mm; height:297mm; font-family:Verdana,Geneva,sans-serif; font-size:9pt; }
    .page { display:flex; width:210mm; min-height:297mm; }

    .left { width:47mm; background:${C.teal}; flex-shrink:0; }
    .left-content { padding:8mm 4mm; }
    .contact { margin-bottom:6mm; }
    .contact p { font-size:7.5pt; color:#000; line-height:1.5; }
    .exp-title-bar { background:${C.orangeDark}; padding:2.5mm 3mm; margin:3mm 0 4mm; text-align:center; }
    .exp-title-bar span { font-size:7pt; font-weight:700; color:#fff; font-family:Verdana; display:block; line-height:1.3; }
    .exp-item { margin-bottom:4mm; }
    .exp-periode { font-size:7.5pt; font-weight:700; color:#000; }
    .exp-entreprise { font-size:7.5pt; font-weight:700; color:#000; }
    .exp-poste { font-size:7.5pt; color:#000; line-height:1.4; white-space:pre-line; }

    .right { flex:1; background:#fff; }
    .header { position:relative; padding:6mm 8mm 0; min-height:40mm; }
    .name { font-family:Georgia,serif; font-size:22pt; font-weight:700; color:${C.orangeName}; line-height:1; }
    .subtitle-wrap { position:absolute; right:8mm; top:6mm; width:65mm; }
    .subtitle { font-family:Arial,sans-serif; font-size:8pt; color:${C.orangeSub}; line-height:1.5; }
    .title-bar { background:${C.orangeDark}; padding:4mm 8mm; margin-top:3mm; text-align:center; }
    .title-bar p { font-family:Georgia,serif; font-size:14pt; font-weight:700; color:#fff; line-height:1.5; }
    .profile { padding:4mm 8mm; }
    .profile p { font-size:7.5pt; color:#000; line-height:1.6; white-space:pre-line; }
    .teal-line { height:1.5pt; background:${C.teal}; margin:2mm 8mm; }
    .section { padding:0 8mm; margin-bottom:3mm; }
    .section-title-bar { background:${C.teal}; padding:1.5mm 3mm; margin-bottom:3mm; }
    .section-title-bar span { font-family:Georgia,serif; font-size:9pt; font-weight:700; color:#fff; }
    .comp-cat-line { border-bottom:1pt solid ${C.teal}; padding-bottom:1mm; margin-bottom:2mm; font-size:8pt; font-weight:700; color:#000; }
    .comp-item { display:flex; gap:2mm; margin-bottom:1mm; }
    .comp-item span { font-size:7.5pt; color:#000; line-height:1.4; }
    .form-item { display:flex; gap:2mm; margin-bottom:2mm; }
    .form-item span { font-size:7.5pt; color:#000; line-height:1.4; }
    @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
  </style>
</head>
<body>
<div class="page">
  <div class="left">
    <div class="left-content">
      <div class="contact">
        <p>${cv.adresse}</p>
        <p>${cv.ville}</p>
        <p style="margin-top:4mm">Tél : ${cv.telephone}</p>
        <p style="margin-top:4mm">Née le ${cv.naissance}</p>
        <p style="margin-top:4mm">${cv.permis}</p>
      </div>
      <div class="exp-title-bar">
        <span>EXPERIENCES</span>
        <span>PROFESSIONNELLES</span>
      </div>
      ${cv.experiences.map(e => `
        <div class="exp-item">
          <div class="exp-periode">${e.periode}</div>
          <div class="exp-entreprise">${e.entreprise}</div>
          <div class="exp-poste">${e.poste}</div>
        </div>
      `).join('')}
    </div>
  </div>

  <div class="right">
    <div class="header">
      <div class="name">${cv.prenom}</div>
      <div class="name">${cv.nom}</div>
      <div class="subtitle-wrap">
        <div class="subtitle">${cv.sousTitre.replace(/\n/g,'<br/>')}</div>
      </div>
      <div class="title-bar">
        <p>${cv.titre1}</p>
        <p>${cv.titre2}</p>
      </div>
    </div>

    <div class="profile">
      <p>${cv.profil.replace(/\n/g,'<br/>')}</p>
    </div>

    <div class="teal-line"></div>

    <div class="section">
      <div class="section-title-bar"><span>COMPÉTENCES</span></div>
      ${Object.entries(cv.competences).map(([cat, items]) => `
        <div style="margin-bottom:4mm">
          <div class="comp-cat-line">${cat}</div>
          ${items.map(item => `
            <div class="comp-item">
              <span>•</span>
              <span>${item}</span>
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>

    <div class="section">
      <div class="section-title-bar"><span>FORMATIONS</span></div>
      ${cv.formations.map(f => `
        <div class="form-item">
          <span>•</span>
          <span><strong>${f.annee}</strong> : ${f.description}</span>
        </div>
      `).join('')}
    </div>
  </div>
</div>
</body>
</html>`)
  win.document.close()
  setTimeout(() => win.print(), 500)
}

// Extract CV data from PDF /Title field: "CvEditor-NAME-DATE|BASE64_CV_JSON"
export function extractCVFromPDF(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const bytes = e.target.result
        const text = new TextDecoder('latin-1').decode(bytes)

        // Strategy 1: plain ASCII /Title (filename|base64)
        const titleMatch = text.match(/\/Title\s*\(([^)]+)\)/)
        if (titleMatch) {
          const pipeIdx = titleMatch[1].indexOf('|')
          if (pipeIdx !== -1) {
            const b64 = titleMatch[1].slice(pipeIdx + 1)
            const cv = JSON.parse(fromBase64(b64))
            resolve(cv); return
          }
        }

        // Strategy 2: UTF-16 title embedded in binary stream (Chrome/Edge)
        const raw = new Uint8Array(bytes)
        for (let i = 0; i < raw.length - 10; i++) {
          if (raw[i] === 0x7C) { // '|' pipe
            let b64 = '', j = i + 1
            while (j < raw.length && j < i + 8000) {
              const c = raw[j]
              if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||
                  (c >= 48 && c <= 57) || c === 43 || c === 47 || c === 61) {
                b64 += String.fromCharCode(c); j++
              } else if (c === 0) { j++ } // skip UTF-16 null bytes
              else { break }
            }
            if (b64.length > 50) {
              try {
                const cv = JSON.parse(fromBase64(b64))
                if (cv && cv.nom !== undefined) { resolve(cv); return }
              } catch {}
            }
          }
        }

        reject(new Error('Aucune donnée CV trouvée.\nCe PDF a-t-il été généré par CV Editor ?'))
      } catch {
        reject(new Error('Impossible de lire les données du PDF.'))
      }
    }
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier.'))
    reader.readAsArrayBuffer(file)
  })
}
