const express = require("express");
const router = express.Router();

// Register API
router.post("/register", async(req, res) => {
    try {
        const { username, phone, password, avatar } = req.body;

        if (!username || !phone || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Add your user registration and database logic here

        res.status(201).json({
            success: true,
            message: "Registration route is working"
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed"
        });
    }
});

module.exports = router;