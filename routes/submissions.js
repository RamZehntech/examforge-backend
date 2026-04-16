const express = require("express");
const pool = require("../config/db");
const { authMiddleware } = require("../middleware/auth");

const router = express.Router();

// ==========================================
// POST /api/submit — Submit test answers
// ==========================================
router.post("/submit", authMiddleware, async (req, res) => {
  try {
    const { test_id, answers } = req.body;
    // answers = { "question_id": "selected_answer", ... }

    if (!test_id || !answers || typeof answers !== "object") {
      return res.status(400).json({ error: "test_id and answers object are required" });
    }

    // Check if already submitted
    const existing = await pool.query(
      "SELECT id FROM results WHERE user_id = $1 AND test_id = $2",
      [req.user.id, test_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "You have already submitted this test" });
    }

    // Verify test exists
    const testCheck = await pool.query("SELECT id FROM tests WHERE id = $1", [test_id]);
    if (testCheck.rows.length === 0) {
      return res.status(404).json({ error: "Test not found" });
    }

    // Get all questions with correct answers
    const questionsResult = await pool.query(
      "SELECT id, question_text, options, correct_answer FROM questions WHERE test_id = $1",
      [test_id]
    );
    const questions = questionsResult.rows;

    // Calculate score
    let score = 0;
    const details = questions.map((q) => {
      const userAnswer = answers[q.id] || "";
      const correct = userAnswer === q.correct_answer;
      if (correct) score++;
      return {
        question_id: q.id,
        question: q.question_text,
        options: q.options,
        user_answer: userAnswer,
        correct_answer: q.correct_answer,
        correct,
      };
    });

    // Save result
    const result = await pool.query(
      `INSERT INTO results (user_id, test_id, score, total_marks, answers)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, test_id, score, questions.length, JSON.stringify(details)]
    );

    res.status(201).json({
      ...result.rows[0],
      details,
    });
  } catch (err) {
    console.error("Submit error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ==========================================
// GET /api/results — Get all results for current user
// ==========================================
router.get("/results", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, t.title AS test_title, t.duration
       FROM results r
       JOIN tests t ON t.id = r.test_id
       WHERE r.user_id = $1
       ORDER BY r.submitted_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Get results error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ==========================================
// GET /api/result/:id — Get single result with details
// ==========================================
router.get("/result/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT r.*, t.title AS test_title, t.duration
       FROM results r
       JOIN tests t ON t.id = r.test_id
       WHERE r.id = $1 AND r.user_id = $2`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Result not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Get result error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
