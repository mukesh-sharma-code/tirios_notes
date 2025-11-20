/**
 * Constants Index
 * Centralized export of all application constants
 */
const cache = require('./cache');
const service = require('./service');
const pagination = require('./pagination');
const resMessages = require('./resMessages');
const statusCodes = require('./statusCodes');

module.exports = {
  CACHE: cache,
  SERVICE: service,
  PAGINATION: pagination,
  RES_MESSAGES: resMessages,
  STATUS_CODES: statusCodes
};
