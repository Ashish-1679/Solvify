const express = require("express");
const router = express.Router();

const {
    requestToSolve,
    getReceivedRequests,
    acceptRequest,
    rejectRequest
} = require("../controllers/request.js");

router.post("/send/:id", requestToSolve);
router.get("/received", getReceivedRequests);
router.post("/accept/:id", acceptRequest);
router.post("/reject/:id", rejectRequest);

module.exports = router;