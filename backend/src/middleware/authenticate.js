const { query } = require("../utils/db");

/**
 * Verifies the session cookie and re-validates that the user exists and is active in PostgreSQL.
 */
async function authenticateUser(req, res, next) {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const result = await query(
      `SELECT id, email, full_name, role, is_active
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [userId]
    );

    const dbUser = result.rows[0];
    if (!dbUser || !dbUser.is_active) {
      req.session.destroy(() => {});
      return res
        .status(401)
        .json({ error: "Account is inactive or no longer exists." });
    }

    req.user = {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.full_name,
      role: dbUser.role,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

async function getDoctorIdByUserId(userId) {
  const result = await query(
    `SELECT id FROM doctors WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return result.rows[0]?.id ?? null;
}

async function getPatientIdByUserId(userId) {
  const result = await query(
    `SELECT id FROM patients WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return result.rows[0]?.id ?? null;
}

module.exports = {
  authenticateUser,
  getDoctorIdByUserId,
  getPatientIdByUserId,
};
