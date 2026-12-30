export interface ParsedImportData {
  format: 'xlsx' | 'xls' | 'csv' | 'txt' | 'json' | 'pdf'
  headers: string[]
  rows: Record<string, string>[]
  warnings: string[]
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function detectDelimiter(sampleLines: string[]): string {
  const candidates = [';', ',', '\t', '|']
  let best = ';'
  let bestScore = -1
  for (const delim of candidates) {
    const counts = sampleLines.slice(0, 5).map((l) => splitDelimitedLine(l, delim).length)
    const min = Math.min(...counts)
    const max = Math.max(...counts)
    if (min > 1 && max === min && min > bestScore) {
      bestScore = min
      best = delim
    } else if (min > 1 && bestScore < 0) {
      bestScore = min
      best = delim
    }
  }
  return best
}

function matrixToResult(
  format: ParsedImportData['format'],
  matrix: string[][],
  warnings: string[] = []
): ParsedImportData {
  const clean = matrix.filter((r) => r.some((cell) => cell.trim() !== ''))
  if (clean.length === 0) {
    return { format, headers: [], rows: [], warnings: [...warnings, 'Aucune ligne exploitable détectée.'] }
  }
  const rawHeaders = clean[0].map((h, idx) => h.trim() || `Colonne_${idx + 1}`)
  const rows = clean.slice(1).map((cells) => {
    const obj: Record<string, string> = {}
    rawHeaders.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? '').trim()
    })
    return obj
  })
  return { format, headers: rawHeaders, rows, warnings }
}

function parseDelimitedText(text: string, format: 'csv' | 'txt'): ParsedImportData {
  const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = cleaned.split('\n').filter((l) => l.trim().length > 0)
  if (lines.length === 0) return { format, headers: [], rows: [], warnings: ['Fichier vide.'] }
  const delim = detectDelimiter(lines)
  const matrix = lines.map((l) => splitDelimitedLine(l, delim))
  return matrixToResult(format, matrix)
}

async function decompressBytes(bytes: Uint8Array, format: 'deflate-raw' | 'deflate'): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream non supporté par ce navigateur.')
  }
  const ds = new DecompressionStream(format)
  const writer = ds.writable.getWriter()
  await writer.write(bytes as unknown as BufferSource)
  await writer.close()
  const reader = ds.readable.getReader()
  const chunks: Uint8Array[] = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) chunks.push(value)
  }
  const total = chunks.reduce((s, c) => s + c.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const c of chunks) {
    out.set(c, offset)
    offset += c.length
  }
  return out
}

function readUint16LE(view: DataView, offset: number): number {
  return view.getUint16(offset, true)
}

function readUint32LE(view: DataView, offset: number): number {
  return view.getUint32(offset, true)
}

async function extractZipEntries(buffer: ArrayBuffer): Promise<Map<string, string>> {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const decoder = new TextDecoder('utf-8')
  const entries = new Map<string, string>()

  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      eocdOffset = i
      break
    }
  }
  if (eocdOffset < 0) throw new Error('Archive XLSX invalide (EOCD introuvable).')

  const cdSize = readUint32LE(view, eocdOffset + 12)
  const cdOffset = readUint32LE(view, eocdOffset + 16)
  let ptr = cdOffset
  const cdEnd = cdOffset + cdSize

  while (ptr < cdEnd && ptr + 46 <= bytes.length) {
    if (readUint32LE(view, ptr) !== 0x02014b50) break
    const method = readUint16LE(view, ptr + 10)
    const compSize = readUint32LE(view, ptr + 20)
    const nameLen = readUint16LE(view, ptr + 28)
    const extraLen = readUint16LE(view, ptr + 30)
    const commentLen = readUint16LE(view, ptr + 32)
    const localHeaderOffset = readUint32LE(view, ptr + 42)
    const name = decoder.decode(bytes.slice(ptr + 46, ptr + 46 + nameLen))

    if (name.endsWith('.xml') && (name.includes('sharedStrings') || name.includes('worksheets/sheet1'))) {
      const lfhNameLen = readUint16LE(view, localHeaderOffset + 26)
      const lfhExtraLen = readUint16LE(view, localHeaderOffset + 28)
      const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen
      const compData = bytes.slice(dataStart, dataStart + compSize)
      let raw: Uint8Array
      if (method === 0) {
        raw = compData
      } else if (method === 8) {
        raw = await decompressBytes(compData, 'deflate-raw')
      } else {
        raw = new Uint8Array()
      }
      entries.set(name, decoder.decode(raw))
    }

    ptr += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '').toUpperCase()
  let idx = 0
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64)
  }
  return Math.max(0, idx - 1)
}

async function parseXlsx(buffer: ArrayBuffer): Promise<ParsedImportData> {
  const entries = await extractZipEntries(buffer)
  const parser = new DOMParser()

  const sharedStrings: string[] = []
  const ssXml = entries.get('xl/sharedStrings.xml')
  if (ssXml) {
    const doc = parser.parseFromString(ssXml, 'application/xml')
    const sis = Array.from(doc.getElementsByTagName('si'))
    for (const si of sis) {
      const ts = Array.from(si.getElementsByTagName('t'))
      sharedStrings.push(ts.map((t) => t.textContent || '').join(''))
    }
  }

  const sheetXml = entries.get('xl/worksheets/sheet1.xml')
  if (!sheetXml) {
    return { format: 'xlsx', headers: [], rows: [], warnings: ['Feuille sheet1.xml introuvable dans le fichier XLSX.'] }
  }

  const doc = parser.parseFromString(sheetXml, 'application/xml')
  const rowEls = Array.from(doc.getElementsByTagName('row'))
  const matrix: string[][] = []

  for (const rowEl of rowEls) {
    const cells: string[] = []
    const cEls = Array.from(rowEl.getElementsByTagName('c'))
    for (const c of cEls) {
      const ref = c.getAttribute('r') || ''
      const colIdx = ref ? colRefToIndex(ref) : cells.length
      const t = c.getAttribute('t') || ''
      let val = ''
      if (t === 'inlineStr') {
        val = c.textContent || ''
      } else {
        const vEl = c.getElementsByTagName('v')[0]
        const rawV = vEl?.textContent || ''
        if (t === 's') {
          val = sharedStrings[Number(rawV)] ?? ''
        } else {
          val = rawV
        }
      }
      while (cells.length <= colIdx) cells.push('')
      cells[colIdx] = val
    }
    matrix.push(cells)
  }

  return matrixToResult('xlsx', matrix)
}

function parseXmlOrHtmlXls(text: string): ParsedImportData {
  const parser = new DOMParser()
  if (text.includes('<tr')) {
    const doc = parser.parseFromString(text, 'text/html')
    const trs = Array.from(doc.querySelectorAll('tr'))
    const matrix = trs.map((tr) =>
      Array.from(tr.querySelectorAll('th,td')).map((td) => (td.textContent || '').trim())
    )
    return matrixToResult('xls', matrix)
  }
  if (text.includes('<Row')) {
    const doc = parser.parseFromString(text, 'application/xml')
    const rows = Array.from(doc.getElementsByTagName('Row'))
    const matrix = rows.map((r) =>
      Array.from(r.getElementsByTagName('Data')).map((d) => (d.textContent || '').trim())
    )
    return matrixToResult('xls', matrix)
  }
  return parseDelimitedText(text, 'csv')
}

function extractPdfStringsFromStream(content: string): string[] {
  const lines: string[] = []
  const btBlocks = content.match(/BT[\s\S]*?ET/g) || [content]
  for (const block of btBlocks) {
    const tokens: string[] = []
    const regex = /\(([^()]*)\)\s*Tj|\[([\s\S]*?)\]\s*TJ/g
    let m: RegExpExecArray | null
    while ((m = regex.exec(block)) !== null) {
      if (m[1] !== undefined) {
        tokens.push(m[1].replace(/\\([()\\])/g, '$1'))
      } else if (m[2] !== undefined) {
        const inner = m[2].match(/\(([^()]*)\)/g) || []
        tokens.push(inner.map((s) => s.slice(1, -1).replace(/\\([()\\])/g, '$1')).join(''))
      }
    }
    const joined = tokens.join(' ').trim()
    if (joined) lines.push(joined)
  }
  return lines
}

async function parsePdf(buffer: ArrayBuffer): Promise<ParsedImportData> {
  const bytes = new Uint8Array(buffer)
  const latin1 = new TextDecoder('latin1').decode(bytes)
  const extractedLines: string[] = []
  const warnings: string[] = []

  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g
  let match: RegExpExecArray | null
  while ((match = streamRegex.exec(latin1)) !== null) {
    const headerSlice = latin1.slice(Math.max(0, match.index - 180), match.index)
    const rawStr = match[1]
    const rawBytes = new Uint8Array(rawStr.length)
    for (let i = 0; i < rawStr.length; i++) rawBytes[i] = rawStr.charCodeAt(i) & 0xff

    let decoded = rawStr
    if (headerSlice.includes('/FlateDecode')) {
      try {
        const inflated = await decompressBytes(rawBytes, 'deflate')
        decoded = new TextDecoder('latin1').decode(inflated)
      } catch {
        continue
      }
    }
    extractedLines.push(...extractPdfStringsFromStream(decoded))
  }

  if (extractedLines.length === 0) {
    // Fallback for plain text streams
    extractedLines.push(...extractPdfStringsFromStream(latin1))
  }

  if (extractedLines.length === 0) {
    return {
      format: 'pdf',
      headers: [],
      rows: [],
      warnings: ['Aucun texte tabulaire extractible détecté dans ce PDF (PDF scanné ou image). Convertissez-le en CSV/Excel si besoin.'],
    }
  }

  const matrix = extractedLines.map((line) => {
    if (line.includes(';') || line.includes('\t')) {
      return splitDelimitedLine(line, line.includes(';') ? ';' : '\t')
    }
    return line.split(/\s{2,}/).map((s) => s.trim()).filter(Boolean)
  })
  warnings.push('Vérifiez le mappage des colonnes extraites du PDF avant de confirmer l’importation.')
  return matrixToResult('pdf', matrix, warnings)
}

export async function parseImportFile(file: File): Promise<ParsedImportData> {
  const ext = file.name.split('.').pop()?.toLowerCase() || ''

  if (ext === 'xlsx') {
    return parseXlsx(await file.arrayBuffer())
  }
  if (ext === 'xls') {
    const text = await file.text()
    return parseXmlOrHtmlXls(text)
  }
  if (ext === 'pdf') {
    return parsePdf(await file.arrayBuffer())
  }
  if (ext === 'json') {
    const raw = JSON.parse(await file.text())
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.rows) ? raw.rows : []
    if (!Array.isArray(arr) || arr.length === 0) {
      return { format: 'json', headers: [], rows: [], warnings: ['Tableau JSON vide ou format non reconnu.'] }
    }
    const headers = Array.from(new Set(arr.flatMap((o) => (o && typeof o === 'object' ? Object.keys(o) : []))))
    const rows = arr.map((o) => {
      const rec: Record<string, string> = {}
      headers.forEach((h) => {
        rec[h] = o?.[h] != null ? String(o[h]) : ''
      })
      return rec
    })
    return { format: 'json', headers, rows, warnings: [] }
  }
  if (ext === 'txt' || ext === 'tsv') {
    return parseDelimitedText(await file.text(), 'txt')
  }
  return parseDelimitedText(await file.text(), 'csv')
}

