const router = require("express").Router();
const authController = require("../controllers/authController");
const { requireAuth, requirePermission } = require("../middleware/auth");
const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));
router.post("/passkey/login/options", asyncHandler(authController.passkeyAuthenticationOptions));
router.post("/passkey/login/verify", asyncHandler(authController.verifyPasskeyAuthentication));
router.get("/me", requireAuth, asyncHandler(authController.me));
router.get("/users", requireAuth, requirePermission("user:manage"), asyncHandler(authController.listUsers));
router.post("/users/:user_id/roles", requireAuth, requirePermission("user:manage"), asyncHandler(authController.assignRole));
router.get("/users/:user_id/passkeys", requireAuth, requirePermission("user:manage"), asyncHandler(authController.listPasskeys));
router.delete("/users/:user_id/passkeys/:credential_id", requireAuth, requirePermission("user:manage"), asyncHandler(authController.revokePasskey));
router.post("/users/:user_id/passkeys/options", requireAuth, asyncHandler(authController.passkeyRegistrationOptions));
router.post("/users/:user_id/passkeys/verify", requireAuth, asyncHandler(authController.verifyPasskeyRegistration));
router.post("/passkey/register/options", requireAuth, asyncHandler(authController.passkeyRegistrationOptions));
router.post("/passkey/register/verify", requireAuth, asyncHandler(authController.verifyPasskeyRegistration));

module.exports = router;
