const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
	service: 'gmail',
	auth: {
            type: 'OAuth2',
			user: process.env.EMAIL_USER,
			clientId: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET,
            refreshToken: process.env.REFRESH_TOKEN,
		}
});


	transporter.verify((error, success) => {
		if (error) {
			console.error('Error verifying email transporter:', error);
		} else {
			console.log('Email transporter is ready.');
		}
	});

    const sendEmail = async (to, subject, text, html) => {
        try {
            const info = await transporter.sendMail({
                from: `"Backend Ledger" <${process.env.EMAIL_USER}>`,
                to,
                subject,
                text,
                html
            });
            
            console.log('Message sent:', info.messageId);
            console.log('Preview URL:', nodemailer.getTestMessageUrl(info));    
        } catch (error) {
            console.error('Error sending email:', error);
            throw error;
        }
    };

    async function sendRegistrationEmail(userEmail, name) {
        const subject = 'Welcome to Backend Ledger!';
        const text = `Hello ${name},\n\nThank you for registering with Backend Ledger! We're excited to have you on board.\n\nBest regards,\nThe Backend Ledger Team`;
        const html = `<p>Hello ${name},</p><p>Thank you for registering with <strong>Backend Ledger</strong>! We're excited to have you on board.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

        await sendEmail(userEmail, subject, text, html);
    }

module.exports = { transporter, sendEmail };
