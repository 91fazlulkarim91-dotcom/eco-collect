
import { APIError } from "better-auth/api";
import { AppError } from "../../utils/app-error.js";
import { isUserRole } from "./user-role.js";
import type { UserListInput } from "./users.validation.js";
import type { BetterAuthInstance } from "../auth/auth.js";
import type { UserModel } from "./user.model.js";
import type { UserRole } from "./user-role.js";
import { getListOptions } from "../../utils/list-query.js";

export function getCurrentUser(user: UserModel): UserModel {
  return {
    id: user.id,
    role: user.role,
  };
}

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role?: unknown;
  isActive?: unknown;
  createdAt: Date;
}) {
  if (!isUserRole(user.role)) {
    throw new AppError(
      500,
      "INVALID_USER_ROLE",
      "A stored user has an invalid role.",
    );
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
  };
}

export async function listUsers(
  auth: BetterAuthInstance,
  input: UserListInput,
) {
  const { page, limit, skip } = getListOptions(
    input,
    ["name", "email", "role", "createdAt"],
    "createdAt",
  );

  const internalAdapter = (await auth.$context).internalAdapter;
  const where: Parameters<typeof internalAdapter.listUsers>[3] = [];

  if (input.role) {
    where.push({ field: "role", value: input.role });
  }

  if (input.isActive !== undefined) {
    where.push(
      input.isActive === "true"
        ? { field: "isActive", value: false, operator: "ne" }
        : { field: "isActive", value: false },
    );
  }

  if (input.q) {
    where.push(
      {
        field: "name",
        value: input.q,
        operator: "contains",
        connector: "OR",
      },
      {
        field: "email",
        value: input.q,
        operator: "contains",
        connector: "OR",
      },
    );
  }

  const [users, total] = await Promise.all([
    internalAdapter.listUsers(
      limit,
      skip,
      {
        field: input.sortBy ?? "createdAt",
        direction: input.order ?? "desc",
      },
      where,
    ),
    internalAdapter.countTotalUsers(where),
  ]);

  return {
    rows: users.map(toSafeUser),
    total,
    page,
    limit,
  };
}

export async function getUser(
  auth: BetterAuthInstance,
  id: string,
) {
  const user = await (await auth.$context).internalAdapter.findUserById(id);

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found.");
  }

  return toSafeUser(user);
}

export async function getCustomerProfile(
  auth: BetterAuthInstance,
  id: string,
) {
  const user = await (await auth.$context).internalAdapter.findUserById(id);

  if (!user || !("role" in user) || user.role !== "CUSTOMER") {
    throw new AppError(
      404,
      "CUSTOMER_NOT_FOUND",
      "Customer profile not found.",
    );
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone:
      "phone" in user && typeof user.phone === "string"
        ? user.phone
        : "",
    role: "CUSTOMER" as const,
    createdAt: user.createdAt,
  };
}

export async function updateCustomerProfile(
  auth: BetterAuthInstance,
  id: string,
  input: { name?: string | undefined; phone?: string | undefined },
) {
  const internalAdapter = (await auth.$context).internalAdapter;

  const user = await internalAdapter.findUserById(id);

  if (!user || !("role" in user) || user.role !== "CUSTOMER") {
    throw new AppError(
      404,
      "CUSTOMER_NOT_FOUND",
      "Customer profile not found.",
    );
  }

  // Remove undefined values before passing data to Better Auth.
  const updateData = Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  );

  const updated = await internalAdapter.updateUser(id, updateData);

  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    phone:
      "phone" in updated && typeof updated.phone === "string"
        ? updated.phone
        : "",
    role: "CUSTOMER" as const,
    createdAt: updated.createdAt,
  };
}

export async function updateOperator(
  auth: BetterAuthInstance,
  id: string,
  input: { name: string },
) {
  const internalAdapter = (await auth.$context).internalAdapter;

  const target = await internalAdapter.findUserById(id);

  if (!target || !("role" in target) || target.role !== "OPERATOR") {
    throw new AppError(
      404,
      "OPERATOR_NOT_FOUND",
      "Operator not found.",
    );
  }

  const updated = await internalAdapter.updateUser(id, input);

  return toSafeUser({
    ...updated,
    role: "OPERATOR",
    isActive:
      "isActive" in target && target.isActive === false
        ? false
        : true,
  });
}

export async function setOperatorActive(
  auth: BetterAuthInstance,
  id: string,
  isActive: boolean,
) {
  return setManagedUserActive(auth, id, isActive, "OPERATOR");
}

export async function setCustomerActive(
  auth: BetterAuthInstance,
  id: string,
  isActive: boolean,
) {
  return setManagedUserActive(auth, id, isActive, "CUSTOMER");
}

async function setManagedUserActive(
  auth: BetterAuthInstance,
  id: string,
  isActive: boolean,
  role: "CUSTOMER" | "OPERATOR",
) {
  const internalAdapter = (await auth.$context).internalAdapter;

  const target = await internalAdapter.findUserById(id);

  if (!target || !("role" in target) || target.role !== role) {
    throw new AppError(
      404,
      role === "CUSTOMER" ? "CUSTOMER_NOT_FOUND" : "OPERATOR_NOT_FOUND",
      role === "CUSTOMER" ? "Customer not found." : "Operator not found.",
    );
  }

  const updated = await internalAdapter.updateUser(id, { isActive });

  if (!isActive) {
    await internalAdapter.deleteUserSessions(id);
  }

  return toSafeUser({
    ...updated,
    role,
    isActive,
  });
}

export async function provisionUser(
  auth: BetterAuthInstance,
  input: {
    name: string;
    email: string;
    password: string;
    phone: string;
  },
  role: Exclude<UserRole, "CUSTOMER">,
) {
  let createdUser: Awaited<
    ReturnType<BetterAuthInstance["api"]["signUpEmail"]>
  >["user"];

  try {
    ({ user: createdUser } = await auth.api.signUpEmail({
      body: input,
    }));
  } catch (error) {
    if (error instanceof APIError && error.statusCode === 422) {
      throw new AppError(
        409,
        "ACCOUNT_ALREADY_EXISTS",
        "An account with this email already exists.",
      );
    }

    throw error;
  }

  const internalAdapter = (await auth.$context).internalAdapter;

  try {
    const user = await internalAdapter.updateUser(createdUser.id, {
      role,
    });

    await internalAdapter.deleteUserSessions(user.id);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role,
      isActive: true,
      createdAt: user.createdAt,
    };
  } catch (error) {
    try {
      await internalAdapter.deleteUserSessions(createdUser.id);
      await internalAdapter.deleteAccounts(createdUser.id);
      await internalAdapter.deleteUser(createdUser.id);
    } catch (cleanupError) {
      const errorCode =
        typeof cleanupError === "object" &&
        cleanupError !== null &&
        "code" in cleanupError
          ? String(cleanupError.code)
          : undefined;
      console.error("Failed to clean up a partially provisioned account:", {
        name:
          cleanupError instanceof Error
            ? cleanupError.name
            : "UnknownError",
        ...(errorCode ? { code: errorCode } : {}),
      });
    }

    throw error;
  }
}
