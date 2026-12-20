import database from "../infra/database";
import password from "./password";
import { ValidationError, NotFoundError } from "../infra/errors";

async function findOneById(id) {
  const userFound = await runSelectQuery(id);

  return userFound;

  async function runSelectQuery(id) {
    const results = await database.query({
      text: `
        SELECT
          *
        FROM
          users
        WHERE
          id = $1
        LIMIT
          1
        ;`,
      values: [id],
    });

    if (results.rowCount === 0) {
      throw new NotFoundError({
        cause: null,
        message: "O id informado não foi encontrado no sistema.",
        action: "Verifique se o id está digitado corretamente.",
      });
    }

    return results.rows[0];
  }
}

async function findOneByUsername(username) {
  const userFound = await runSelectQuery(username);

  return userFound;

  async function runSelectQuery(username) {
    const results = await database.query({
      text: `
        SELECT
          *
        FROM
          users
        WHERE
          LOWER(username) = LOWER($1)
        LIMIT
          1
        ;`,
      values: [username],
    });

    if (results.rowCount === 0) {
      throw new NotFoundError({
        cause: null,
        message: "O username informado não foi encontrado no sistema.",
        action: "Verifique se o username está digitado corretamente.",
      });
    }

    return results.rows[0];
  }
}

async function findOneByEmail(email) {
  const userFound = await runSelectQuery(email);

  return userFound;

  async function runSelectQuery(email) {
    const results = await database.query({
      text: `
        SELECT
          *
        FROM
          users
        WHERE
          LOWER(email) = LOWER($1)
        LIMIT
          1
        ;`,
      values: [email],
    });

    if (results.rowCount === 0) {
      throw new NotFoundError({
        cause: null,
        message: "O email informado não foi encontrado no sistema.",
        action: "Verifique se o email está digitado corretamente.",
      });
    }

    return results.rows[0];
  }
}

async function create(userInputValues) {
  await validateUniqueUsername(userInputValues.username);
  await validateUniqueEmail(userInputValues.email);
  await hashPasswordInObject(userInputValues);

  const newUser = await runInsertQuery(userInputValues);
  return newUser;

  async function runInsertQuery(userInputValues) {
    const results = await database.query({
      text: `
        INSERT INTO
          users (username, email, password)
        VALUES
          ($1, $2, $3)
        RETURNING
          *
        ;`,
      values: [
        userInputValues.username,
        userInputValues.email,
        userInputValues.password,
        
      ],
    });
    return results.rows[0];
  }
}

function profile({ id, username, email, created_at, updated_at }) {
  return { id, username, email, created_at, updated_at };
}

async function update(userId: string, input: Record<string, unknown>) {
  const fields = ["username", "email", "password"] as const;
  if (
    !input ||
    typeof input !== "object" ||
    !Object.keys(input).length ||
    Object.keys(input).some((key) => !fields.some((field) => field === key))
  ) {
    throw new ValidationError({
      cause: null,
      message: "Campos de perfil inválidos.",
      action: "Informe apenas nome de usuário, e-mail ou senha.",
    });
  }

  const assignments: string[] = [];
  const values = [userId];
  for (const field of fields) {
    if (!Object.hasOwn(input, field)) continue;
    const value = input[field];
    if (typeof value !== "string" || !value.trim()) {
      throw new ValidationError({
        cause: null,
        message: "Valor de perfil inválido.",
        action: "Preencha os campos alterados.",
      });
    }
    if (field === "username") await validateUniqueUsername(value);
    if (field === "email") await validateUniqueEmail(value);
    values.push(field === "password" ? await password.hash(value) : value);
    assignments.push(`${field} = $${values.length}`);
  }
  const result = await database.query({
    text: `UPDATE users SET ${assignments.join(", ")}, updated_at = timezone('utc', now())
           WHERE id = $1 RETURNING id, username, email, created_at, updated_at`,
    values,
  });
  return result.rows[0];
}

async function validateUniqueUsername(username) {
  const results = await database.query({
    text: `
      SELECT
        username
      FROM
        users
      WHERE
        LOWER(username) = LOWER($1)
      ;`,
    values: [username],
  });

  if (results.rowCount > 0) {
    throw new ValidationError({
      cause: null,
      message: "O username informado já está sendo utilizado.",
      action: "Utilize outro username para realizar esta operação.",
    });
  }
}

async function validateUniqueEmail(email) {
  const results = await database.query({
    text: `
      SELECT
        email
      FROM
        users
      WHERE
        LOWER(email) = LOWER($1)
      ;`,
    values: [email],
  });

  if (results.rowCount > 0) {
    throw new ValidationError({
      cause: null,
      message: "O email informado já está sendo utilizado.",
      action: "Utilize outro email para realizar esta operação.",
    });
  }
}

async function hashPasswordInObject(userInputValues) {
  const hashedPassword = await password.hash(userInputValues.password);
  userInputValues.password = hashedPassword;
}

const user = {
  profile,
  create,
  findOneById,
  findOneByUsername,
  findOneByEmail,
  update,
};

export default user;
