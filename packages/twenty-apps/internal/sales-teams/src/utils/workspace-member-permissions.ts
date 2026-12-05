import { MetadataApiClient } from 'twenty-client-sdk/metadata';

const WORKSPACE_MEMBERS_PERMISSION_FLAG = 'WORKSPACE_MEMBERS';

export const WORKSPACE_MEMBERS_PERMISSION_MESSAGE =
  'Only people whose role has the Workspace Members settings permission can change who someone reports to. Ask a workspace admin.';

export const hasWorkspaceMembersPermission = (
  permissionFlags: string[] | null | undefined,
): boolean =>
  (permissionFlags ?? []).includes(WORKSPACE_MEMBERS_PERMISSION_FLAG);

// Resolves to undefined when the flags cannot be read, so the caller can still
// offer the edit and rely on the server to refuse it.
export const fetchCanEditWorkspaceMembers = async (): Promise<
  boolean | undefined
> => {
  try {
    const { currentUser } = await new MetadataApiClient().query({
      currentUser: {
        currentUserWorkspace: { permissionFlags: true },
      },
    });

    const permissionFlags = (
      currentUser as {
        currentUserWorkspace?: { permissionFlags?: string[] | null } | null;
      } | null
    )?.currentUserWorkspace?.permissionFlags;

    return permissionFlags === undefined
      ? undefined
      : hasWorkspaceMembersPermission(permissionFlags);
  } catch {
    return undefined;
  }
};

type GraphqlErrorLike = {
  message?: unknown;
  extensions?: { code?: unknown } | null;
};

export const isPermissionDeniedError = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const graphqlErrors = (error as { errors?: unknown }).errors;

  if (Array.isArray(graphqlErrors)) {
    return (graphqlErrors as GraphqlErrorLike[]).some(
      (graphqlError) => graphqlError?.extensions?.code === 'FORBIDDEN',
    );
  }

  const message = (error as { message?: unknown }).message;

  return typeof message === 'string' && /permission/i.test(message);
};
