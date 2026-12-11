import type { NotificationPublisher } from './notification-types.js';

/** Security notice after an authenticated password change (S10-AUTH-03). */
export async function notifyPasswordChanged(
  publisher: NotificationPublisher | undefined,
  input: {
    userId: string;
    email: string;
    displayName: string;
  },
): Promise<void> {
  if (!publisher) return;
  await publisher.notify({
    userId: input.userId,
    email: input.email,
    type: 'PASSWORD_CHANGED',
    title: 'Tu contraseña fue actualizada',
    body: `Hola ${input.displayName}: tu contraseña de Academia se actualizó. Si no fuiste vos, recuperá el acceso de inmediato.`,
    payload: {},
    templateVars: {
      displayName: input.displayName,
    },
  });
}

/** Activation invite with set-password link (S10-AUTH-02). */
export async function notifyAccountActivationInvited(
  publisher: NotificationPublisher | undefined,
  input: {
    userId: string;
    email: string;
    displayName: string;
    roleLabel: string;
    activateUrl: string;
    expiresAtIso: string;
  },
): Promise<void> {
  if (!publisher) return;
  const when = new Date(input.expiresAtIso).toLocaleString('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  await publisher.notify({
    userId: input.userId,
    email: input.email,
    type: 'ACCOUNT_ACTIVATION_INVITED',
    title: 'Activá tu cuenta',
    body: `Hola ${input.displayName}: tu cuenta de ${input.roleLabel} está lista. Activála antes del ${when}: ${input.activateUrl}`,
    payload: { expiresAt: input.expiresAtIso, roleLabel: input.roleLabel },
    templateVars: {
      displayName: input.displayName,
      roleLabel: input.roleLabel,
      activateUrl: input.activateUrl,
      when,
    },
  });
}

/** Welcome after a new student / teacher / administrative account is created. */
export async function notifyUserCreated(
  publisher: NotificationPublisher | undefined,
  input: {
    userId: string;
    email: string;
    roleLabel: string;
    displayName: string;
  },
): Promise<void> {
  if (!publisher) return;
  await publisher.notify({
    userId: input.userId,
    email: input.email,
    type: 'USER_CREATED',
    title: 'Bienvenido/a a Academia',
    body: `Hola ${input.displayName}: tu cuenta de ${input.roleLabel} fue creada. Ya podés iniciar sesión.`,
    payload: { roleLabel: input.roleLabel },
    templateVars: {
      displayName: input.displayName,
      roleLabel: input.roleLabel,
    },
  });
}

/** Student ↔ teacher assignment. */
export async function notifyTeacherAssigned(
  publisher: NotificationPublisher | undefined,
  input: {
    student: { userId: string; email: string; name: string };
    teacher: { userId: string; email: string; name: string };
  },
): Promise<void> {
  if (!publisher) return;
  await publisher.notifyMany([
    {
      userId: input.student.userId,
      email: input.student.email,
      type: 'TEACHER_ASSIGNED',
      title: 'Se te asignó un/a docente',
      body: `${input.teacher.name} quedó asignado/a como tu docente.`,
      payload: { teacherUserId: input.teacher.userId },
      templateVars: {
        studentName: input.student.name,
        teacherName: input.teacher.name,
        displayName: input.student.name,
      },
    },
    {
      userId: input.teacher.userId,
      email: input.teacher.email,
      type: 'TEACHER_ASSIGNED',
      title: 'Nuevo/a estudiante asignado/a',
      body: `${input.student.name} fue asignado/a a tu cartera.`,
      payload: { studentUserId: input.student.userId },
      // Teacher copy stays code-default (Director templates target the student).
    },
  ]);
}

/** New student transfer receipt submitted for admin review (T7). */
export async function notifyPaymentSubmissionReceived(
  publisher: NotificationPublisher | undefined,
  input: {
    recipients: Array<{ userId: string; email: string; displayName?: string }>;
    studentName: string;
    chargeId: string;
    submissionId: string;
    reportedAmountLabel: string;
    paidAtIso: string;
    reviewPath: string;
  },
): Promise<void> {
  if (!publisher || input.recipients.length === 0) return;
  const when = new Date(input.paidAtIso).toLocaleString('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  await publisher.notifyMany(
    input.recipients.map((recipient) => ({
      userId: recipient.userId,
      email: recipient.email,
      type: 'PAYMENT_SUBMISSION_RECEIVED' as const,
      title: 'Nuevo comprobante de pago',
      body: `${input.studentName} informó un pago de ${input.reportedAmountLabel} (fecha ${when}). Revisá en Academia: ${input.reviewPath}`,
      payload: {
        submissionId: input.submissionId,
        chargeId: input.chargeId,
        reviewPath: input.reviewPath,
      },
      templateVars: {
        displayName: recipient.displayName?.trim() || recipient.email,
        studentName: input.studentName,
        amount: input.reportedAmountLabel,
        when,
        reviewPath: input.reviewPath,
      },
    })),
  );
}

/** Password recovery link (S10-AUTH-01). */
export async function notifyPasswordResetRequested(
  publisher: NotificationPublisher | undefined,
  input: {
    userId: string;
    email: string;
    displayName: string;
    resetUrl: string;
    expiresAtIso: string;
  },
): Promise<void> {
  if (!publisher) return;
  const when = new Date(input.expiresAtIso).toLocaleString('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  await publisher.notify({
    userId: input.userId,
    email: input.email,
    type: 'PASSWORD_RESET_REQUESTED',
    title: 'Restablecé tu contraseña',
    body: `Hola ${input.displayName}: pediste restablecer tu contraseña. Usá este enlace antes del ${when}: ${input.resetUrl}`,
    payload: { expiresAt: input.expiresAtIso },
    templateVars: {
      displayName: input.displayName,
      resetUrl: input.resetUrl,
      when,
    },
  });
}

async function notifyClassLifecycle(
  publisher: NotificationPublisher | undefined,
  type: 'CLASS_CREATED' | 'CLASS_UPDATED' | 'CLASS_CANCELLED',
  input: {
    recipients: Array<{ userId: string; email: string; displayName?: string }>;
    startAtIso: string;
    classSessionId: string;
    title: string;
    bodyPrefix: string;
  },
): Promise<void> {
  if (!publisher || input.recipients.length === 0) return;
  const when = new Date(input.startAtIso).toLocaleString('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  await publisher.notifyMany(
    input.recipients.map((recipient) => ({
      userId: recipient.userId,
      email: recipient.email,
      type,
      title: input.title,
      body: `${input.bodyPrefix} ${when}.`,
      payload: {
        classSessionId: input.classSessionId,
        startAt: input.startAtIso,
      },
      templateVars: {
        displayName: recipient.displayName?.trim() || recipient.email,
        when,
      },
    })),
  );
}

export async function notifyClassCreated(
  publisher: NotificationPublisher | undefined,
  input: {
    recipients: Array<{ userId: string; email: string; displayName?: string }>;
    startAtIso: string;
    classSessionId: string;
  },
): Promise<void> {
  await notifyClassLifecycle(publisher, 'CLASS_CREATED', {
    ...input,
    title: 'Nueva clase programada',
    bodyPrefix: 'Se programó una clase para el',
  });
}

export async function notifyClassUpdated(
  publisher: NotificationPublisher | undefined,
  input: {
    recipients: Array<{ userId: string; email: string; displayName?: string }>;
    startAtIso: string;
    classSessionId: string;
  },
): Promise<void> {
  await notifyClassLifecycle(publisher, 'CLASS_UPDATED', {
    ...input,
    title: 'Clase actualizada',
    bodyPrefix: 'Se actualizó la clase del',
  });
}

export async function notifyClassCancelled(
  publisher: NotificationPublisher | undefined,
  input: {
    recipients: Array<{ userId: string; email: string; displayName?: string }>;
    startAtIso: string;
    classSessionId: string;
  },
): Promise<void> {
  await notifyClassLifecycle(publisher, 'CLASS_CANCELLED', {
    ...input,
    title: 'Clase cancelada',
    bodyPrefix: 'Se canceló la clase del',
  });
}

/** Student payment confirmed (webhook / manual succeed / submission approve). */
export async function notifyPaymentSucceeded(
  publisher: NotificationPublisher | undefined,
  input: {
    userId: string;
    email: string;
    displayName: string;
    amountLabel: string;
    paymentId: string;
    chargeId: string;
  },
): Promise<void> {
  if (!publisher) return;
  await publisher.notify({
    userId: input.userId,
    email: input.email,
    type: 'PAYMENT_SUCCEEDED',
    title: 'Pago confirmado',
    body: `Hola ${input.displayName}: confirmamos tu pago de ${input.amountLabel}.`,
    payload: {
      paymentId: input.paymentId,
      chargeId: input.chargeId,
    },
    templateVars: {
      displayName: input.displayName,
      amount: input.amountLabel,
    },
  });
}

/** Class session received a meeting link. */
export async function notifyClassMeetingLink(
  publisher: NotificationPublisher | undefined,
  input: {
    recipients: Array<{ userId: string; email: string; displayName?: string }>;
    startAtIso: string;
    meetingUrl: string;
    classSessionId: string;
  },
): Promise<void> {
  if (!publisher || input.recipients.length === 0) return;
  const when = new Date(input.startAtIso).toLocaleString('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  await publisher.notifyMany(
    input.recipients.map((recipient) => ({
      userId: recipient.userId,
      email: recipient.email,
      type: 'CLASS_MEETING_LINK' as const,
      title: 'Link de clase disponible',
      body: `Tu clase del ${when} tiene un enlace de reunión: ${input.meetingUrl}`,
      payload: {
        classSessionId: input.classSessionId,
        meetingUrl: input.meetingUrl,
        startAt: input.startAtIso,
      },
      templateVars: {
        displayName: recipient.displayName?.trim() || recipient.email,
        when,
        meetingUrl: input.meetingUrl,
      },
    })),
  );
}
