// ─── Record Service ─────────────────────────────────────────────────────────
// Business logic for financial record CRUD.

const Record = require('../models/Record');

const RecordService = {
  /**
   * Create a new financial record.
   */
  create(data) {
    const record = Record.create(data);
    return { data: record };
  },

  /**
   * List records with filters and pagination.
   */
  list(query) {
    return Record.findAll({
      page: parseInt(query.page) || 1,
      limit: parseInt(query.limit) || 20,
      type: query.type,
      category: query.category,
      from: query.from,
      to: query.to,
      search: query.search
    });
  },

  /**
   * Get a single record by ID.
   */
  getById(id) {
    const record = Record.findById(id);
    if (!record) return { error: { status: 404, code: 'NOT_FOUND', message: 'Record not found.' } };
    return { data: record };
  },

  /**
   * Update an existing record.
   */
  update(id, fields) {
    const record = Record.findById(id);
    if (!record) return { error: { status: 404, code: 'NOT_FOUND', message: 'Record not found.' } };

    const updated = Record.update(id, fields);
    return { data: updated };
  },

  /**
   * Soft-delete a record.
   */
  delete(id) {
    const record = Record.findById(id);
    if (!record) return { error: { status: 404, code: 'NOT_FOUND', message: 'Record not found.' } };

    Record.softDelete(id);
    return { data: { message: 'Record deleted successfully.' } };
  }
};

module.exports = RecordService;
