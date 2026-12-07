const router = require("express").Router();
const biometricController = require("../controllers/biometricController");
const { requireAuth, requirePermission } = require("../middleware/auth");
const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

router.use(requireAuth);
router.post("/transfer/options", requirePermission("transaction.transfer"), asyncHandler(biometricController.transferOptions));
router.post("/transfer/verify", requirePermission("transaction.transfer"), asyncHandler(biometricController.verifyTransfer));
module.exports = router;
