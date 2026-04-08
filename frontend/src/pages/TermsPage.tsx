import { Link } from 'react-router-dom';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mb-8">
    <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
      <span className="w-1 h-5 rounded-full inline-block flex-shrink-0" style={{ background: '#C15F3C' }} />
      {title}
    </h2>
    <div className="text-gray-600 text-sm leading-relaxed space-y-2">{children}</div>
  </div>
);

const TermsPage = () => (
  <div className="min-h-screen py-12 px-4" style={{ background: '#F4F3EE' }}>
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-10">
        <Link to="/" className="text-sm font-medium mb-6 inline-flex items-center gap-1" style={{ color: '#C15F3C' }}>
          ← Back to Wells
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">Terms & Conditions</h1>
        <p className="text-sm mt-2" style={{ color: '#B1ADA1' }}>
          Last updated: April 2025 · Early Access Version
        </p>
      </div>

      <div className="rounded-2xl shadow-sm border p-8 md:p-10" style={{ background: '#F7F5F2', borderColor: '#B1ADA1' }}>

        <Section title="Who We Are">
          <p>
            Well-Log Analysis System is a free, early-access tool built for geoscience professionals
            to visualise, explore, and understand LAS well-log data. It is independently developed
            and not affiliated with any oil & gas company.
          </p>
        </Section>

        <Section title="Your Data is Private">
          <p>
            Every LAS file you upload is tied exclusively to your account. Other users <strong>cannot</strong> see,
            access, or interact with any file you upload. Each user's data is fully isolated.
          </p>
        </Section>

        <Section title="How We Store Your Files">
          <p>
            Uploaded LAS files are stored securely on <strong>Amazon S3</strong> (AWS). Your
            well data (curves, depth readings, statistics) is stored in a private PostgreSQL database.
            No data is shared with third parties for commercial purposes.
          </p>
        </Section>

        <Section title="What Processing We Run on Your Data">
          <p>When you upload a file, we automatically run the following <strong>server-side</strong> calculations:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Curve statistics (mean, std dev, min, max, median, quartiles)</li>
            <li>Anomaly detection using z-score and IQR methods</li>
          </ul>
          <p className="mt-2">
            These calculations run entirely on our servers using your raw data. No external
            AI service is involved at this stage.
          </p>
        </Section>

        <Section title="AI Features & Data Sent to LLMs">
          <p>
            When you use the <strong>AI Interpretation</strong> or <strong>Chatbot</strong> features,
            a <strong>sample</strong> of your well data (not the full dataset) — along with pre-calculated
            statistics — is sent to <strong>Google Gemini</strong> (an external AI service) to generate
            the response. This sample typically includes up to 20 data points per request.
          </p>
          <p>
            By using these AI features, you consent to this data transmission. Do not upload
            classified, confidential, or proprietary data if you do not wish it to be processed by
            Google's systems. Refer to{' '}
            <a
              href="https://ai.google.dev/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
              style={{ color: '#C15F3C' }}
            >
              Google AI Terms of Service
            </a>{' '}
            for how they handle this data.
          </p>
        </Section>

        <Section title="AI Usage Limits">
          <p>
            To keep the service free and sustainable, each account is limited to:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>5 AI Interpretations</strong> per day</li>
            <li><strong>10 Chat messages</strong> per day</li>
          </ul>
          <p className="mt-2">
            Limits reset at <strong>midnight UTC</strong> daily. These limits may change as the
            service grows.
          </p>
        </Section>

        <Section title="Deleting Your Data">
          <p>
            You can permanently delete any uploaded well from your account on the
            <strong> Wells</strong> page at any time. Upon deletion:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>The raw LAS file is permanently removed from AWS S3</li>
            <li>All associated data (curves, statistics, anomalies) is deleted from our database</li>
          </ul>
          <p className="mt-2">
            <strong>This action is irreversible.</strong> We do not keep backups of deleted user data.
          </p>
        </Section>

        <Section title="Early Access Disclaimer">
          <p>
            This is an early-access version of the product. Features, limits, and data handling
            practices may change. We recommend not depending on this service for critical workflows
            at this stage. We will notify users of significant changes via email where possible.
          </p>
        </Section>

        <Section title="Contact & Feedback">
          <p>
            We read all suggestions and feedback. If you have ideas, bug reports, or concerns,
            email us at:{' '}
            <a href="mailto:shubham882005singh@gmail.com" className="font-semibold underline" style={{ color: '#C15F3C' }}>
              shubham882005singh@gmail.com
            </a>
          </p>
        </Section>

        <div
          className="mt-8 pt-6 border-t text-xs text-center"
          style={{ borderColor: '#B1ADA1', color: '#B1ADA1' }}
        >
          Well-Log Analysis System · Early Access · Free to use
        </div>
      </div>
    </div>
  </div>
);

export default TermsPage;
