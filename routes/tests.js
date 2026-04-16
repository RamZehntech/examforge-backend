const express = require("express");
const pool = require("../config/db");
const { authMiddleware, adminOnly } = require("../middleware/auth");

const router = express.Router();

// ==========================================
// GET /api/tests — List all tests
// ==========================================
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, COUNT(q.id)::int AS question_count
      FROM tests t
      LEFT JOIN questions q ON q.test_id = t.id
      GROUP BY t.id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Get tests error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ==========================================
// GET /api/tests/:id — Get test with questions
// (hides correct_answer from students)
// ==========================================
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Get test info
    const testResult = await pool.query("SELECT * FROM tests WHERE id = $1", [id]);
    if (testResult.rows.length === 0) {
      return res.status(404).json({ error: "Test not found" });
    }

    // Get questions (hide correct_answer for students)
    let questions;
    if (req.user.role === "admin") {
      questions = await pool.query(
        "SELECT id, question_text, options, correct_answer FROM questions WHERE test_id = $1 ORDER BY id",
        [id]
      );
    } else {
      questions = await pool.query(
        "SELECT id, question_text, options FROM questions WHERE test_id = $1 ORDER BY id",
        [id]
      );
    }

    // Check if student already submitted
    let alreadySubmitted = false;
    if (req.user.role === "student") {
      const subCheck = await pool.query(
        "SELECT id FROM results WHERE user_id = $1 AND test_id = $2",
        [req.user.id, id]
      );
      alreadySubmitted = subCheck.rows.length > 0;
    }

    res.json({
      ...testResult.rows[0],
      questions: questions.rows,
      already_submitted: alreadySubmitted,
    });
  } catch (err) {
    console.error("Get test error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ==========================================
// POST /api/tests — Admin: Create test from JSON
// ==========================================
router.post("/", authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const { title, duration, questions } = req.body;

    // Validation
    if (!title || !duration || !questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "Title, duration, and questions array are required" });
    }
    if (typeof duration !== "number" || duration < 1 || duration > 300) {
      return res.status(400).json({ error: "Duration must be between 1 and 300 minutes" });
    }

    // Validate each question
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question || !q.options || !Array.isArray(q.options) || q.options.length < 2 || !q.correct_answer) {
        return res.status(400).json({ error: `Question ${i + 1} is incomplete. Need: question, options (2+), correct_answer` });
      }
      if (!q.options.includes(q.correct_answer)) {
        return res.status(400).json({ error: `Question ${i + 1}: correct_answer "${q.correct_answer}" is not in the options` });
      }
    }

    // Insert using transaction
    await client.query("BEGIN");

    const testResult = await client.query(
      "INSERT INTO tests (title, duration) VALUES ($1, $2) RETURNING *",
      [title.trim(), duration]
    );
    const test = testResult.rows[0];

    for (const q of questions) {
      await client.query(
        "INSERT INTO questions (test_id, question_text, options, correct_answer) VALUES ($1, $2, $3, $4)",
        [test.id, q.question, JSON.stringify(q.options), q.correct_answer]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      ...test,
      question_count: questions.length,
      message: `Test "${title}" created with ${questions.length} questions`,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Create test error:", err);
    res.status(500).json({ error: "Server error" });
  } finally {
    client.release();
  }
});

module.exports = router;
