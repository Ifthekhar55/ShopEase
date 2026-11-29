import nodemailer from 'nodemailer';
import { env } from '../config/env';

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT),
  secure: Number(env.SMTP_PORT) === 465, // implicit TLS on 465, STARTTLS otherwise
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

interface OrderEmailData {
  to: string;
  name: string;
  orderNumber: string;
  totalAmount: number;
  items: { name: string; quantity: number; price: number }[];
}

interface ContactEmailData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export class EmailService {
  static async sendOrderConfirmation(data: OrderEmailData) {
    const itemsHtml = data.items
      .map(
        (i) =>
          `<tr><td>${escapeHtml(i.name)}</td><td>${i.quantity}</td><td>৳${i.price.toFixed(2)}</td></tr>`
      )
      .join('');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2 style="color:#4f46e5">Thanks for your order, ${escapeHtml(data.name)}!</h2>
        <p>Your order <strong>${escapeHtml(data.orderNumber)}</strong> has been confirmed.</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0">
          <thead>
            <tr style="background:#f3f4f6">
              <th align="left">Item</th><th align="left">Qty</th><th align="left">Price</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <p style="font-size:18px"><strong>Total: ৳${data.totalAmount.toFixed(2)}</strong></p>
        <p>We'll notify you when your order ships.</p>
        <p style="color:#6b7280;font-size:12px">— ShopEase Team</p>
      </div>
    `;

    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: data.to,
      subject: `Order Confirmed: ${data.orderNumber}`,
      html,
    });
  }

  /** Tells the customer when their order ships, is delivered or is cancelled. */
  static async sendOrderStatusEmail(data: { to: string; name: string; orderNumber: string; status: 'SHIPPED' | 'DELIVERED' | 'CANCELLED' }) {
    const copy = {
      SHIPPED: { subject: 'is on its way', body: 'Good news: your order has shipped and is on its way to you.' },
      DELIVERED: { subject: 'has been delivered', body: 'Your order has been delivered. We hope you love it!' },
      CANCELLED: {
        subject: 'has been cancelled',
        body: 'Your order has been cancelled. If you already paid, our team will be in touch about your refund.',
      },
    }[data.status];

    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: data.to,
      subject: `Your ShopEase order ${data.orderNumber} ${copy.subject}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
          <h2 style="color:#6525ef">Hi ${escapeHtml(data.name)},</h2>
          <p>${copy.body}</p>
          <p>Order number: <strong>${escapeHtml(data.orderNumber)}</strong></p>
          <p style="color:#6b7280;font-size:12px">— ShopEase Team</p>
        </div>`,
    });
  }

  static async sendWelcomeEmail(to: string, name: string) {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: 'Welcome to ShopEase!',
      html: `<h2>Hi ${escapeHtml(name)},</h2><p>Welcome to ShopEase. Happy shopping!</p>`,
    });
  }

  static async sendContactEmail(data: ContactEmailData) {
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #e5e7eb;border-radius:8px">
        <h2 style="color:#4f46e5;margin-top:0">New Contact Form Submission</h2>
        
        <div style="background:#f9fafb;padding:15px;border-radius:6px;margin-bottom:20px">
          <p style="margin:5px 0"><strong>From:</strong> ${escapeHtml(data.name)}</p>
          <p style="margin:5px 0"><strong>Email:</strong> <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></p>
          <p style="margin:5px 0"><strong>Subject:</strong> ${escapeHtml(data.subject) || 'No Subject Provided'}</p>
        </div>

        <h3 style="color:#374151">Message:</h3>
        <p style="background:#ffffff;padding:15px;border-left:4px solid #8b5cf6;line-height:1.6;white-space:pre-wrap">${escapeHtml(data.message)}</p>
        
        <p style="color:#6b7280;font-size:12px;margin-top:30px;text-align:center">This email was sent from the ShopEase contact form.</p>
      </div>
    `;

    await transporter.sendMail({
      from: env.EMAIL_FROM, // Send FROM your authenticated SMTP user
      replyTo: data.email,  // But set Reply-To as the customer's email
      to: env.SMTP_USER,    // Send TO your own inbox
      // (If SMTP_USER isn't your support inbox, change this to a dedicated address.)
      subject: `Contact Form: ${(data.subject || 'New Message').replace(/[\r\n]+/g, ' ')}`,
      html,
    });
  }
}