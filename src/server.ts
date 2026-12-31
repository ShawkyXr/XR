import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import passport from 'passport';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import rateLimit from 'express-rate-limit';
dotenv.config();
import connectToDatabase from './config/database';
import { PORT, MONGODB_URI } from './config/constants';
import './config/passport';
import { router as usersRouters } from './routes/users.routes';
import { router as blogsRouters } from './routes/blogs.routes';
import { router as roomsRouters } from './routes/rooms.routes';
import { initSocket } from './services/socket.service';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

const app = express();
app.use(cors());
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET as string,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: MONGODB_URI,
        collectionName: 'sessions',
    }),
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    },
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 100,
    message: 'Too many requests from this IP, please try again later.'
}));

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

app.use('/uploads', express.static(path.join(__dirname, '..', 'src', 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'views')));

const server = http.createServer(app);

app.use('/api/profile', usersRouters);
app.use('/api/blog', blogsRouters);
app.use('/api/rooms', roomsRouters);

app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(__dirname, '..', 'views', 'index.html'));
});

app.use(notFoundHandler);
app.use(errorHandler);

initSocket(server);

connectToDatabase()
    .then(() => {
        server.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Failed to connect to database:', error);
        process.exit(1);
    });