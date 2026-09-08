const express = require("express");
const ProductController = require("../controllers/productController");

const router = express.Router();

router.post("/", ProductController.create);
router.get("/", ProductController.findAll);
router.get("/:id", ProductController.findOne);
router.put("/:id", ProductController.update);
router.delete("/:id", ProductController.delete);

module.exports = router;
