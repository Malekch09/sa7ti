const { buildSchema } = require('graphql');
const { appointmentsClient, patientsClient, billingClient, call } = require('./grpcClients');

const schema = buildSchema(`
  type Appointment { id: String patientId: String doctorName: String dateTime: String status: String }
  type Patient { id: String name: String age: Int phone: String medicalHistory: String }
  type Bill { id: String patientId: String appointmentId: String amount: Float status: String }
  type PatientFullRecord { patient: Patient appointment: Appointment bills: [Bill] }
  type Query {
    appointment(id: String!): Appointment
    fullRecord(patientId: String!, appointmentId: String!): PatientFullRecord
  }
`);

const root = {
  appointment: async ({ id }) => await call(appointmentsClient, 'GetAppointment', { id }),
  fullRecord: async ({ patientId, appointmentId }) => {
    let patient = null, appointment = null, bills = [];
    try { patient = await call(patientsClient, 'GetPatient', { id: patientId }); } catch (e) { console.warn(e.message); }
    try { appointment = await call(appointmentsClient, 'GetAppointment', { id: appointmentId }); } catch (e) { console.warn(e.message); }
    try { const res = await call(billingClient, 'GetBillsByPatient', { patientId }); bills = res.bills || []; } catch (e) { console.warn(e.message); }
    return { patient, appointment, bills };
  }
};

module.exports = { schema, root };