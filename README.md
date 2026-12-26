# ScholarOS 3.0

A local student productivity dashboard built with Flask, SQLite, HTML, CSS and JavaScript.

## Run on Windows

1. Open PowerShell in the `ScholarOS` project folder.
2. (Recommended) Create and activate a virtual environment:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. Install Python dependencies:

   ```powershell
   py -m pip install -r requirements.txt
   ```

4. Start the application:

   ```powershell
   py app.py
   ```

5. Open `http://127.0.0.1:5000` in your browser.

## AI assistant (optional)

The dashboard and non-AI features work without Ollama. To enable the AI assistant:

1. Install and start Ollama from its official website: https://ollama.com
2. In PowerShell, download the configured model:

   ```powershell
   ollama pull qwen2.5:3b
   ```

3. Keep Ollama running, then use the AI Assistant section in ScholarOS.

To use a different Ollama model, set `OLLAMA_MODEL` before starting Flask. The default is `qwen2.5:3b`. You can also set `OLLAMA_URL` if your Ollama server uses a different address.

## Data and backup

The app uses `scholaros.db` in the project folder. The database upgrade is additive and preserves existing assignment, subject and study-session records. Back up `scholaros.db` before making manual database changes or moving the project.

## Features

- Assignment create, edit, complete and delete
- Subject management
- Study-session logging
- Deadline and overdue overview
- Study recommendations based on saved activity
- Weekly and subject-level study charts
- Optional Ollama-powered AI study assistant
- Responsive blue-purple dashboard

Charts load from Chart.js CDN, and the font uses Google Fonts; those visual extras require an internet connection. Core Flask and SQLite features run locally.
