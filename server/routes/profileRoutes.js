const express = require("express");

const {
    getMyProfile,
    getUserProfile,
    updateMyProfile
} = require("../controllers/profileController");

const router = express.Router();

router.get("/me", getMyProfile);

router.patch("/me", updateMyProfile);

router.get("/:userId", getUserProfile);

module.exports = router;