const pool = require('../config/database');

// Get all pending lab orders
async function getPendingLabOrders(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT 
        l.id as order_id,
        l.test_name,
        l.test_type,
        l.priority,
        l.instructions,
        l.status,
        l.result,
        l.created_at,
        pat.id as patient_id,
        pat.name as patient_name,
        pat.age,
        pat.gender,
        pat.preferred_language
       FROM lab_orders l
       JOIN patients pat ON l.patient_id = pat.id
       WHERE l.status != 'Completed'
       ORDER BY 
         CASE l.priority 
           WHEN 'Urgent' THEN 1 
           WHEN 'Normal' THEN 2 
           WHEN 'Routine' THEN 3 
           ELSE 4 
         END,
         l.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Get pending lab orders error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Submit lab result
async function submitLabResult(req, res) {
  try {
    const { id } = req.params;
    const { result } = req.body;

    if (!result) {
      return res.status(400).json({ error: 'Result is required' });
    }

    const [updateResult] = await pool.execute(
      `UPDATE lab_orders 
       SET status = 'Completed', result = ?, completed_at = NOW()
       WHERE id = ?`,
      [result, id]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Lab order not found' });
    }

    // Get lab order details for department update
    const [rows] = await pool.execute(
      `SELECT l.*, pat.id as patient_id 
       FROM lab_orders l
       JOIN patients pat ON l.patient_id = pat.id
       WHERE l.id = ?`,
      [id]
    );

    if (rows.length > 0) {
      const order = rows[0];
      await pool.execute(
        `INSERT INTO department_updates 
         (patient_id, consultation_id, department, update_type, update_details, updated_by)
         VALUES (?, ?, 'Laboratory', 'Lab Result Submitted', ?, 'Lab Technician')`,
        [
          order.patient_id,
          order.consultation_id,
          `${order.test_name} result: ${result}`
        ]
      );
    }

    res.json({
      success: true,
      message: 'Lab result submitted successfully'
    });

  } catch (err) {
    console.error('Submit lab result error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Update lab order status
async function updateLabStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    await pool.execute(
      'UPDATE lab_orders SET status = ? WHERE id = ?',
      [status, id]
    );

    res.json({
      success: true,
      message: 'Lab order status updated'
    });

  } catch (err) {
    console.error('Update lab status error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Get all lab orders
async function getAllLabOrders(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT 
        l.*,
        pat.name as patient_name,
        pat.id as patient_id
       FROM lab_orders l
       JOIN patients pat ON l.patient_id = pat.id
       ORDER BY l.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getPendingLabOrders, submitLabResult, updateLabStatus, getAllLabOrders };