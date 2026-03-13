const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all doctors
async function getAllDoctors(req, res) {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM doctors ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Get all doctors error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Get doctor by ID
async function getDoctorById(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?', [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('Get doctor error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Add new doctor
async function addDoctor(req, res) {
  try {
    const { name, specialization, phone, email, language } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Doctor name is required' });
    }

    const id = 'doc-' + uuidv4().slice(0, 8);

    await pool.execute(
      `INSERT INTO doctors (id, name, specialization, phone, email, language)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        specialization || 'General Physician',
        phone || null,
        email || null,
        language || 'English'
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Doctor added successfully',
      doctor_id: id,
      name
    });

  } catch (err) {
    console.error('Add doctor error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Get doctor consultations
async function getDoctorConsultations(req, res) {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT 
        c.*,
        p.name as patient_name,
        p.age as patient_age,
        p.gender as patient_gender,
        p.preferred_language
       FROM consultations c
       JOIN patients p ON c.patient_id = p.id
       WHERE c.doctor_name = (
         SELECT name FROM doctors WHERE id = ?
       )
       ORDER BY c.created_at DESC`,
      [id]
    );

    res.json(rows);
  } catch (err) {
    console.error('Get doctor consultations error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getAllDoctors, getDoctorById, addDoctor, getDoctorConsultations };