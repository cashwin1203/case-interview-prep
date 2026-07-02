const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const { db, init } = require('./db');

async function seed() {
  console.log('Starting database seeding...');
  
  // Make sure tables exist
  init();

  try {
    // 1. Seed Admin User
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@caseprep.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123';
    
    // Check if admin already exists
    const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
    
    if (!existingAdmin) {
      console.log(`Creating default admin user: ${adminEmail}`);
      const salt = bcrypt.genSaltSync(12);
      const passwordHash = bcrypt.hashSync(adminPassword, salt);
      
      db.prepare(`
        INSERT INTO users (email, password_hash, name, role)
        VALUES (?, ?, ?, 'admin')
      `).run(adminEmail, passwordHash, 'Platform Administrator');
      console.log('Admin user created successfully.');
    } else {
      console.log('Admin user already exists. Skipping user creation.');
    }

    // 2. Seed Frameworks
    const frameworksPath = path.join(__dirname, '..', 'data', 'frameworks.json');
    if (fs.existsSync(frameworksPath)) {
      const frameworksData = JSON.parse(fs.readFileSync(frameworksPath, 'utf8'));
      console.log(`Found ${frameworksData.length} frameworks to seed.`);
      
      const insertFramework = db.prepare(`
        INSERT OR REPLACE INTO frameworks (
          id, name, domain, description, when_to_use, steps, key_points, examples,
          diagram_type, diagram_data, pro_tips, is_active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `);
      
      db.exec('BEGIN TRANSACTION');
      let seededCount = 0;
      try {
        frameworksData.forEach((fw, idx) => {
          insertFramework.run(
            fw.id,
            fw.name,
            fw.domain,
            fw.description,
            fw.when_to_use || '',
            fw.steps ? JSON.stringify(fw.steps) : null,
            fw.key_points ? JSON.stringify(fw.key_points) : null,
            fw.examples ? JSON.stringify(fw.examples) : null,
            fw.diagram_type || null,
            fw.diagram_data ? JSON.stringify(fw.diagram_data) : null,
            fw.pro_tips ? JSON.stringify(fw.pro_tips) : null,
            fw.sort_order !== undefined ? fw.sort_order : idx
          );
          seededCount++;
        });
        db.exec('COMMIT');
        console.log(`Successfully seeded/updated ${seededCount} frameworks.`);
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    } else {
      console.error('Frameworks JSON file not found at:', frameworksPath);
    }

    // 3. Seed PM Questions
    let questionsSeeded = 0;
    const pmQuestionsPath = path.join(__dirname, '..', 'data', 'questions-pm.json');
    const insertQuestion = db.prepare(`
      INSERT OR REPLACE INTO questions (
        id, category, subcategory, type, difficulty, title, prompt, ideal_answer,
        frameworks, pitfalls, evaluation_criteria, company_tags, key_steps, follow_ups, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const runQuestionInsert = (q) => {
      insertQuestion.run(
        q.id,
        q.category,
        q.subcategory || '',
        q.type,
        q.difficulty,
        q.title,
        q.prompt,
        q.ideal_answer,
        q.frameworks ? JSON.stringify(q.frameworks) : null,
        q.pitfalls ? JSON.stringify(q.pitfalls) : null,
        q.evaluation_criteria ? JSON.stringify(q.evaluation_criteria) : null,
        q.company_tags ? JSON.stringify(q.company_tags) : null,
        q.key_steps ? JSON.stringify(q.key_steps) : null,
        q.follow_ups ? JSON.stringify(q.follow_ups) : null
      );
    };

    if (fs.existsSync(pmQuestionsPath)) {
      const pmQuestions = JSON.parse(fs.readFileSync(pmQuestionsPath, 'utf8'));
      console.log(`Found ${pmQuestions.length} PM questions to seed.`);
      
      db.exec('BEGIN TRANSACTION');
      let pmSeeded = 0;
      try {
        pmQuestions.forEach(q => {
          runQuestionInsert(q);
          pmSeeded++;
        });
        db.exec('COMMIT');
        questionsSeeded += pmSeeded;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    } else {
      console.error('PM questions JSON file not found at:', pmQuestionsPath);
    }

    // 4. Seed Consulting Questions
    const conQuestionsPath = path.join(__dirname, '..', 'data', 'questions-consulting.json');
    if (fs.existsSync(conQuestionsPath)) {
      const conQuestions = JSON.parse(fs.readFileSync(conQuestionsPath, 'utf8'));
      console.log(`Found ${conQuestions.length} Consulting questions to seed.`);
      
      db.exec('BEGIN TRANSACTION');
      let conSeeded = 0;
      try {
        conQuestions.forEach(q => {
          runQuestionInsert(q);
          conSeeded++;
        });
        db.exec('COMMIT');
        questionsSeeded += conSeeded;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    } else {
      console.error('Consulting questions JSON file not found at:', conQuestionsPath);
    }

    console.log(`Successfully seeded/updated ${questionsSeeded} total questions.`);
    console.log('Database seeding complete! 🎉');
  } catch (err) {
    console.error('Seeding encountered an error:', err);
    process.exit(1);
  }
}

// If run directly
if (require.main === module) {
  seed();
}

module.exports = seed;
