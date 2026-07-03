const mongoose = require('mongoose');
// Q1: Store each message in MongoDB with proper indexing
const robotStatusSchema = new mongoose.Schema(
  {
    robotId: {
      type: String,
      required: true,
      trim: true,
    },
    batteryPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    wifiSignalStrength: {
      type: Number,
      required: true,
      min: -100,
      max: 0,
    },
    isCharging: {
      type: Boolean,
      required: true,
    },
    temperature: {
      type: Number,
      required: true,
    },
    memoryUsage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    timestamp: {
      type: Date,
      required: true,
    },
  },
  { 
    // The time MongoDB save the document.
    timestamps: { createdAt: 'receivedAt', updatedAt: false },
    versionKey: false,
  }
);

// Give me a robot's recent history, newest first. 
// 1 = asc , -1 = desc
robotStatusSchema.index({ robotId: 1, timestamp: -1 });

module.exports = mongoose.model('RobotStatus', robotStatusSchema);