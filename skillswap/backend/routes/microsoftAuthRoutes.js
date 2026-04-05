const express = require('express');
const axios = require('axios');
const qs = require('qs');
const router = express.Router();

// Azure app credentials
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const tenantId = process.env.TENANT_ID;
const redirectUri = process.env.REDIRECT_URI;

// Redirect user to Microsoft login
router.get('/auth/microsoft', (req, res) => {
  const authUrl =
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?` +
    qs.stringify({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      response_mode: 'query',
      scope: 'User.Read OnlineMeetings.ReadWrite',
      state: req.query.returnTo || '/',
    });
  res.redirect(authUrl);
});

// Callback after login → create meeting
router.get('/auth/microsoft/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.send('Login failed');

  try {
    // Exchange code for access token
    const tokenResponse = await axios.post(
      `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
      qs.stringify({
        client_id: clientId,
        scope: 'User.Read OnlineMeetings.ReadWrite',
        code: code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        client_secret: clientSecret,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const accessToken = tokenResponse.data.access_token;

    // Create Teams meeting
    const meetingResponse = await axios.post(
      'https://graph.microsoft.com/v1.0/me/onlineMeetings',
      {
        startDateTime: new Date().toISOString(),
        endDateTime: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1-hour session
        subject: 'SkillSwap Session',
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const joinUrl = meetingResponse.data.joinWebUrl;

    // Redirect back to frontend with the join URL as a query param
    res.redirect('http://localhost:3000' + (req.query.state || '/') + '?joinUrl=' + encodeURIComponent(joinUrl));
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).send('Error creating Teams meeting');
  }
});

module.exports = router;
