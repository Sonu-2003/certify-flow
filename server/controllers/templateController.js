const db = require('../services/dbService');
const logger = require('../services/logService');

// Built-in Seed Templates
const DEFAULT_TEMPLATES = [
  {
    id: 'default-landscape',
    name: 'Classic Landscape Certificate',
    orientation: 'landscape',
    pageSize: 'A4',
    category: 'Course',
    bgImage: '',
    htmlContent: `
<div class="cert-card cert-landscape">
  <div class="cert-border">
    <div class="cert-inner">
      <div class="cert-header">
        <h1 class="cert-title">CERTIFICATE OF COMPLETION</h1>
        <p class="cert-subtitle">PROUDLY PRESENTED TO</p>
      </div>
      <div class="cert-recipient">{{NAME}}</div>
      <div class="cert-body">
        For successfully completing the comprehensive training course on
        <div class="cert-course">{{COURSE}}</div>
        with an overall grade of <strong>{{GRADE}}</strong>.
      </div>
      <div class="cert-footer">
        <div class="cert-col">
          <div class="cert-val">{{DATE}}</div>
          <div class="cert-lbl">Date of Issuance</div>
        </div>
        <div class="cert-col cert-qr-box">
          {{{QR_CODE}}}
          <div class="cert-lbl">Verify ID: {{CERTIFICATE_ID}}</div>
        </div>
        <div class="cert-col">
          <div class="cert-val">{{INSTRUCTOR}}</div>
          <div class="cert-lbl">Instructor Signature</div>
        </div>
      </div>
    </div>
  </div>
</div>`.trim()
  },
  {
    id: 'default-portrait',
    name: 'Modern Portrait Certificate',
    orientation: 'portrait',
    pageSize: 'A4',
    category: 'Workshop',
    bgImage: '',
    htmlContent: `
<div class="cert-card cert-portrait">
  <div class="cert-border">
    <div class="cert-inner">
      <div class="cert-header">
        <h1 class="cert-title">CERTIFICATE OF ACHIEVEMENT</h1>
        <p class="cert-subtitle">THIS IS AWARDED TO</p>
      </div>
      <div class="cert-recipient">{{NAME}}</div>
      <div class="cert-body">
        In recognition of outstanding performance and completion of
        <div class="cert-course">{{COURSE}}</div>
      </div>
      <div class="cert-footer">
        <div class="cert-col">
          <div class="cert-val">{{DATE}}</div>
          <div class="cert-lbl">Date</div>
        </div>
        <div class="cert-col cert-qr-box">
          {{{QR_CODE}}}
        </div>
      </div>
    </div>
  </div>
</div>`.trim()
  }
];

exports.getAllTemplates = async (req, res, next) => {
  try {
    let templates = await db.getAll('templates');
    if (templates.length === 0) {
      templates = await db.insertMany('templates', DEFAULT_TEMPLATES);
    }
    res.json({ success: true, count: templates.length, data: templates });
  } catch (err) {
    next(err);
  }
};

exports.getTemplateById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let template = await db.getById('templates', id);
    if (!template) {
      template = DEFAULT_TEMPLATES.find(t => t.id === id);
    }
    if (!template) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }
    res.json({ success: true, data: template });
  } catch (err) {
    next(err);
  }
};

exports.createTemplate = async (req, res, next) => {
  try {
    const template = await db.insert('templates', req.body);
    res.status(201).json({ success: true, data: template });
  } catch (err) {
    next(err);
  }
};

exports.updateTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await db.updateById('templates', id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await db.deleteById('templates', id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }
    res.json({ success: true, message: 'Template deleted' });
  } catch (err) {
    next(err);
  }
};
