const { ensureCsrfToken } = require("../../middleware/csrf");
const { AppError } = require("../../utils/helpers");
const authService = require("./auth.service");

function getCsrfToken(req, res) {
  const csrfToken = ensureCsrfToken(req);
  res.json({ csrfToken });
}

async function login(req, res, next) {
  try {
    const { email, password } = req.validatedBody;
    const user = await authService.verifyUserCredentials(email, password);
    if (!user) {
      throw new AppError(
        "Invalid email or password, or account is inactive.",
        401
      );
    }

    // Prevent session fixation by regenerating session ID after login
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return next(regenErr);
      }

      req.session.userId = user.id;
      req.session.userRole = user.role;
      const csrfToken = ensureCsrfToken(req);

      req.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }
        return res.json({ user, csrfToken });
      });
    });
  } catch (error) {
    return next(error);
  }
}

async function register(req, res) {
  const data = req.validatedBody;
  const existing = await authService.findUserByEmail(data.email);
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const created = await authService.createPatientAccount(data);
  res.status(201).json({
    message: "Registration successful. You can now sign in.",
    patientCode: created.patientCode,
  });
}

function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie("hms.sid");
    return res.json({ message: "Signed out successfully." });
  });
}

function me(req, res) {
  const csrfToken = ensureCsrfToken(req);
  res.json({ user: req.user, csrfToken });
}

module.exports = {
  getCsrfToken,
  login,
  register,
  logout,
  me,
};
