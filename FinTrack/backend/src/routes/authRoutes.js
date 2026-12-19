const express = require("express");
const authController = require("../controllers/authController");
const authenticate = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/google", authController.googleStart);
router.get("/google/callback", authController.googleCallback);
router.post("/google/exchange", authController.googleExchange);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);
router.get("/me", authenticate, authController.me);

module.exports = router;
