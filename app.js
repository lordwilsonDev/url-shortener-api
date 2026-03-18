const express = require('express');
const { v4: uuidv4 } = require('uuid');
const app = express();

// Store URLs in memory (in production, use a database)
const urls = {};

// Middleware
app.use(express.json());

// Helper function to check if a short_id is already taken
function isIdTaken(id) {
      return urls.hasOwnProperty(id);
}

// Helper function to generate random ID
function generateRandomId() {
      return uuidv4().substring(0, 8);
}

// Helper function to check if link has expired
function isExpired(urlData) {
      if (!urlData.expires_at) return false;
      return new Date() > new Date(urlData.expires_at);
}

// Create a short URL (with optional custom ID and expiration)
app.post('/api/shorten', (req, res) => {
      const { long_url, custom_id, expires_in_days } = req.body;

           if (!long_url) {
                   return res.status(400).json({ error: 'long_url is required' });
           }

           // Determine short_id
           let short_id = custom_id || generateRandomId();

           // Validate custom_id format
           if (custom_id && !/^[a-zA-Z0-9_-]+$/.test(custom_id)) {
                   return res.status(400).json({ error: 'custom_id can only contain alphanumeric characters, dashes, and underscores' });
           }

           // Check if custom_id is already taken
           if (isIdTaken(short_id)) {
                   return res.status(409).json({ error: 'Short ID already in use. Try a different one!' });
           }

           // Calculate expiration date if provided
           let expires_at = null;
      if (expires_in_days && expires_in_days > 0) {
              expires_at = new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000).toISOString();
      }

           urls[short_id] = {
                   long_url,
                   created_at: new Date().toISOString(),
                   clicks: 0,
                   expires_at
           };

           const short_url = `https://url-shortener-api-84511996017.europe-west1.run.app/${short_id}`;
      res.status(201).json({
              short_id,
              short_url,
              long_url,
              expires_at: expires_at ? `${expires_in_days} days from now` : 'Never'
      });
});

// Redirect to original URL
app.get('/:short_id', (req, res) => {
      const { short_id } = req.params;

          if (!urls[short_id]) {
                  return res.status(404).json({ error: 'Short URL not found' });
          }

          const urlData = urls[short_id];

          // Check if expired
          if (isExpired(urlData)) {
                  return res.status(410).json({ error: 'This link has expired' });
          }

          urlData.clicks++;
      res.redirect(urlData.long_url);
});

// Get URL stats
app.get('/api/stats/:short_id', (req, res) => {
      const { short_id } = req.params;

          if (!urls[short_id]) {
                  return res.status(404).json({ error: 'Short URL not found' });
          }

          const urlData = urls[short_id];
      const isExpiredLink = isExpired(urlData);

          res.json({
                  short_id,
                  ...urlData,
                  is_expired: isExpiredLink
          });
});

// Delete a short URL
app.delete('/api/delete/:short_id', (req, res) => {
      const { short_id } = req.params;

             if (!urls[short_id]) {
                     return res.status(404).json({ error: 'Short URL not found' });
             }

             delete urls[short_id];
      res.json({ message: 'Short URL deleted successfully' });
});

// Health check
app.get('/health', (req, res) => {
      res.json({ status: 'healthy' });
});

// Root endpoint
app.get('/', (req, res) => {
      res.json({
              message: 'URL Shortener API - Now with Custom IDs & Expiration!',
              version: '2.0',
              endpoints: {
                        'POST /api/shorten': {
                                    description: 'Create a short URL',
                                    body: {
                                                  long_url: 'string (required)',
                                                  custom_id: 'string (optional) - Your custom slug like "my-link"',
                                                  expires_in_days: 'number (optional) - Link expires after N days'
                                    }
                        },
                        'GET /:short_id': 'Redirect to original URL (increments click count)',
                        'GET /api/stats/:short_id': 'Get click statistics and expiration info',
                        'DELETE /api/delete/:short_id': 'Delete a short URL',
                        'GET /health': 'Health check'
              },
              examples: {
                        'Create with auto-ID': {
                                    method: 'POST',
                                    url: '/api/shorten',
                                    body: '{"long_url": "https://example.com"}'
                        },
                        'Create with custom ID': {
                                    method: 'POST',
                                    url: '/api/shorten',
                                    body: '{"long_url": "https://example.com", "custom_id": "my-link"}'
                        },
                        'Create with expiration (7 days)': {
                                    method: 'POST',
                                    url: '/api/shorten',
                                    body: '{"long_url": "https://example.com", "expires_in_days": 7}'
                        }
              }
      });
});

// Start server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
      console.log(`URL Shortener API v2.0 running on port ${PORT}`);
      console.log(`✨ New features: Custom IDs, Expiration Dates`);
});
