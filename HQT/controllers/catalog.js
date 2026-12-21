'use strict';

const { staff, termLabel } = require('./common');
const { catalog } = require('../models/catalog');

module.exports = function registerCatalog(app) {
  app.get('/api/catalog', staff, async (req, res) => {
    const { majors, courses, terms } = await catalog(req.queryDb);
    res.json({ majors, courses, terms: terms.map(t => ({ ...t, hocKy: termLabel(t) })) });
  });
};
