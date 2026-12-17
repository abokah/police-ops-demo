// DRAFT ONLY. Not approved for installation.
// Requires separately provisioned controls/privileges and coordinated callers.
import { Pool } from 'pg';
import { reviewedDeploymentPoolOptions } from '../services/deploymentScope';
export const db = new Pool(reviewedDeploymentPoolOptions());
