const router = require("express").Router();
const authController = require("../controllers/authController");
const { requireAuth, requirePermission } = require("../middleware/auth");
const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));
router.get("/me", requireAuth, asyncHandler(authController.me));
router.get("/users", requireAuth, requirePermission("user:manage"), asyncHandler(authController.listUsers));
router.post("/users/:user_id/roles", requireAuth, asyncHandler(authController.assignRole));

module.exports = router;
