//Q1: Validate the data structure matches the expected format.
function validateRobotStatus(data) {
  const errors = [];

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { valid: false, errors: ['Payload must be a JSON object'] };
  }

  if (typeof data.robotId !== 'string' || data.robotId.trim() === '') {
    errors.push('robotId is required and must be a non-empty string');
  }

  if (typeof data.batteryPercentage !== 'number' || Number.isNaN(data.batteryPercentage) ||
      data.batteryPercentage < 0 || data.batteryPercentage > 100) {
    errors.push('batteryPercentage must be a number between 0 and 100');
  }

  if (typeof data.wifiSignalStrength !== 'number' || Number.isNaN(data.wifiSignalStrength) ||
      data.wifiSignalStrength < -100 || data.wifiSignalStrength > 0) {
    errors.push('wifiSignalStrength must be a number between -100 and 0');
  }

  if (typeof data.isCharging !== 'boolean') {
    errors.push('isCharging must be a boolean');
  }

  if (typeof data.temperature !== 'number' || Number.isNaN(data.temperature)) {
    errors.push('temperature must be a number');
  }

  if (typeof data.memoryUsage !== 'number' || Number.isNaN(data.memoryUsage) ||
      data.memoryUsage < 0 || data.memoryUsage > 100) {
    errors.push('memoryUsage must be a number between 0 and 100');
  }

  if (data.timestamp === undefined || Number.isNaN(new Date(data.timestamp).getTime())) {
    errors.push('timestamp must be a valid ISO date string');
  }

  return { valid: errors.length === 0, errors };
}

module.exports = { validateRobotStatus };