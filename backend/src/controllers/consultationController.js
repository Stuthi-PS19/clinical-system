const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { processConsultation, translateText } = require('../services/aiService');

// Process consultation
async function processConsult(req, res) {
  try {
    const { patient_id, doctor_name, patient_language, transcript } = req.body;

    if (!patient_id) return res.status(400).json({ error: 'Patient ID is required' });
    if (!transcript) return res.status(400).json({ error: 'Transcript is required' });

    // Check patient exists
    const [patients] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?', [patient_id]
    );
    if (patients.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Translate transcript to English if needed
    let translatedTranscript = transcript;
    if (patient_language && patient_language !== 'English') {
      translatedTranscript = await translateText(transcript, 'English');
    }

    // Process with Gemini AI
    const structured_data = await processConsultation(
      transcript,
      patient_language || 'English',
      doctor_name || 'Doctor'
    );

    // Save consultation
    const consultationId = 'con-' + uuidv4().slice(0, 8);
    await pool.execute(
      `INSERT INTO consultations 
       (id, patient_id, doctor_name, original_transcript, translated_transcript, 
        patient_language, symptoms, diagnosis, notes, follow_up_instructions, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed')`,
      [
        consultationId,
        patient_id,
        doctor_name || 'Doctor',
        transcript,
        translatedTranscript,
        patient_language || 'English',
        structured_data.symptoms || '',
        structured_data.diagnosis || '',
        structured_data.clinical_notes || '',
        structured_data.follow_up_instructions || ''
      ]
    );

    // Save prescriptions
    if (structured_data.prescriptions && structured_data.prescriptions.length > 0) {
      for (const rx of structured_data.prescriptions) {
        await pool.execute(
          `INSERT INTO prescriptions 
           (consultation_id, patient_id, medication_name, dosage, frequency, duration, instructions, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
          [
            consultationId,
            patient_id,
            rx.medication_name || '',
            rx.dosage || '',
            rx.frequency || '',
            rx.duration || '',
            rx.instructions || ''
          ]
        );
      }
    }

    // Save lab orders
    if (structured_data.diagnostic_tests && structured_data.diagnostic_tests.length > 0) {
      for (const test of structured_data.diagnostic_tests) {
        await pool.execute(
          `INSERT INTO lab_orders 
           (consultation_id, patient_id, test_name, test_type, priority, instructions, status)
           VALUES (?, ?, ?, ?, ?, ?, 'Ordered')`,
          [
            consultationId,
            patient_id,
            test.test_name || '',
            test.test_type || 'General',
            test.priority || 'Normal',
            test.instructions || ''
          ]
        );
      }
    }

    // Save department update
    await pool.execute(
      `INSERT INTO department_updates 
       (patient_id, consultation_id, department, update_type, update_details, updated_by)
       VALUES (?, ?, 'Consultation', 'New Consultation', ?, ?)`,
      [
        patient_id,
        consultationId,
        `Diagnosis: ${structured_data.diagnosis || 'N/A'}`,
        doctor_name || 'Doctor'
      ]
    );

    res.json({
      success: true,
      consultation_id: consultationId,
      structured_data,
      translated_transcript: translatedTranscript
    });

  } catch (err) {
    console.error('Process consultation error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Get all consultations
async function getAllConsultations(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT c.*, p.name as patient_name 
       FROM consultations c
       JOIN patients p ON c.patient_id = p.id
       ORDER BY c.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { processConsult, getAllConsultations };