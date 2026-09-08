const express = require("express");
const router = express.Router();

const AuthController = require("../controllers/authController");
const UserController = require("../controllers/userController");

router.post("/login", AuthController.login);
router.post("/register", UserController.create);

module.exports = router;

