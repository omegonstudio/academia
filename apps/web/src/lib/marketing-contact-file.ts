import type { ImportMarketingContactRow } from '@academia/shared'
import {
  MARKETING_CONTACT_IMPORT_MAX_ROWS,
  importMarketingContactRowSchema,
} from '@academia/shared'

export type ParsedImportResult = {
  rows: ImportMarketingContactRow[]
  parseErrors: string[]
}

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^\ufeff/, '')
    .replace(/\s+/g, '')
}

function mapHeader(header: string): string | null {
  const key = normalizeHeader(header)
  if (key === 'email' || key === 'correo' || key === 'mail') return 'email'
  if (
    key === 'firstname' ||
    key === 'first_name' ||
    key === 'nombre' ||
    key === 'name'
  ) {
    return 'firstName'
  }
  if (key === 'status' || key === 'estado') return 'status'
  if (key === 'tags' || key === 'tag' || key === 'etiquetas') return 'tags'
  return null
}

/** Minimal RFC4180-ish CSV parser (quoted fields, commas, newlines). */
export function parseCsvText(text: string): string[][] {
  const input = text.replace(/^\ufeff/, '')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!
    const next = input[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
      continue
    }
    if (ch === ',') {
      row.push(cell)
      cell = ''
      continue
    }
    if (ch === '\n') {
      row.push(cell)
      cell = ''
      if (row.some((c) => c.trim().length > 0)) rows.push(row)
      row = []
      continue
    }
    if (ch === '\r') continue
    cell += ch
  }
  row.push(cell)
  if (row.some((c) => c.trim().length > 0)) rows.push(row)
  return rows
}

function rowsFromMatrix(matrix: string[][]): ParsedImportResult {
  const parseErrors: string[] = []
  if (matrix.length < 2) {
    return {
      rows: [],
      parseErrors: ['El archivo no tiene filas de datos (falta cabecera).'],
    }
  }

  const header = matrix[0]!.map(mapHeader)
  const emailIndex = header.indexOf('email')
  if (emailIndex < 0) {
    return {
      rows: [],
      parseErrors: ['Falta la columna email (o correo).'],
    }
  }

  const firstNameIndex = header.indexOf('firstName')
  const statusIndex = header.indexOf('status')
  const tagsIndex = header.indexOf('tags')
  const rows: ImportMarketingContactRow[] = []

  for (let i = 1; i < matrix.length; i += 1) {
    if (rows.length >= MARKETING_CONTACT_IMPORT_MAX_ROWS) {
      parseErrors.push(
        `Se omitieron filas extra (máx. ${MARKETING_CONTACT_IMPORT_MAX_ROWS}).`,
      )
      break
    }
    const line = matrix[i]!
    const email = (line[emailIndex] ?? '').trim()
    if (!email) continue

    const tagRaw = tagsIndex >= 0 ? (line[tagsIndex] ?? '').trim() : ''
    const tagSlugs = tagRaw
      ? tagRaw
          .split(/[;,|]/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : undefined

    const statusRaw =
      statusIndex >= 0 ? (line[statusIndex] ?? '').trim().toUpperCase() : ''
    const candidate = {
      email,
      firstName:
        firstNameIndex >= 0
          ? (line[firstNameIndex] ?? '').trim() || null
          : null,
      status:
        statusRaw === 'SUBSCRIBED' || statusRaw === 'UNSUBSCRIBED'
          ? statusRaw
          : undefined,
      tagSlugs,
    }
    const parsed = importMarketingContactRowSchema.safeParse(candidate)
    if (!parsed.success) {
      parseErrors.push(`Fila ${i + 1}: email o tags inválidos (${email}).`)
      continue
    }
    rows.push(parsed.data)
  }

  return { rows, parseErrors }
}

export function parseContactsCsv(text: string): ParsedImportResult {
  return rowsFromMatrix(parseCsvText(text))
}

export async function parseContactsSpreadsheet(
  file: File,
): Promise<ParsedImportResult> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.csv') || file.type.includes('csv') || file.type === 'text/plain') {
    return parseContactsCsv(await file.text())
  }

  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx')
    const buffer = await file.arrayBuffer()
    const workbook = XLSX.read(buffer, { type: 'array' })
    const sheetName = workbook.SheetNames[0]
    if (!sheetName) {
      return { rows: [], parseErrors: ['El Excel no tiene hojas.'] }
    }
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) {
      return { rows: [], parseErrors: ['No se pudo leer la primera hoja.'] }
    }
    const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
      header: 1,
      defval: '',
      raw: false,
    }) as string[][]
    return rowsFromMatrix(
      matrix.map((row) => row.map((cell) => String(cell ?? ''))),
    )
  }

  return {
    rows: [],
    parseErrors: ['Formato no soportado. Usá .csv, .xlsx o .xls.'],
  }
}
