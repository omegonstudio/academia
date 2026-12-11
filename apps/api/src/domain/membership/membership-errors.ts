export class MembershipValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MembershipValidationError';
  }
}

export class MembershipNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MembershipNotFoundError';
  }
}

export class MembershipConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MembershipConflictError';
  }
}
