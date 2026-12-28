'use strict';

const auth = require('./auth');
const api = require('./api');
const pig = require('./pig/handler');

// Allows console-created Lambda functions to keep the default `index.handler`
// setting while using the separate auth and API implementations.
exports.handler = async event => {
  const path = event.rawPath || event.path || '';
  if (path.includes('/auth/')) {
    return auth.handler(event);
  }
  const pigPathIndex = path.indexOf('/pig');
  if (pigPathIndex >= 0) {
    return pig.handler({...event, rawPath: path.slice(pigPathIndex)});
  }
  return api.handler(event);
};
