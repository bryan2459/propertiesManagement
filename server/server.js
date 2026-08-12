const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('./db');

const app = express();
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

const handleDbError = (res, err) => {
  console.error(err);
  res.status(500).json({ error: 'Database error' });
};

app.get('/api/properties', (req, res) => {
  db.all('SELECT * FROM Property ORDER BY PropertyID DESC', (err, rows) => {
    if (err) return handleDbError(res, err);
    res.json(rows);
  });
});

app.post('/api/properties', (req, res) => {
  const { Address, OwnerName } = req.body;
  if (!Address || !OwnerName) {
    return res.status(400).json({ error: 'Address and OwnerName are required.' });
  }
  db.run('INSERT INTO Property (Address, OwnerName) VALUES (?, ?)', [Address, OwnerName], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ PropertyID: this.lastID, Address, OwnerName });
  });
});

app.put('/api/properties/:id', (req, res) => {
  const { id } = req.params;
  const { Address, OwnerName } = req.body;
  db.run(
    'UPDATE Property SET Address = ?, OwnerName = ? WHERE PropertyID = ?',
    [Address, OwnerName, id],
    function (err) {
      if (err) return handleDbError(res, err);
      res.json({ PropertyID: Number(id), Address, OwnerName });
    }
  );
});

app.delete('/api/properties/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM Property WHERE PropertyID = ?', [id], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ deleted: this.changes });
  });
});

app.get('/api/years', (req, res) => {
  const { propertyId } = req.query;
  const query = propertyId ? 'SELECT * FROM YearTable WHERE PropertyID = ? ORDER BY CalendarYear DESC' : 'SELECT * FROM YearTable ORDER BY CalendarYear DESC';
  const params = propertyId ? [propertyId] : [];
  db.all(query, params, (err, rows) => {
    if (err) return handleDbError(res, err);
    res.json(rows);
  });
});

app.post('/api/years', (req, res) => {
  const { PropertyID, CalendarYear } = req.body;
  if (!PropertyID || !CalendarYear) {
    return res.status(400).json({ error: 'PropertyID and CalendarYear are required.' });
  }
  db.run('INSERT INTO YearTable (PropertyID, CalendarYear) VALUES (?, ?)', [PropertyID, CalendarYear], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ YearID: this.lastID, PropertyID, CalendarYear });
  });
});

app.put('/api/years/:id', (req, res) => {
  const { id } = req.params;
  const { CalendarYear } = req.body;
  db.run('UPDATE YearTable SET CalendarYear = ? WHERE YearID = ?', [CalendarYear, id], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ YearID: Number(id), CalendarYear });
  });
});

app.delete('/api/years/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM YearTable WHERE YearID = ?', [id], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ deleted: this.changes });
  });
});

app.get('/api/months', (req, res) => {
  const { yearId } = req.query;
  const query = yearId ? 'SELECT * FROM MonthTable WHERE YearID = ? ORDER BY MonthNumber' : 'SELECT * FROM MonthTable ORDER BY YearID, MonthNumber';
  const params = yearId ? [yearId] : [];
  db.all(query, params, (err, rows) => {
    if (err) return handleDbError(res, err);
    res.json(rows);
  });
});

app.post('/api/months', (req, res) => {
  const { YearID, MonthNumber } = req.body;
  if (!YearID || !MonthNumber) {
    return res.status(400).json({ error: 'YearID and MonthNumber are required.' });
  }
  db.run('INSERT INTO MonthTable (YearID, MonthNumber) VALUES (?, ?)', [YearID, MonthNumber], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ MonthID: this.lastID, YearID, MonthNumber });
  });
});

app.put('/api/months/:id', (req, res) => {
  const { id } = req.params;
  const { MonthNumber } = req.body;
  db.run('UPDATE MonthTable SET MonthNumber = ? WHERE MonthID = ?', [MonthNumber, id], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ MonthID: Number(id), MonthNumber });
  });
});

app.delete('/api/months/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM MonthTable WHERE MonthID = ?', [id], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ deleted: this.changes });
  });
});

app.get('/api/transactions', (req, res) => {
  const { monthId } = req.query;
  if (!monthId) {
    return res.status(400).json({ error: 'monthId query parameter required' });
  }
  db.all('SELECT * FROM TransactionTable WHERE MonthID = ? ORDER BY TransactionDate DESC', [monthId], (err, rows) => {
    if (err) return handleDbError(res, err);
    const formatted = rows.map((row) => ({
      ...row,
      Attachments: row.Attachments ? JSON.parse(row.Attachments) : []
    }));
    res.json(formatted);
  });
});

app.post('/api/transactions', upload.array('attachments'), (req, res) => {
  const { MonthID, Amount, TransactionDate, Description } = req.body;
  if (!MonthID || !Amount || !TransactionDate) {
    return res.status(400).json({ error: 'MonthID, Amount, and TransactionDate are required.' });
  }
  const attachments = (req.files || []).map((file) => ({
    originalName: file.originalname,
    url: `http://localhost:4000/uploads/${file.filename}`
  }));
  db.run(
    'INSERT INTO TransactionTable (MonthID, Amount, TransactionDate, Description, Attachments) VALUES (?, ?, ?, ?, ?)',
    [MonthID, Amount, TransactionDate, Description || '', JSON.stringify(attachments)],
    function (err) {
      if (err) return handleDbError(res, err);
      res.json({
        TransactionID: this.lastID,
        MonthID: Number(MonthID),
        Amount: Number(Amount),
        TransactionDate,
        Description: Description || '',
        Attachments: attachments
      });
    }
  );
});

app.put('/api/transactions/:id', upload.array('attachments'), (req, res) => {
  const { id } = req.params;
  const { Amount, TransactionDate, Description } = req.body;
  db.get('SELECT Attachments FROM TransactionTable WHERE TransactionID = ?', [id], (err, row) => {
    if (err) return handleDbError(res, err);
    if (!row) return res.status(404).json({ error: 'Transaction not found.' });
    const existing = row.Attachments ? JSON.parse(row.Attachments) : [];
    const additions = (req.files || []).map((file) => ({
      originalName: file.originalname,
      url: `http://localhost:4000/uploads/${file.filename}`
    }));
    const attachments = JSON.stringify([...existing, ...additions]);
    db.run(
      'UPDATE TransactionTable SET Amount = ?, TransactionDate = ?, Description = ?, Attachments = ? WHERE TransactionID = ?',
      [Amount, TransactionDate, Description || '', attachments, id],
      function (updateErr) {
        if (updateErr) return handleDbError(res, updateErr);
        res.json({
          TransactionID: Number(id),
          Amount: Number(Amount),
          TransactionDate,
          Description: Description || '',
          Attachments: [...existing, ...additions]
        });
      }
    );
  });
});

app.delete('/api/transactions/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM TransactionTable WHERE TransactionID = ?', [id], function (err) {
    if (err) return handleDbError(res, err);
    res.json({ deleted: this.changes });
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
