const mongoose = require('mongoose');
const RobotStatus = require('./models/robot-status');
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/robot-fleet', {});
    console.log('✅ Connected to MongoDB');
    // Building indexes for robotStatusSchema
    await RobotStatus.ensureIndexes();
  } catch (error) {
    process.exit(1);
  }
};

module.exports = {
  connectDB,
  models: {
    RobotStatus,
  },
};
