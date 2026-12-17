const bcrypt = require("bcryptjs");
const { query } = require("../../utils/db");
const { withTransaction } = require("../../utils/transaction");

async function findUserByEmail(email) {
  const result = await query(
    `SELECT id, email, password_hash, full_name, role, is_active
     FROM users
     WHERE LOWER(email) = $1
     LIMIT 1`,
    [email.trim().toLowerCase()]
  );
  return result.rows[0] ?? null;
}

async function verifyUserCredentials(email, password) {
  const user = await findUserByEmail(email);
  if (!user || !user.is_active) {
    return null;
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.full_name,
    role: user.role,
  };
}

async function createPatientAccount({
  fullName,
  email,
  phone,
  password,
  dateOfBirth,
  gender,
}) {
  const passwordHash = await bcrypt.hash(password, 10);

  return withTransaction(async (client) => {
    const userRes = await client.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ($1, $2, $3, $4, 'patient')
       RETURNING id`,
      [
        email.trim().toLowerCase(),
        passwordHash,
        fullName.trim(),
        phone.trim(),
      ]
    );
    const userId = userRes.rows[0].id;

    const tempCode = `TMP-${userId}-${Date.now()}`;
    const patientRes = await client.query(
      `INSERT INTO patients (user_id, patient_code, full_name, phone, email, date_of_birth, gender)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        userId,
        tempCode,
        fullName.trim(),
        phone.trim(),
        email.trim().toLowerCase(),
        dateOfBirth || null,
        gender || null,
      ]
    );
    const patientId = patientRes.rows[0].id;
    const patientCode = `PAT-${String(patientId).padStart(5, "0")}`;

    await client.query(`UPDATE patients SET patient_code = $1 WHERE id = $2`, [
      patientCode,
      patientId,
    ]);

    return { userId, patientId, patientCode };
  });
}

module.exports = {
  findUserByEmail,
  verifyUserCredentials,
  createPatientAccount,
};
