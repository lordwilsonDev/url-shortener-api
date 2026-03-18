const express = require('express');
const { v4: uuidv4 } = require('uuid');
const app = express();

// Store URLs in memory (in production, use a database)
const urls = {};

// Middleware
app.use(express.json());

// Create a short URL
app.post('/api/shorten', (req, res) => {
    const { long_url } = req.body;

           if (!long_url) {
                 return res.status(400).json({ error: 'long_url is required' });
           }

           const short_id = uuidv4().substring(0, 8);
    urls[short_id] = {
          long_url,
          created_at: new Date(),
          clicks: 0
    };

           const short_url = `https://your-app.run.app/${short_id}`;
    res.status(201).json({
          short_id,
          short_url,
          long_url
    });
});

// Redirect to original URL
app.get('/:short_id', (req, res) => {
    const { short_id } = req.params;

          if (!urls[short_id]) {
                return res.status(404).json({ error: 'Short URL not found' });
          }

          urls[short_id].clicks++;
    res.redirect(urls[short_id].long_url);
});

// Get URL stats
app.get('/api/stats/:short_id', (req, res) => {
    const { short_id } = req.params;

          if (!urls[short_id]) {
                return res.status(404).json({ error: 'Short URL not found' });
          }

          res.json({
                short_id,
                ...urls[short_id]
          });
});

// Delete a short URL
app.delete('/api/delete/:short_id', (req, res) => {
    const { short_id } = req.params;

             if (!urls[short_id]) {
                   return res.status(404).json({ error: 'Short URL not found' });
             }

             delete urls[short_id];
    res.json({ message: 'Short URL deleted' });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy' });
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
          message: 'URL Shortener API',
          endpoints: {
                  'POST /api/shorten': 'Create a short URL',
                  'GET /:short_id': 'Redirect to original URL',
                  'GET /api/stats/:short_id': 'Get click statistics',
                  'DELETE /api/delete/:short_id': 'Delete a short URL',
                  'GET /health': 'Health check'
          }
    });
});

// Start server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`URL Shortener API running on port ${PORT}`);
});
