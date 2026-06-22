const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname, 'appointments.db'));
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    patientId TEXT,
    doctorName TEXT,
    dateTime TEXT,
    status TEXT
  )`);
});
module.exports = db;
