import { io } from '../server.js';

// Mock WhatsApp/SMS Integration
// In a production environment, this would use Twilio or a similar provider.

export const sendAlert = async (alert) => {
    // Legacy function support
    await broadcastAlert({
        level: alert.severity || 'HIGH',
        message: alert.description,
        channels: ['SMS', 'WHATSAPP'],
        audience: 'Emergency Contacts'
    });
};

export const broadcastAlert = async ({ level, message, channels, audience }) => {
    console.log(`[ALERT DISPATCH] LVL: ${level} | CHANNELS: ${channels.join(',')} | AUDIENCE: ${audience}`);

    const results = [];

    // Simulate sending to each channel with a slight delay for "Real-time" feel
    for (const channel of channels) {
        await new Promise(r => setTimeout(r, 800)); // 800ms simulated delay per channel

        const timestamp = new Date().toLocaleTimeString();
        let statusMsg = '';

        switch (channel.toUpperCase()) {
            case 'SMS':
                statusMsg = `Sent SMS to ${audience} (982142166)`;
                break;
            case 'WHATSAPP':
                statusMsg = `Sent WhatsApp to ${audience} (982142166)`;
                break;
            case 'RADIO':
                statusMsg = `Dispatched to Community Radio (Frequency 90.4)`;
                break;
            case 'EMAIL':
                statusMsg = `Email blast sent to 45 officials`;
                break;
            case 'SOCIAL':
                statusMsg = `Posted to District Twitter/Facebook Page`;
                break;
            default:
                statusMsg = `Alert sent via ${channel}`;
        }

        // Emit socket event for frontend toast/log
        io.emit('alerts:broadcast_update', {
            channel,
            status: 'sent',
            message: statusMsg,
            timestamp
        });

        console.log(`✅ [BROADCAST] ${channel}: ${statusMsg}`);
        results.push({ channel, status: 'sent', timestamp });
    }

    return results;
};

export const checkAndDispatchAlerts = (riskData) => {
    // This function can be called by csvIngestionService
    // Logic moved here if we want to separate concerns, 
    // but for now csvIngestionService handles the logic directly.
};
