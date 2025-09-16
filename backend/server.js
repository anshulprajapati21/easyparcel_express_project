require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { sequelize, User, Parcel, TrackingEvent } = require('./models');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(bodyParser.json());

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change_this_secure_token';

// simple admin middleware for event endpoint
function checkAdmin(req, res, next) {
  if (req.method === 'POST' && req.path.match(/^\/api\/parcels\/.*\/events$/)) {
    const token = req.headers['x-admin-token'];
    if (!token || token !== ADMIN_TOKEN) return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
app.use(checkAdmin);

// health
app.get('/api/health', (req, res) => res.json({ status: 'ok', name: 'EasyParcel Express Backend' }));

// create user
app.post('/api/users', async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const user = await User.create({ name, email, phone });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// create parcel (booking)
app.post('/api/parcels', async (req, res) => {
  try {
    const { userId, sender_address, receiver_name, receiver_address, weight, route } = req.body;
    if (!sender_address || !receiver_name || !receiver_address) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const tracking_code = 'EPE-' + uuidv4().split('-')[0].toUpperCase();
    const initialCity = route && route.length ? route[0].city : (sender_address.split(',')[0] || '');
    const daysRemaining = (route && route.length) ? Math.max(0, route.length - 1) : 3;
    const expectedDelivery = new Date(Date.now() + daysRemaining*24*60*60*1000);

    const parcel = await Parcel.create({
      tracking_code,
      userId: userId || null,
      sender_address,
      receiver_name,
      receiver_address,
      weight: weight || null,
      status: 'booked',
      current_city: initialCity,
      route: JSON.stringify(route || []),
      expected_delivery: expectedDelivery
    });

    await TrackingEvent.create({
      parcelId: parcel.id,
      status: 'booked',
      description: 'Parcel booked in system',
      city: initialCity
    });

    res.json(parcel);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// get parcel with events & eta
app.get('/api/parcels/:code', async (req, res) => {
  try {
    const code = req.params.code;
    const parcel = await Parcel.findOne({ where: { tracking_code: code } });
    if (!parcel) return res.status(404).json({ error: 'Not found' });
    const events = await TrackingEvent.findAll({ where: { parcelId: parcel.id }, order: [['event_time', 'DESC']] });
    const route = parcel.route ? JSON.parse(parcel.route) : [];
    const remaining = route.length ? Math.max(0, route.length - 1 - route.findIndex(r => r.city === parcel.current_city)) : 3;
    const eta = new Date(Date.now() + remaining*24*60*60*1000);
    res.json({ parcel, events, eta });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// add tracking event (admin)
app.post('/api/parcels/:code/events', async (req, res) => {
  try {
    const code = req.params.code;
    const { status, description, city } = req.body;
    const parcel = await Parcel.findOne({ where: { tracking_code: code } });
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    const ev = await TrackingEvent.create({ parcelId: parcel.id, status, description, city });
    if (status) parcel.status = status;
    if (city) parcel.current_city = city;
    // recalc expected delivery (simple)
    const route = parcel.route ? JSON.parse(parcel.route) : [];
    const idx = route.findIndex(r => r.city === parcel.current_city);
    const remaining = idx >=0 ? Math.max(0, route.length - 1 - idx) : Math.max(0, route.length - 1);
    parcel.expected_delivery = new Date(Date.now() + remaining*24*60*60*1000);
    await parcel.save();
    res.json({ event: ev, parcel });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, async () => {
  console.log('EasyParcel Express backend running on', PORT);
  try {
    await sequelize.sync();
    console.log('Database synced');
  } catch (err) {
    console.error('DB sync error', err);
  }
});
