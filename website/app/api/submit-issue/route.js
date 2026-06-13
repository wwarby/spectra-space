import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { name, email, subject, message, telemetry } = await request.json();

    if (!email || !subject || !message) {
      return NextResponse.json({ error: 'Missing required fields: email, subject, message' }, { status: 400 });
    }

    const githubToken = process.env.GITHUB_TOKEN;
    if (!githubToken) {
      console.error('Missing GITHUB_TOKEN environment variable on Vercel.');
      return NextResponse.json({ error: 'Server configuration error: GitHub integration not set up.' }, { status: 500 });
    }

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

    const response = await fetch('https://api.github.com/repos/wwarby/spectra-space/issues', {
      method: 'POST',
      headers: {
        'Authorization': `token ${githubToken}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'User-Agent': 'SpectraSpace-Support-Proxy-NextJS'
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
      return NextResponse.json({ 
        error: 'Failed to create GitHub issue', 
        details: data.message || 'Unknown error' 
      }, { status: response.status });
    }

    return NextResponse.json({ 
      success: true, 
      issueUrl: data.html_url,
      issueNumber: data.number 
    }, { status: 200 });

  } catch (error) {
    console.error('Error proxying issue to GitHub:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}
