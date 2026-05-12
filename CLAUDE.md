# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a Telegram bot deployed as a serverless webhook handler. The entire bot logic lives in a single file (`api`) written in JavaScript (ES modules). The function signature (`export default async function handler(req, res)`) targets Vercel's serverless runtime.

## Architecture

The bot operates in **webhook mode**: Telegram sends POST requests to the deployed endpoint whenever a user sends a message. The handler:

1. Rejects non-POST requests
2. Extracts the `update` object from `req.body`
3. Routes on `message.text` to dispatch bot commands
4. Calls the Telegram Bot API via `axios.post` to send replies

There is no persistent state, database, or session storage — each webhook invocation is fully stateless.

## Environment Variables

- `TOKEN` — Telegram Bot API token (required). Set this in your deployment environment (e.g., Vercel environment variables).

## Adding New Commands

Commands are matched with simple string equality (`text === "/command"`) inside the `if/else if` chain. Add new commands in the same pattern before the final `else` fallback that replies with "Команда не розпізнана." (Ukrainian: "Command not recognized.").

Bot responses use Ukrainian (`parse_mode: "HTML"` is set on all `sendMessage` calls).

## Deployment

Deploy to Vercel by connecting the repository. The `api` file is the serverless function entry point. Set `TOKEN` in the Vercel project's environment variables before deploying.
