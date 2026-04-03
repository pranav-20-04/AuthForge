import express from "express";
import cors from "cors";
import { createClient } from "redis";
import cookieParser from "cookie-parser";
import userRoutes from './routes/user.routes.js'



export const redisClient = createClient({
  url: process.env.REDIS_URI
});


const connectRedis = async () => {
  try {
    await redisClient.connect();
    console.log("Connected to Redis successfully");
  } catch (err) {
    console.error("Redis connection error:", err.message);
  }
};

await connectRedis();

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
}));


app.use("/api/v1/users", userRoutes);


export { app };