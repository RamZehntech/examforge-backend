// Run this once to create the admin user:
//   node seed-admin.js

const bcrypt = require("bcryptjs");
const pool = require("./config/db");
require("dotenv").config();

async function seedAdmin() {
  try {
    const email = "admin@exam.com";
    const password = "admin123";
    const name = "Admin";

    // Check if admin exists
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rows.length > 0) {
      console.log("⚠️  Admin user already exists");
      process.exit(0);
    }

    // Hash and insert
    const hashed = await bcrypt.hash(password, 12);
    await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)",
      [name, email, hashed, "admin"]
    );

    console.log("✅ Admin user created:");
    console.log("   Email:    admin@exam.com");
    console.log("   Password: admin123");
    console.log("   Role:     admin");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err.message);
    process.exit(1);
  }
}

seedAdmin();
