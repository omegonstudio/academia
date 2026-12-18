import type { MarketingContactRecord } from './marketing-types.js';

/** Escape a CSV cell (RFC 4180). */
export function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * UTF-8 CSV with BOM so Excel (Windows) opens Spanish accents correctly.
 * Columns: email, firstName, status, tags, source, consentAt
 */
export function contactsToCsv(
  contacts: readonly MarketingContactRecord[],
): string {
  const header = [
    'email',
    'firstName',
    'status',
    'tags',
    'source',
    'consentAt',
  ];
  const lines = [header.join(',')];
  for (const contact of contacts) {
    const tags = contact.tags.map((t) => t.slug).join(';');
    lines.push(
      [
        csvEscape(contact.email),
        csvEscape(contact.firstName ?? ''),
        csvEscape(contact.status),
        csvEscape(tags),
        csvEscape(contact.source),
        csvEscape(contact.consentAt.toISOString()),
      ].join(','),
    );
  }
  return `\uFEFF${lines.join('\n')}\n`;
}

/** Template for Director downloads before filling an import file. */
export function contactsImportTemplateCsv(): string {
  const header = 'email,firstName,status,tags';
  const example =
    'profe@example.com,Ana,SUBSCRIBED,newsletter;nivel-a';
  return `\uFEFF${header}\n${example}\n`;
}
