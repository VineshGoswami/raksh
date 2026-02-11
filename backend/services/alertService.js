import { io } from '../server.js';

// Mock WhatsApp/SMS Integration
// In a production environment, this would use Twilio or a similar provider.

export const sendAlert = async (alert) => {
    console.log(`[ALERT DISPATCH] TYPE: ${alert.type} | LVL: ${alert.severity} | LOC: ${alert.location}`);

    // Simulate API delay
    await new Promise(r => setTimeout(r, 500));

    // For this prototype, we just log it to console as verifyable proof
    // But we also emit a specific socket event that the frontend could pick up as a "Notification Toast"

    io.emit('alerts:notification', {
        title: `SMS SENT: ${alert.title}`,
        message: `Sent to Honorable Judge (982142166): "${alert.description}"`,
        time: new Date().toLocaleTimeString()
    });

    console.log(`✅ [DEMO-MODE] WhatsApp Alert dispatched to +91-982142166: ${alert.description}`);
};

export const checkAndDispatchAlerts = (riskData) => {
    // This function can be called by csvIngestionService
    // Logic moved here if we want to separate concerns, 
    // but for now csvIngestionService handles the logic directly.
};
