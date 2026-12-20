import database from "../infra/database";
import password from "./password";
import { ValidationError, NotFoundError } from "../infra/errors";

async function findOneById(id) {
  const lojaFound = await runSelectQuery(id);

  return lojaFound;

  async function runSelectQuery(id) {
    const results = await database.query({
      text: `
        SELECT
          *, name AS lojaname
        FROM
          lojas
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

async function findAll() {
  const results = await database.query(`
    SELECT id, name AS lojaname, email, created_at, updated_at
    FROM lojas
    ORDER BY name ASC;
  `);

  return results.rows;
}

async function findOneByLojaname(lojaname) {
  const lojaFound = await runSelectQuery(lojaname);

  return lojaFound;

  async function runSelectQuery(lojaname) {
    const results = await database.query({
      text: `
        SELECT
          *, name AS lojaname
        FROM
          lojas
        WHERE
          LOWER(name) = LOWER($1)
        LIMIT
          1
        ;`,
      values: [lojaname],
    });

    if (results.rowCount === 0) {
      throw new NotFoundError({
        cause: null,
        message: "O lojaname informado não foi encontrado no sistema.",
        action: "Verifique se o lojaname está digitado corretamente.",
      });
    }

    return results.rows[0];
  }
}

async function findOneByEmail(email) {
  const lojaFound = await runSelectQuery(email);

  return lojaFound;

  async function runSelectQuery(email) {
    const results = await database.query({
      text: `
        SELECT
          *, name AS lojaname
        FROM
          lojas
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

async function create(lojaInputValues) {
  await validateUniqueUsername(lojaInputValues.lojaname);
  await validateUniqueEmail(lojaInputValues.email);
  await hashPasswordInObject(lojaInputValues);

  const newUser = await runInsertQuery(lojaInputValues);
  return newUser;

  async function runInsertQuery(lojaInputValues) {
    const results = await database.query({
      text: `
        INSERT INTO
          lojas (name, email, password)
        VALUES
          ($1, $2, $3)
        RETURNING
          *, name AS lojaname
        ;`,
      values: [
        lojaInputValues.lojaname,
        lojaInputValues.email,
        lojaInputValues.password,
      ],
    });
    return results.rows[0];
  }
}

function profile({ id, lojaname, email, created_at, updated_at }) {
  return { id, lojaname, email, created_at, updated_at };
}

async function update(lojaId: string, input: Record<string, unknown>) {
  const fields = ["lojaname", "email", "password"] as const;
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
  const values = [lojaId];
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
    if (field === "lojaname") await validateUniqueUsername(value, lojaId);
    if (field === "email") await validateUniqueEmail(value, lojaId);
    values.push(field === "password" ? await password.hash(value) : value);
    const column = field === "lojaname" ? "name" : field;
    assignments.push(`${column} = $${values.length}`);
  }
  const result = await database.query({
    text: `UPDATE lojas SET ${assignments.join(", ")}, updated_at = timezone('utc', now())
           WHERE id = $1 RETURNING id, name AS lojaname, email, created_at, updated_at`,
    values,
  });
  return result.rows[0];
}

async function validateUniqueUsername(lojaname, excludedId?: string) {
  const results = await database.query({
    text: `
      SELECT
        name
      FROM
        lojas
      WHERE
        LOWER(name) = LOWER($1)
        AND ($2::uuid IS NULL OR id <> $2::uuid)
      ;`,
    values: [lojaname, excludedId || null],
  });

  if (results.rowCount > 0) {
    throw new ValidationError({
      cause: null,
      message: "O lojaname informado já está sendo utilizado.",
      action: "Utilize outro lojaname para realizar esta operação.",
    });
  }
}

async function validateUniqueEmail(email, excludedId?: string) {
  const results = await database.query({
    text: `
      SELECT
        email
      FROM
        lojas
      WHERE
        LOWER(email) = LOWER($1)
        AND ($2::uuid IS NULL OR id <> $2::uuid)
      ;`,
    values: [email, excludedId || null],
  });

  if (results.rowCount > 0) {
    throw new ValidationError({
      cause: null,
      message: "O email informado já está sendo utilizado.",
      action: "Utilize outro email para realizar esta operação.",
    });
  }
}

async function hashPasswordInObject(lojaInputValues) {
  const hashedPassword = await password.hash(lojaInputValues.password);
  lojaInputValues.password = hashedPassword;
}

const loja = {
  profile,
  create,
  findOneById,
  findAll,
  findOneByLojaname,
  findOneByEmail,
  update,
};

export default loja;
