// CITIZEN_REPORT_MESSAGES_MVP_V1
import citizenReportMessagesRoutes from './routes/citizenReportMessagesRoutes';
// CITIZEN_HELP_PROGRESS_MVP_V1
import citizenHelpProgressRoutes from './routes/citizenHelpProgressRoutes';
// CITIZEN_DEMO_REGISTRATION_MVP_V1
import citizenRegistrationRoutes from './routes/citizenRegistrationRoutes';
// PRIVATE_HTTPS_BACKEND_MVP_V1
import { configurePrivateHttpsProxy } from './middleware/privateHttpsProxy';
// CITIZEN_PASSWORD_MVP_V1
import citizenCredentialRoutes from './routes/citizenCredentialRoutes';
// CITIZEN_PROFILE_MVP_V1
import citizenProfileRoutes from './routes/citizenProfileRoutes';
// CITIZEN_UPDATES_INBOX_MVP_V1
import citizenUpdatesRoutes from './routes/citizenUpdatesRoutes';
// CITATION_REVIEW_MVP_V1
import citationReviewRoutes from './routes/citationReviewRoutes';
import backupDispatchRoutes from './routes/backupDispatchRoutes';
import syntheticBackupTestRoutes from './routes/syntheticBackupTestRoutes';
import dispatchOperationsRoutes from './routes/dispatchOperationsRoutes';
import lookupRoutes from './routes/lookupRoutes';
import cors from 'cors';
import express from 'express';
import authRoutes from './routes/authRoutes';
import sessionRoutes from './routes/sessionRoutes';
import incidentRoutes from './routes/incidentRoutes';
import accidentSceneRoutes from './routes/accidentSceneRoutes';


import trafficStopRoutes from './routes/trafficStopRoutes';
import backupRoutes from './routes/backupRoutes';
import backupMessageRoutes from './routes/backupMessageRoutes';
import citizenAuthRoutes from './routes/citizenAuthRoutes';
import citizenHelpRoutes from './routes/citizenHelpRoutes';
import citizenReportRoutes from './routes/citizenReportRoutes';
import citizenCitationRoutes from './routes/citizenCitationRoutes';
import citizenPaymentRoutes from './routes/citizenPaymentRoutes';
import adminRoutes from './routes/adminRoutes';
import personRoutes from './routes/personRoutes';
import vehicleRoutes from './routes/vehicleRoutes';
import staffRoutes from './routes/staffRoutes';
import rosterRoutes from './routes/rosterRoutes';
import extraShiftRoutes from './routes/extraShiftRoutes';
import { reviewedPhotoRouter, installReviewedBetaPhotoDeferral } from './services/betaPhotoPolicy';
import { deploymentMode } from './services/deploymentScope';
import { installBetaReadiness } from './services/betaReadiness';

const app = express();
installBetaReadiness(app,deploymentMode());
configurePrivateHttpsProxy(app);
installReviewedBetaPhotoDeferral(app);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'police-app-phase1-backend' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/v1/accident-scenes', accidentSceneRoutes);
app.use('/api/v1/accident-photos', reviewedPhotoRouter(()=>require('./routes/accidentPhotoReadRoutes').default));
app.use('/api/v1/accident-photo-uploads', reviewedPhotoRouter(()=>require('./routes/accidentPhotoUploadRoutes').default));
app.use('/api/v1/sessions', sessionRoutes);
app.use('/api/v1/traffic-stops', trafficStopRoutes);
// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1: consume GET/PATCH before legacy handlers.
app.use('/api/v1', backupDispatchRoutes);
app.use('/api/v1/backup-requests', backupRoutes);
app.use('/api/v1/backup-messages', backupMessageRoutes);
app.use('/api/v1/citizen/auth', citizenAuthRoutes);
app.use('/api/v1/citizen/help-requests', citizenHelpRoutes);
app.use('/api/v1/citizen/reports', citizenReportRoutes);
app.use('/api/v1/report-messages', citizenReportMessagesRoutes);
app.use('/api/v1/citizen/citations', citizenCitationRoutes);
app.use('/api/v1/citation-reviews', citationReviewRoutes);
app.use('/api/v1/citizen/updates', citizenUpdatesRoutes);
app.use('/api/v1/citizen/help-progress', citizenHelpProgressRoutes);
app.use('/api/v1/citizen/account', citizenProfileRoutes);
app.use('/api/v1/citizen/security', citizenCredentialRoutes);
app.use('/api/v1/citizen/registration', citizenRegistrationRoutes);
app.use('/api/v1/citizen/payments', citizenPaymentRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/persons', personRoutes);
app.use('/api/v1/vehicles', vehicleRoutes);
app.use('/api/v1/lookups', lookupRoutes);
app.use('/api/v1/staff', staffRoutes);
app.use('/api/v1/roster', rosterRoutes);
app.use('/api/v1/extra-shifts', extraShiftRoutes);

app.use('/api/v1', dispatchOperationsRoutes);

app.use('/api/v1/admin/demo/backup-requests', syntheticBackupTestRoutes);

export default app;
