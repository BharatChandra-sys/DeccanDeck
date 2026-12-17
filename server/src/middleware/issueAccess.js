import { getIssueForMember } from '../services/issueService.js';
import { objectIdSchema } from '../validators/commonValidators.js';

export async function requireIssueMember(req, res, next) {
  const issueId = objectIdSchema.parse(req.params.issueId);
  const { issue, project } = await getIssueForMember(issueId, req.userId);
  req.issue = issue;
  req.project = project;
  next();
}
