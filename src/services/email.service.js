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

    async function sendTransactionEmail(userEmail, name, amount, fromAccount, toAccount) {
        const subject = 'Transaction Notification';
        const text = `Hello ${name},\n\nA transaction of ${amount} has been made from account ${fromAccount} to account ${toAccount}.\n\nBest regards,\nThe Backend Ledger Team`;
        const html = `<p>Hello ${name},</p><p>A transaction of <strong>${amount}</strong> has been made from account <strong>${fromAccount}</strong> to account <strong>${toAccount}</strong>.</p><p>Best regards,<br>The Backend Ledger Team</p>`;
        
        await sendEmail(userEmail, subject, text, html);
    }

    async function sendTransactionReceivedEmail(userEmail, name, amount, fromAccount, toAccount) {
        const subject = 'You Received a Transaction';
        const text = `Hello ${name},\n\nYou received ${amount} in account ${toAccount} from account ${fromAccount}.\n\nBest regards,\nThe Backend Ledger Team`;
        const html = `<p>Hello ${name},</p><p>You received <strong>${amount}</strong> in account <strong>${toAccount}</strong> from account <strong>${fromAccount}</strong>.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

        await sendEmail(userEmail, subject, text, html);
    }

    async function sendTransactionFailureEmail(userEmail, name, amount, fromAccount, toAccount) {
        const subject = 'Transaction Failure Notification';
        const text = `Hello ${name},\n\nWe regret to inform you that a transaction of ${amount} from account ${fromAccount} to account ${toAccount} has failed.\n\nPlease check your account and try again.\n\nBest regards,\nThe Backend Ledger Team`;
        const html = `<p>Hello ${name},</p><p>We regret to inform you that a transaction of <strong>${amount}</strong> from account <strong>${fromAccount}</strong> to account <strong>${toAccount}</strong> has failed.</p><p>Please check your account and try again.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

        await sendEmail(userEmail, subject, text, html);
    }


module.exports = {
    transporter,
    sendEmail,
    sendRegistrationEmail,
    sendTransactionEmail,
    sendTransactionReceivedEmail,
    sendTransactionFailureEmail
};
