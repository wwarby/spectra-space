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

    // Upload attachments (screenshots) to the repository contents API
    const uploadedImagesUrls = [];
    if (attachments && attachments.length > 0) {
      for (const att of attachments) {
        const cleanName = att.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}-${cleanName}`;
        const uploadUrl = `https://api.github.com/repos/wwarby/spectra-space/contents/support-attachments/${filename}`;
        
        try {
          const uploadResponse = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
              'Authorization': `token ${githubToken}`,
              'Accept': 'application/vnd.github.v3+json',
              'Content-Type': 'application/json',
              'User-Agent': 'SpectraSpace-Support-Proxy-NextJS'
            },
            body: JSON.stringify({
              message: `Upload support attachment ${filename}`,
              content: att.data
            })
          });
          
          if (uploadResponse.ok) {
            uploadedImagesUrls.push({
              name: att.name,
              url: `https://raw.githubusercontent.com/wwarby/spectra-space/main/support-attachments/${filename}`
            });
          } else {
            const errData = await uploadResponse.json();
            console.error(`Failed to upload ${att.name} to repository contents:`, errData);
          }
        } catch (uploadErr) {
          console.error(`Error uploading attachment ${att.name}:`, uploadErr);
        }
      }
    }

    let attachmentMarkdown = '';
    if (uploadedImagesUrls.length > 0) {
      attachmentMarkdown = `\n### Attachments (Screenshots):\n`;
      uploadedImagesUrls.forEach(img => {
        attachmentMarkdown += `- **${img.name}**:\n![${img.name}](${img.url})\n`;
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

