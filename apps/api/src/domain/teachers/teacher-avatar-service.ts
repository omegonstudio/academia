import { randomUUID } from 'node:crypto';
import {
  isTeacherAvatarAllowedMimeType,
  TEACHER_AVATAR_MAX_BYTES,
  type CreateTeacherAvatarUploadRequest,
  type TeacherAvatarUploadResponse,
} from '@academia/shared';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import {
  MATERIAL_MAGIC_PREFIX_BYTES,
  matchesMimeMagicBytes,
} from '../../storage/mime-magic.js';
import {
  TeacherNotFoundError,
  TeacherValidationError,
  type TeacherStore,
} from './teacher-service.js';

export const TEACHER_AVATAR_UPLOAD_TTL_SECONDS = 15 * 60;
export const TEACHER_AVATAR_READ_TTL_SECONDS = 60 * 60;

export function buildTeacherAvatarStorageKey(
  teacherId: string,
  now: Date = new Date(),
): string {
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `teacher-avatars/${yyyy}/${mm}/${teacherId}/${randomUUID()}`;
}

export async function resolveTeacherAvatarUrl(
  storage: ObjectStoragePort | null | undefined,
  key: string | null | undefined,
): Promise<string | null> {
  if (!storage || !key) return null;
  try {
    return await storage.getSignedGetUrl({
      key,
      expiresInSeconds: TEACHER_AVATAR_READ_TTL_SECONDS,
    });
  } catch {
    return null;
  }
}

export async function startTeacherAvatarUpload(
  teachers: TeacherStore,
  storage: ObjectStoragePort,
  input: {
    teacherId: string;
    body: CreateTeacherAvatarUploadRequest;
  },
): Promise<TeacherAvatarUploadResponse> {
  const teacher = await teachers.findById(input.teacherId);
  if (!teacher) throw new TeacherNotFoundError();
  if (!isTeacherAvatarAllowedMimeType(input.body.mimeType)) {
    throw new TeacherValidationError('mimeType is not allowed for avatars.');
  }
  if (input.body.sizeBytes > TEACHER_AVATAR_MAX_BYTES) {
    throw new TeacherValidationError(
      `sizeBytes exceeds the avatar limit of ${TEACHER_AVATAR_MAX_BYTES} bytes.`,
    );
  }
  const filename = input.body.originalFilename.trim();
  if (!filename || filename.includes('/') || filename.includes('\\')) {
    throw new TeacherValidationError(
      'originalFilename must be a safe basename.',
    );
  }

  const previousKey = teacher.avatarStorageKey;
  const storageKey = buildTeacherAvatarStorageKey(teacher.id);
  await teachers.update(teacher.id, { avatarStorageKey: storageKey });

  if (previousKey && previousKey !== storageKey) {
    try {
      await storage.delete(previousKey);
    } catch {
      // Best-effort cleanup of previous avatar.
    }
  }

  const uploadUrl = await storage.createPresignedPutUrl({
    key: storageKey,
    contentType: input.body.mimeType,
    contentLength: input.body.sizeBytes,
    expiresInSeconds: TEACHER_AVATAR_UPLOAD_TTL_SECONDS,
  });

  return {
    uploadUrl,
    expiresInSeconds: TEACHER_AVATAR_UPLOAD_TTL_SECONDS,
    avatarStorageKey: storageKey,
  };
}

export async function completeTeacherAvatarUpload(
  teachers: TeacherStore,
  storage: ObjectStoragePort,
  teacherId: string,
): Promise<{ avatarStorageKey: string }> {
  const teacher = await teachers.findById(teacherId);
  if (!teacher) throw new TeacherNotFoundError();
  if (!teacher.avatarStorageKey) {
    throw new TeacherValidationError('Teacher is missing avatar metadata.');
  }

  const head = await storage.head(teacher.avatarStorageKey);
  if (!head) {
    throw new TeacherValidationError(
      'Uploaded avatar was not found in storage.',
    );
  }
  if (head.contentLength <= 0 || head.contentLength > TEACHER_AVATAR_MAX_BYTES) {
    throw new TeacherValidationError(
      'Uploaded avatar size exceeds the configured limit.',
    );
  }
  if (
    head.contentType &&
    !isTeacherAvatarAllowedMimeType(head.contentType.split(';')[0]!.trim())
  ) {
    throw new TeacherValidationError('Uploaded avatar MIME type is not allowed.');
  }

  const prefix = await storage.getPrefix(
    teacher.avatarStorageKey,
    MATERIAL_MAGIC_PREFIX_BYTES,
  );
  const mime = (head.contentType ?? 'image/jpeg').split(';')[0]!.trim();
  if (
    !prefix ||
    !isTeacherAvatarAllowedMimeType(mime) ||
    !matchesMimeMagicBytes(mime, prefix)
  ) {
    throw new TeacherValidationError(
      'Uploaded avatar content does not match an allowed image type.',
    );
  }

  return { avatarStorageKey: teacher.avatarStorageKey };
}

export async function clearTeacherAvatar(
  teachers: TeacherStore,
  storage: ObjectStoragePort | null | undefined,
  teacherId: string,
): Promise<void> {
  const teacher = await teachers.findById(teacherId);
  if (!teacher) throw new TeacherNotFoundError();
  const previous = teacher.avatarStorageKey;
  await teachers.update(teacherId, { avatarStorageKey: null });
  if (previous && storage) {
    try {
      await storage.delete(previous);
    } catch {
      // Best-effort.
    }
  }
}
