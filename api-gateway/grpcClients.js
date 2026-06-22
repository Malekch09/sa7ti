const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

function loadProto(file) {
  const PROTO_PATH = path.join(__dirname, '../proto', file);
  return protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
}

const appointmentsDef = grpc.loadPackageDefinition(loadProto('appointments.proto')).appointments;
const patientsDef = grpc.loadPackageDefinition(loadProto('patients.proto')).patients;
const billingDef = grpc.loadPackageDefinition(loadProto('billing.proto')).billing;

const appointmentsClient = new appointmentsDef.AppointmentService('localhost:50052', grpc.credentials.createInsecure());
const patientsClient = new patientsDef.PatientService('localhost:50051', grpc.credentials.createInsecure());
const billingClient = new billingDef.BillingService('localhost:50053', grpc.credentials.createInsecure());

function call(client, method, request) {
  return new Promise((resolve, reject) => {
    client[method](request, (err, response) => {
      if (err) return reject(err);
      resolve(response);
    });
  });
}

module.exports = { appointmentsClient, patientsClient, billingClient, call };