import { useState, useEffect, useRef } from 'react'
import { extractSlotsFromPDF } from '../utils/printCV.js'

const STORAGE_KEY = 'cv-slots'
const MAX_SLOTS = 5

function loadSlots() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : Array(MAX_SLOTS).fill(null)
  } catch {
    return Array(MAX_SLOTS).fill(null)
  }
}

export function useSlots(cv, setCV) {
  const [slots, setSlots]       = useState(loadSlots)
  const [importError, setImportError] = useState(null)
  const fileInputRef            = useRef(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots))
  }, [slots])

  // Save current CV into a slot
  const saveToSlot = (idx) => {
    const label = [cv.prenom, cv.nom].filter(Boolean).join(' ') || `Sauvegarde ${idx + 1}`
    const updated = [...slots]
    updated[idx] = {
      name: label,
      savedAt: new Date().toISOString(),
      cv: JSON.parse(JSON.stringify(cv)),
    }
    setSlots(updated)
  }

  // Load a slot into the editor
  const loadFromSlot = (idx) => {
    if (slots[idx]) setCV(JSON.parse(JSON.stringify(slots[idx].cv)))
  }

  // Delete a slot
  const deleteSlot = (idx) => {
    const updated = [...slots]
    updated[idx] = null
    setSlots(updated)
  }

  // Import slots from a PDF file
  const importFromPDF = () => {
    setImportError(null)
    fileInputRef.current.click()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    try {
      const importedSlots = await extractSlotsFromPDF(file)
      // Merge: imported slots replace local ones (keep local if imported slot is null)
      setSlots(prev => importedSlots.map((s, i) => s ?? prev[i]))
    } catch (err) {
      setImportError(err.message)
    }
  }

  return {
    slots, saveToSlot, loadFromSlot, deleteSlot,
    importFromPDF, fileInputRef, handleFileChange, importError, setImportError,
  }
}
