import * as dashboardService from '../services/dashboardService.js';
import * as reportService from '../services/reportService.js';

export async function getDashboard(req, res) {
  const dashboard = await dashboardService.getDashboard(req.project, req.userId);
  res.json({ success: true, data: { dashboard } });
}

export async function getReport(req, res) {
  res.json({ success: true, data: { report: await reportService.getReport(req.project) } });
}
