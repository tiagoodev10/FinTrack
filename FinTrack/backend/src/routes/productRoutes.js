const express = require("express");
const ProductController = require("../controllers/productController");
const authenticate = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/", authenticate, ProductController.create);
router.get("/", ProductController.findAll);
router.get("/:id", ProductController.findOne);
router.put("/:id", authenticate, ProductController.update);
router.delete("/:id", authenticate, ProductController.delete);

module.exports = router;
