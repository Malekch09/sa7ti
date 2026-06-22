const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { publishAppointmentScheduled, publishAppointmentCompleted } = require('./kafka');

const PROTO_PATH = path.join(__dirname, '../proto/appointments.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
const appointmentsProto = grpc.loadPackageDefinition(packageDef).appointments;

function scheduleAppointment(call, callback) {
  const { patientId, doctorName, dateTime } = call.request;
  const id = uuidv4();
  const status = 'scheduled';
  db.run('INSERT INTO appointments (id, patientId, doctorName, dateTime, status) VALUES (?, ?, ?, ?, ?)',
    [id, patientId, doctorName, dateTime, status], async (err) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      const appointment = { id, patientId, doctorName, dateTime, status };
      try { await publishAppointmentScheduled(appointment); }
      catch (e) { console.warn('[appointments-service] Kafka not available:', e.message); }
      callback(null, appointment);
    });
}

function checkDoctorAvailability(call, callback) {
  const { doctorName, dateTime } = call.request;
  db.get('SELECT * FROM appointments WHERE doctorName = ? AND dateTime = ? AND status != "cancelled"',
    [doctorName, dateTime], (err, row) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      callback(null, { available: !row });
    });
}

function completeAppointment(call, callback) {
  const { id } = call.request;
  db.run('UPDATE appointments SET status = "completed" WHERE id = ?', [id], function (err) {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    db.get('SELECT * FROM appointments WHERE id = ?', [id], async (err2, row) => {
      if (err2) return callback({ code: grpc.status.INTERNAL, message: err2.message });
      if (!row) return callback({ code: grpc.status.NOT_FOUND, message: 'Appointment not found' });
      try { await publishAppointmentCompleted(row); }
      catch (e) { console.warn('[appointments-service] Kafka not available:', e.message); }
      callback(null, row);
    });
  });
}

function getAppointment(call, callback) {
  db.get('SELECT * FROM appointments WHERE id = ?', [call.request.id], (err, row) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (!row) return callback({ code: grpc.status.NOT_FOUND, message: 'Appointment not found' });
    callback(null, row);
  });
}

function main() {
  const server = new grpc.Server();
  server.addService(appointmentsProto.AppointmentService.service, {
    ScheduleAppointment: scheduleAppointment,
    CheckDoctorAvailability: checkDoctorAvailability,
    CompleteAppointment: completeAppointment,
    GetAppointment: getAppointment
  });
  server.bindAsync('0.0.0.0:50052', grpc.ServerCredentials.createInsecure(), () => {
    console.log('Appointments Service gRPC running on port 50052');
  });
}
main();
