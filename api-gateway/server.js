const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { schema, root } = require('./graphqlSchema');
const { appointmentsClient, patientsClient, billingClient, call } = require('./grpcClients');

const app = express();
app.use(express.json());

app.post('/appointments', async (req, res) => {
  try {
    const { patientId, doctorName, dateTime } = req.body;
    res.json(await call(appointmentsClient, 'ScheduleAppointment', { patientId, doctorName, dateTime }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/appointments/:id', async (req, res) => {
  try { res.json(await call(appointmentsClient, 'GetAppointment', { id: req.params.id })); }
  catch (err) { res.status(404).json({ error: err.message }); }
});

app.post('/appointments/:id/complete', async (req, res) => {
  try { res.json(await call(appointmentsClient, 'CompleteAppointment', { id: req.params.id })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/patients', async (req, res) => {
  try {
    const { name, age, phone } = req.body;
    res.json(await call(patientsClient, 'CreatePatient', { name, age, phone }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/patients/:id', async (req, res) => {
  try { res.json(await call(patientsClient, 'GetPatient', { id: req.params.id })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/patients/:id/bills', async (req, res) => {
  try { res.json(await call(billingClient, 'GetBillsByPatient', { patientId: req.params.id })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/bills/:id/pay', async (req, res) => {
  try { res.json(await call(billingClient, 'PayBill', { id: req.params.id })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.use('/graphql', graphqlHTTP({ schema, rootValue: root, graphiql: true }));

app.listen(4000, () => console.log('API Gateway running on http://localhost:4000'));