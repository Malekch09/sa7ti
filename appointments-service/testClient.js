const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const PROTO_PATH = path.join(__dirname, '../proto/appointments.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
const appointmentsProto = grpc.loadPackageDefinition(packageDef).appointments;
const client = new appointmentsProto.AppointmentService('localhost:50052', grpc.credentials.createInsecure());

client.ScheduleAppointment({ patientId: 'patient-123', doctorName: 'Dr. Ben Salah', dateTime: '2026-06-25T10:00:00' }, (err, response) => {
  if (err) return console.error('ScheduleAppointment error:', err.message);
  console.log('Created appointment:', response);
  client.CheckDoctorAvailability({ doctorName: 'Dr. Ben Salah', dateTime: '2026-06-25T10:00:00' }, (err2, res2) => {
    if (err2) return console.error(err2.message);
    console.log('Available (should be false)?', res2.available);
  });
  client.CompleteAppointment({ id: response.id }, (err3, res3) => {
    if (err3) return console.error(err3.message);
    console.log('Completed:', res3);
  });
});