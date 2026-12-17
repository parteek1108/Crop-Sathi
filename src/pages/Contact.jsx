import { useState } from 'react';
import { api } from '../api/client';
import './Contact.css';

const Contact = () => {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      name: form.name.value,
      phone: form.phone.value,
      email: form.email.value,
      location: form.location.value,
      subject: form.subject.value,
      message: form.message.value,
    };

    setSubmitting(true);
    try {
      const res = await api.submitContact(payload);
      alert(res.message || 'Thank you for your message! We will get back to you soon.');
      form.reset();
    } catch {
      alert('Could not send your message. Please make sure the backend server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="contact">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">📞 Contact Crop-Sathi</h1>
          <p className="page-description">
            Get in touch with our team for support, suggestions, or partnership opportunities.
            We're here to help you succeed in your agricultural journey.
          </p>
        </div>

        <div className="contact-content">
          <div className="contact-info-section">
            <h2 className="section-title">Get in Touch</h2>
            <div className="contact-cards">
              <div className="contact-card">
                <div className="contact-icon">📧</div>
                <h3>Email Support</h3>
                <p>support@cropsathi.com</p>
                <p className="contact-detail">We respond within 24 hours</p>
              </div>
              
              <div className="contact-card">
                <div className="contact-icon">📞</div>
                <h3>Phone Support</h3>
                <p>+91-1800-CROP-HELP</p>
                <p className="contact-detail">Available 24/7 for farmers</p>
              </div>
              
              <div className="contact-card">
                <div className="contact-icon">📍</div>
                <h3>Office Address</h3>
                <p>Agricultural Innovation Hub</p>
                <p>New Delhi, India - 110001</p>
              </div>
              
              <div className="contact-card">
                <div className="contact-icon">💬</div>
                <h3>WhatsApp Support</h3>
                <p>+91-98765-43210</p>
                <p className="contact-detail">Quick support for urgent queries</p>
              </div>
            </div>
          </div>

          <div className="contact-form-section">
            <h2 className="section-title">Send us a Message</h2>
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    required
                    placeholder="Enter your phone number"
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    placeholder="Enter your email address"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="location">Location</label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    placeholder="City, State"
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label htmlFor="subject">Subject</label>
                <select id="subject" name="subject" required>
                  <option value="">Select subject</option>
                  <option value="technical-support">Technical Support</option>
                  <option value="crop-advisory">Crop Advisory Query</option>
                  <option value="fertilizer-help">Fertilizer Guidance</option>
                  <option value="weather-info">Weather Information</option>
                  <option value="market-prices">Market Price Updates</option>
                  <option value="partnership">Partnership Opportunity</option>
                  <option value="feedback">Feedback & Suggestions</option>
                  <option value="other">Other</option>
                </select>
              </div>
              
              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea
                  id="message"
                  name="message"
                  rows="6"
                  required
                  placeholder="Please describe your query or message in detail..."
                ></textarea>
              </div>
              
              <button type="submit" className="submit-btn" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Message 📧'}
              </button>
            </form>
          </div>
        </div>

        <div className="faq-section">
          <h2 className="section-title">Frequently Asked Questions</h2>
          <div className="faq-grid">
            <div className="faq-item">
              <h3>❓ How accurate are the crop recommendations?</h3>
              <p>
                Our recommendations are based on extensive agricultural research and data analysis.
                While we strive for accuracy, we recommend consulting with local agricultural experts.
              </p>
            </div>
            <div className="faq-item">
              <h3>❓ Are the market prices updated in real-time?</h3>
              <p>
                Market prices are updated daily from verified mandi sources across India.
                Prices may vary throughout the day based on market conditions.
              </p>
            </div>
            <div className="faq-item">
              <h3>❓ Is Crop-Sathi free to use?</h3>
              <p>
                Yes, Crop-Sathi is completely free for all farmers. Our mission is to democratize
                access to agricultural information and support farming communities.
              </p>
            </div>
            <div className="faq-item">
              <h3>❓ How can I get personalized farming advice?</h3>
              <p>
                Contact our agricultural experts through the provided channels. We offer personalized
                consultation based on your specific location, soil type, and farming conditions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;