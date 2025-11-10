import client from 'prom-client';
import { Request, Response, NextFunction } from 'express';

client.collectDefaultMetrics();

const requestDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'code'],
    buckets: [0.05, 0.1, 0.3, 0.5, 1, 1.5, 2, 3, 5, 10, 15, 20, 30, 60, 120] // customize as needed
});

const userRequests = new client.Counter({
    name: 'user_requests_total',
    help: 'Total authenticated requests by user',
    labelNames: ['user_id'],
});

// Header-based authentication middleware for metrics endpoint
function metricsAuth(req: Request, res: Response, next: NextFunction) {
    const expectedToken = process.env.METRICS_AUTH_TOKEN;

    if (!expectedToken) {
        return res.status(500).json({ error: 'Metrics authentication not configured' });
    }

    let providedToken: string | undefined;

    // Check for x-metrics-token header first
    if (req.headers['x-metrics-token']) {
        providedToken = req.headers['x-metrics-token'] as string;
    }
    // Check for Bearer token in Authorization header
    else if (req.headers['authorization']) {
        const authHeaderValue = req.headers['authorization'] as string;
        if (authHeaderValue.startsWith('Bearer ')) {
            providedToken = authHeaderValue.substring(7);
        }
    }

    if (!providedToken || providedToken !== expectedToken) {
        return res.status(401).json({ error: 'Unauthorized: Invalid metrics token' });
    }

    next();
}

function metricsMiddleware(req: Request & { user?: { _id: string } }, res: Response, next: NextFunction) {

    if (req.path === '/metrics') {
        return next();
    }

    const startTime = process.hrtime();

    res.on('finish', () => {
        const route =
            req.baseUrl && req.route?.path
                ? req.baseUrl + req.route.path
                : req.originalUrl.split('?')[0] || 'unknown_route';

        const duration = process.hrtime(startTime);
        const durationInSeconds = duration[0] + duration[1] / 1e9;

        requestDuration.observe(
            { method: req.method, route, code: res.statusCode },
            durationInSeconds
        );

        if (req.user && req.user._id) {
            userRequests.inc({ user_id: req.user._id });
        }
    });


    next();
}

async function metricsEndpoint(req: Request, res: Response) {
    res.set('Content-Type', client.register.contentType);
    const metrics = await client.register.metrics();
    res.end(metrics);
}

export { metricsMiddleware, metricsEndpoint, metricsAuth };

