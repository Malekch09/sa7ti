const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const PROTO_PATH = path.join(__dirname, '../proto/patients.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
const patientsProto = grpc.loadPackageDefinition(packageDef).patients;
const client = new patientsProto.PatientService('localhost:50051', grpc.credentials.createInsecure());

client.CreatePatient({ name: 'Ahmed Ben Ali', age: 34, phone: '21612345678' }, (err, response) => {
  if (err) return console.error(err.message);
  console.log('Created patient:', response);
  client.GetPatient({ id: response.id }, (err2, res2) => {
    if (err2) return console.error(err2.message);
    console.log('Fetched patient:', res2);
  });
});