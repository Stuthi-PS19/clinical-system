const pool = require('../config/database');

// Get all pending prescriptions
async function getPendingPrescriptions(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT 
        p.id as prescription_id,
        p.medication_name,
        p.dosage,
        p.frequency,
        p.duration,
        p.instructions,
        p.status,
        p.created_at,
        pat.id as patient_id,
        pat.name as patient_name,
        pat.age,
        pat.gender,
        pat.preferred_language
       FROM prescriptions p
       JOIN patients pat ON p.patient_id = pat.id
       WHERE p.status = 'Pending'
       ORDER BY p.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Get pending prescriptions error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Dispense prescription
async function dispensePrescription(req, res) {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      `UPDATE prescriptions 
       SET status = 'Dispensed', dispensed_at = NOW()
       WHERE id = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    // Get prescription details for department update
    const [rows] = await pool.execute(
      `SELECT p.*, pat.id as patient_id 
       FROM prescriptions p
       JOIN patients pat ON p.patient_id = pat.id
       WHERE p.id = ?`,
      [id]
    );

    if (rows.length > 0) {
      const rx = rows[0];
      await pool.execute(
        `INSERT INTO department_updates 
         (patient_id, consultation_id, department, update_type, update_details, updated_by)
         VALUES (?, ?, 'Pharmacy', 'Prescription Dispensed', ?, 'Pharmacist')`,
        [
          rx.patient_id,
          rx.consultation_id,
          `${rx.medication_name} - ${rx.dosage} dispensed`
        ]
      );
    }

    res.json({
      success: true,
      message: 'Prescription dispensed successfully'
    });

  } catch (err) {
    console.error('Dispense prescription error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Get all prescriptions
async function getAllPrescriptions(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT 
        p.*,
        pat.name as patient_name,
        pat.id as patient_id
       FROM prescriptions p
       JOIN patients pat ON p.patient_id = pat.id
       ORDER BY p.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getPendingPrescriptions, dispensePrescription, getAllPrescriptions };