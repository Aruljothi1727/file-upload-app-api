const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();


// Import routes
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('Created uploads directory');
}

// CORS configuration
const corsOptions = {
   origin: process.env.ALLOWED_ORIGINS.split(','), 
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
};

app.use(cors(corsOptions));

// Increase payload limits for large file uploads
app.use(express.json({ limit: '1gb' }));
app.use(express.urlencoded({ limit: '1gb', extended: true }));

// Set timeout for requests (10 minutes for large file uploads)
app.use((req, res, next) => {
    req.setTimeout(600000); // 10 minutes
    res.setTimeout(600000); // 10 minutes
    next();
});

// Basic middleware
app.use(express.static('public'));

// Use upload routes
app.use('/api/upload', uploadRoutes);

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Error:', error);
    
    if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
            error: 'File too large',
            message: 'File size exceeds the maximum limit of 1GB',
            maxSize: '1GB'
        });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
        return res.status(413).json({
            error: 'Too many files',
            message: 'Only one file can be uploaded at a time'
        });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
            error: 'Unexpected file field',
            message: 'File field name should be "file"'
        });
    }
    
    if (error.code === 'INVALID_FILE_TYPE') {
        return res.status(400).json({
            error: 'Invalid file type',
            message: 'Only PDF and DOC/DOCX files are allowed'
        });
    }
    
    res.status(500).json({
        error: 'Internal server error',
        message: 'An unexpected error occurred during file upload'
    });
});


// 404 handler
// app.all('*', (req, res) => {
//     res.status(404).json({
//         error: 'Not found',
//         message: 'The requested endpoint does not exist'
//     });
// });
// Start server
const server = app.listen(PORT, () => {
    console.log(`File Upload API server is running on port ${PORT}`);
    console.log(`Upload endpoint: http://localhost:${PORT}/api/upload`);
    console.log(`Uploads directory: ${uploadsDir}`);
});

// Set server timeout to handle large file uploads
server.timeout = 600000; // 10 minutes
server.keepAliveTimeout = 600000; // 10 minutes
server.headersTimeout = 610000; // Slightly more than keepAliveTimeout

module.exports = app;
