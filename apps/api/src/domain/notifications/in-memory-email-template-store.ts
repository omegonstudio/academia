import type { NotificationType } from '@academia/shared';
import type {
  EmailTemplateRecord,
  EmailTemplateStore,
} from './email-template-store.js';

const DEFAULTS: ReadonlyArray<{
  type: NotificationType;
  subject: string;
  body: string;
}> = [
  {
    type: 'USER_CREATED',
    subject: 'Bienvenido/a a Academia',
    body: 'Hola {{displayName}},\n\nTu cuenta de {{roleLabel}} fue creada en Academia.\nYa podés iniciar sesión aquí: {{loginUrl}}\n\nEquipo Academia',
  },
  {
    type: 'TEACHER_ASSIGNED',
    subject: 'Se te asignó un/a docente',
    body: 'Hola {{studentName}},\n\n{{teacherName}} quedó asignado/a como tu docente.\nIngresá a tu panel: {{loginUrl}}\n\nEquipo Academia',
  },
  {
    type: 'CLASS_MEETING_LINK',
    subject: 'Tu clase tiene link de Google Meet',
    body: 'Hola {{displayName}},\n\nTu clase del {{when}} ya tiene enlace de reunión:\n{{meetingUrl}}\n\nTe esperamos.\nEquipo Academia',
  },
  {
    type: 'CLASS_CREATED',
    subject: 'Nueva clase programada',
    body: 'Hola {{displayName}},\n\nSe programó una clase para el {{when}}.\n\nEquipo Academia',
  },
  {
    type: 'CLASS_UPDATED',
    subject: 'Clase actualizada',
    body: 'Hola {{displayName}},\n\nSe actualizó la clase del {{when}}.\n\nEquipo Academia',
  },
  {
    type: 'CLASS_CANCELLED',
    subject: 'Clase cancelada',
    body: 'Hola {{displayName}},\n\nSe canceló la clase del {{when}}.\n\nEquipo Academia',
  },
  {
    type: 'PAYMENT_SUCCEEDED',
    subject: 'Pago confirmado',
    body: 'Hola {{displayName}},\n\nConfirmamos tu pago de {{amount}}.\n\nEquipo Academia',
  },
  {
    type: 'PASSWORD_RESET_REQUESTED',
    subject: 'Restablecé tu contraseña',
    body: 'Hola {{displayName}},\n\nPediste restablecer tu contraseña. Usá este enlace antes del {{when}}:\n{{resetUrl}}\n\nSi no pediste este cambio, ignorá este mensaje.\nEquipo Academia',
  },
  {
    type: 'ACCOUNT_ACTIVATION_INVITED',
    subject: 'Activá tu cuenta',
    body: 'Hola {{displayName}},\n\nTu cuenta de {{roleLabel}} está lista. Activála antes del {{when}}:\n{{activateUrl}}\n\nEquipo Academia',
  },
  {
    type: 'PASSWORD_CHANGED',
    subject: 'Tu contraseña fue actualizada',
    body: 'Hola {{displayName}},\n\nTu contraseña de Academia se actualizó. Si no fuiste vos, recuperá el acceso desde la página de ingreso.\n\nEquipo Academia',
  },
  {
    type: 'STUDENT_APPLICATION_RECEIVED',
    subject: 'Nueva solicitud de estudiante',
    body: 'Hola {{displayName}},\n\n{{applicantName}} ({{applicantEmail}}) solicitó unirse a spanish2go.\nRevisá la bandeja de solicitudes en el panel.\n\nEquipo Academia',
  },
];

export function createInMemoryEmailTemplateStore(): EmailTemplateStore & {
  clear(): void;
} {
  const byType = new Map<NotificationType, EmailTemplateRecord>();

  function seedDefaults() {
    const now = new Date();
    for (const row of DEFAULTS) {
      byType.set(row.type, { ...row, updatedAt: now });
    }
  }

  seedDefaults();

  return {
    clear() {
      byType.clear();
      seedDefaults();
    },
    async list() {
      return [...byType.values()].sort((a, b) => a.type.localeCompare(b.type));
    },
    async findByType(type) {
      return byType.get(type) ?? null;
    },
    async upsert(input) {
      const record: EmailTemplateRecord = {
        type: input.type,
        subject: input.subject,
        body: input.body,
        updatedAt: new Date(),
      };
      byType.set(input.type, record);
      return record;
    },
  };
}
