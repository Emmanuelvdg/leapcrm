import { describe, expect, it } from 'vitest';

import {
  hasWorkspaceMembersPermission,
  isPermissionDeniedError,
} from 'src/utils/workspace-member-permissions';

describe('hasWorkspaceMembersPermission', () => {
  it('is true only when the Workspace Members flag is granted', () => {
    expect(hasWorkspaceMembersPermission(['VIEWS', 'WORKSPACE_MEMBERS'])).toBe(
      true,
    );
    expect(hasWorkspaceMembersPermission(['VIEWS'])).toBe(false);
    expect(hasWorkspaceMembersPermission(null)).toBe(false);
  });
});

describe('isPermissionDeniedError', () => {
  it('recognises a GraphQL FORBIDDEN error', () => {
    const error = Object.assign(new Error('denied'), {
      errors: [{ message: 'denied', extensions: { code: 'FORBIDDEN' } }],
    });

    expect(isPermissionDeniedError(error)).toBe(true);
  });

  it('ignores other GraphQL errors', () => {
    const error = Object.assign(new Error('bad input'), {
      errors: [
        { message: 'bad input', extensions: { code: 'BAD_USER_INPUT' } },
      ],
    });

    expect(isPermissionDeniedError(error)).toBe(false);
  });

  it('falls back to the message when there are no GraphQL errors', () => {
    expect(
      isPermissionDeniedError(new Error('User does not have permission.')),
    ).toBe(true);
    expect(isPermissionDeniedError(new Error('Network down'))).toBe(false);
    expect(isPermissionDeniedError(undefined)).toBe(false);
  });
});
