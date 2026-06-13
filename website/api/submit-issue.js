// Node.js serverless function to securely submit support forms as GitHub issues
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { name, email, subject, message, telemetry } = req.body;

  if (!email || !subject || !message) {
    return res.status(400).json({ error: 'Missing required fields: email, subject, message' });
  }

  // Retrieve token from Vercel environment variables
  const githubToken = process.env.GITHUB_TOKEN;
  if (!githubToken) {
    console.error('Missing GITHUB_TOKEN environment variable on Vercel.');
    return res.status(500).json({ error: 'Server configuration error: GitHub integration not set up.' });
  }

  // Format issue body as markdown
  const formattedBody = `
### Support Request from Website

**Contact Information:**
- **Name:** ${name || 'Anonymous'}
- **Email:** ${email}

**Message:**
${message}

---

### Client Telemetry
- **OS / Platform:** ${telemetry?.os || 'Unknown'}
- **Browser User Agent:** ${telemetry?.userAgent || 'Unknown'}
- **Language / Locale:** ${telemetry?.language || 'Unknown'}
- **Screen Resolution:** ${telemetry?.screenSize || 'Unknown'}
- **CPU / Arch:** ${telemetry?.arch || 'Unknown'}
- **Submission Timestamp:** ${new Date().toISOString()}
`;

  try {
    const response = await fetch('https://api.github.com/repos/wwarby/spectra-space/issues', {
      method: 'POST',
      headers: {
        'Authorization': `token ${githubToken}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'User-Agent': 'SpectraSpace-Support-Proxy'
      },
      body: JSON.stringify({
        title: `[Support Feedback] ${subject}`,
        body: formattedBody,
        labels: ['website-support']
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('GitHub API error:', data);
      return res.status(response.status).json({ 
        error: 'Failed to create GitHub issue', 
        details: data.message || 'Unknown error' 
      });
    }

    return res.status(200).json({ 
      success: true, 
      issueUrl: data.html_url,
      issueNumber: data.number 
    });

  } catch (error) {
    console.error('Error proxying issue to GitHub:', error);
    return res.status(500).json({ error: 'Internal server error occurred.' });
  }
}
