import { describe, expect, it } from 'vitest'
import { parseContactsCsv, parseCsvText } from './marketing-contact-file'

describe('marketing-contact-file', () => {
  it('parses quoted CSV cells and BOM', () => {
    const text =
      '\uFEFFemail,firstName,status,tags\n"a@b.com","Ana, B",SUBSCRIBED,"newsletter;nivel-a"\n'
    const matrix = parseCsvText(text)
    expect(matrix[0]?.[0]).toBe('email')
    expect(matrix[1]).toEqual([
      'a@b.com',
      'Ana, B',
      'SUBSCRIBED',
      'newsletter;nivel-a',
    ])
  })

  it('maps Spanish headers and builds import rows', () => {
    const result = parseContactsCsv(
      'correo,nombre,estado,etiquetas\nLead@Example.com,Luis,SUBSCRIBED,Newsletter;nivel-b\n',
    )
    expect(result.parseErrors).toEqual([])
    expect(result.rows).toEqual([
      {
        email: 'lead@example.com',
        firstName: 'Luis',
        status: 'SUBSCRIBED',
        tagSlugs: ['newsletter', 'nivel-b'],
      },
    ])
  })

  it('requires email column', () => {
    const result = parseContactsCsv('nombre,tags\nAna,newsletter\n')
    expect(result.rows).toEqual([])
    expect(result.parseErrors[0]).toMatch(/email/i)
  })
})
