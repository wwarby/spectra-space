import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { name, email, subject, message, telemetry, attachments } = await request.json();

    if (!email || !subject || !message) {
      return NextResponse.json({ error: 'Missing required fields: email, subject, message' }, { status: 400 });
    }

    const githubToken = process.env.GITHUB_TOKEN;
    if (!githubToken) {
      console.error('Missing GITHUB_TOKEN environment variable on Vercel.');
      return NextResponse.json({ error: 'Server configuration error: Support queue integration not set up.' }, { status: 500 });
    }

    let attachmentMarkdown = '';
    if (attachments && attachments.length > 0) {
      attachmentMarkdown = `\n### Attachments:\n`;
      attachments.forEach((att) => {
        const fileType = att.type || '';
        const nameLower = att.name.toLowerCase();
        
        if (fileType.startsWith('image/')) {
          attachmentMarkdown += `
<details>
<summary>📷 View Image: ${att.name}</summary>

<img src="data:${fileType};base64,${att.data}" alt="${att.name}" max-width="100%" />

</details>
`;
        } else if (fileType.startsWith('video/')) {
          attachmentMarkdown += `
<details>
<summary>🎥 Play Video: ${att.name}</summary>

<video controls src="data:${fileType};base64,${att.data}" width="100%"></video>

</details>
`;
        } else if (fileType.startsWith('text/') || fileType === 'application/json' || nameLower.endsWith('.log') || nameLower.endsWith('.json') || nameLower.endsWith('.txt')) {
          const rawText = Buffer.from(att.data, 'base64').toString('utf8');
          // Escape markdown code block backticks
          const escapedText = rawText.replace(/`/g, '\\`');
          attachmentMarkdown += `
<details>
<summary>📄 View File Contents: ${att.name}</summary>

\`\`\`
${escapedText}
\`\`\`

</details>
`;
        } else {
          // Fallback generic download link representation
          attachmentMarkdown += `
<details>
<summary>📎 File Attachment: ${att.name}</summary>

Generic base64 payload: \`data:${fileType};base64,${att.data.substring(0, 100)}...\`

</details>
`;
        }
      });
    }

    const formattedBody = `
### Support Request from Website

**Contact Information:**
- **Name:** ${name || 'Anonymous'}
- **Email:** ${email}

**Message:**
${message}
${attachmentMarkdown}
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
        error: 'Failed to log support ticket', 
        details: data.message || 'Unknown error' 
      }, { status: response.status });
    }

    return NextResponse.json({ 
      success: true, 
      issueNumber: data.number 
    }, { status: 200 });

  } catch (error) {
    console.error('Error proxying ticket:', error);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500 });
  }
}

