import * as dashboardService from '../services/dashboardService.js';

export async function getDashboard(req, res) {
  const dashboard = await dashboardService.getDashboard(req.project, req.userId);
  res.json({ success: true, data: { dashboard } });
}
