"use client";

import axios from "axios";
import { env } from "@/lib/env.config";

export const httpClient = axios.create({
  baseURL: "/api",
  timeout: env.apiTimeout,
  headers: { "Content-Type": "application/json" },
});
