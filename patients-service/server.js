const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');

const PROTO_PATH = path.join(__dirname, '../proto/patients.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
const patientsProto = grpc.loadPackageDefinition(packageDef).patients;

function createPatient(call, callback) {
  const { name, age, phone } = call.request;
  const id = uuidv4();
  const medicalHistory = '';
  db.run('INSERT INTO patients (id, name, age, phone, medicalHistory) VALUES (?, ?, ?, ?, ?)',
    [id, name, age, phone, medicalHistory], (err) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      callback(null, { id, name, age, phone, medicalHistory });
    });
}

function getPatient(call, callback) {
  db.get('SELECT * FROM patients WHERE id = ?', [call.request.id], (err, row) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (!row) return callback({ code: grpc.status.NOT_FOUND, message: 'Patient not found' });
    callback(null, row);
  });
}

function updateMedicalHistory(call, callback) {
  const { id, note } = call.request;
  db.get('SELECT * FROM patients WHERE id = ?', [id], (err, row) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (!row) return callback({ code: grpc.status.NOT_FOUND, message: 'Patient not found' });
    const updatedHistory = row.medicalHistory ? `${row.medicalHistory}; ${note}` : note;
    db.run('UPDATE patients SET medicalHistory = ? WHERE id = ?', [updatedHistory, id], (err2) => {
      if (err2) return callback({ code: grpc.status.INTERNAL, message: err2.message });
      callback(null, { ...row, medicalHistory: updatedHistory });
    });
  });
}

function main() {
  const server = new grpc.Server();
  server.addService(patientsProto.PatientService.service, {
    CreatePatient: createPatient,
    GetPatient: getPatient,
    UpdateMedicalHistory: updateMedicalHistory
  });
  server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), () => {
    console.log('Patients Service gRPC running on port 50051');
  });
}
main();