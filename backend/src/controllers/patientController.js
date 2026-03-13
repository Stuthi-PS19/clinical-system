const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Register new patient
async function registerPatient(req, res) {
  try {
    const { name, age, gender, phone, email, address, preferred_language, blood_group } = req.body;

    if (!name) return res.status(400).json({ error: 'Patient name is required' });

    const id = 'pat-' + uuidv4().slice(0, 8);

    await pool.execute(
      `INSERT INTO patients (id, name, age, gender, phone, email, address, preferred_language, blood_group)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, age || null, gender || null, phone || null, email || null, address || null, preferred_language || 'English', blood_group || null]
    );

    res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      patient_id: id,
      name
    });

  } catch (err) {
    console.error('Register patient error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Get all patients
async function getAllPatients(req, res) {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM patients ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Get patient full record
async function getPatientRecord(req, res) {
  try {
    const { id } = req.params;

    // Get patient info
    const [patients] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?', [id]
    );

    if (patients.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const patient = patients[0];

    // Get consultations
    const [consultations] = await pool.execute(
      `SELECT c.*, c.created_at as consultation_date
       FROM consultations c
       WHERE c.patient_id = ?
       ORDER BY c.created_at DESC`,
      [id]
    );

    // Get prescriptions
    const [prescriptions] = await pool.execute(
      'SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY created_at DESC',
      [id]
    );

    // Get lab orders
    const [diagnostics] = await pool.execute(
      'SELECT * FROM lab_orders WHERE patient_id = ? ORDER BY created_at DESC',
      [id]
    );

    // Get department updates
    const [department_updates] = await pool.execute(
      'SELECT * FROM department_updates WHERE patient_id = ? ORDER BY updated_at DESC',
      [id]
    );

    res.json({
      patient: {
        ...patient,
        patient_id: patient.id
      },
      consultations,
      prescriptions,
      diagnostics,
      department_updates
    });

  } catch (err) {
    console.error('Get patient record error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Search patient
async function searchPatient(req, res) {
  try {
    const { q } = req.query;
    const [rows] = await pool.execute(
      `SELECT * FROM patients 
       WHERE name LIKE ? OR phone LIKE ? OR id LIKE ?
       ORDER BY created_at DESC`,
      [`%${q}%`, `%${q}%`, `%${q}%`]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { registerPatient, getAllPatients, getPatientRecord, searchPatient };