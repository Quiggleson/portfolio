import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';
import { generateContent, watchContent } from './scripts/content.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
    basePath: process.env.NEXT_PUBLIC_ROOT_PATH || '',
};

export default function config(phase) {
    // Bundle content/*.md into a module (Workers can't read files at runtime).
    generateContent();
    if (phase === PHASE_DEVELOPMENT_SERVER) watchContent();
    return nextConfig;
}
