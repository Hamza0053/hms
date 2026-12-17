const express = require("express");
const { authenticateUser } = require("../../middleware/authenticate");
const { validateBody } = require("../../middleware/validate");
const { asyncHandler } = require("../../utils/helpers");
const authController = require("./auth.controller");
const { loginSchema, registerPatientSchema } = require("./auth.schemas");

const router = express.Router();

router.get("/csrf", authController.getCsrfToken);
router.post("/login", validateBody(loginSchema), authController.login);
router.post(
  "/register",
  validateBody(registerPatientSchema),
  asyncHandler(authController.register)
);
router.post("/logout", authenticateUser, authController.logout);
router.get("/me", authenticateUser, authController.me);

module.exports = router;
