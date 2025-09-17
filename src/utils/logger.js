const formatTimestamp = () => new Date().toISOString();

const buildMessage = (level, message, meta) => ({
  timestamp: formatTimestamp(),
  level,
  message,
  ...(meta ? { meta } : {})
});

export const logger = {
  info(message, meta) {
    console.log(JSON.stringify(buildMessage('info', message, meta)));
  },
  warn(message, meta) {
    console.warn(JSON.stringify(buildMessage('warn', message, meta)));
  },
  error(message, meta) {
    console.error(JSON.stringify(buildMessage('error', message, meta)));
  }
};
